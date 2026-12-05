(function(root){
const catalog=typeof module!=='undefined'?require('./catalog-v3.js'):root.CompassCatalog;
const {wallet,rules,sources,markets}=catalog;
const merchantBrands=catalog.merchantBrands||[];
const intelligence=typeof module!=='undefined'?require('./intelligence-core.js'):(root.CompassIntelligenceCore||{validate(d){if(d.offers?.length)throw Error('Reload to use offers');return d;},offerValue(){return {status:'unavailable'};}});
const eligibilityLabels={'tata-partner-confirmed':'Confirm this exact store transaction qualifies for Tata partner NeuCoins; published Zudio eligibility sources conflict.','chase-eligible':'Confirm this month’s Chase UK cashback qualification.','idfc-salary':'Confirm that this Visa Classic debit card has the Classic Plus corporate salary reward programme.','hpcl-coral':'Choose HPCL Coral as your exact ICICI fuel-card variant.','hpcl-super':'Choose HPCL Super Saver as your exact ICICI fuel-card variant.','rupay-variant':'Confirm the RuPay variant under Optional payment details; a Visa card cannot use credit-card UPI.'};
function weekend(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;return [0,6].includes(d.getUTCDay());}
function compare(input,state={}){
 const country=input.country||catalog.country,market=markets.find(m=>m.country===country);
 if(!market)return {error:'This country is not supported by the reviewed catalog yet.'};
 if(input.currency&&input.currency!==market.currency)return {error:'Choose the transaction amount in '+market.currency+'. Cross-currency comparisons are not supported.'};
 const brand=input.brandId?merchantBrands.find(b=>b.id===input.brandId):null;
 if(input.brandId&&(!brand||brand.country!==country))return {error:'Choose a merchant in this country. No substitute has been selected.'};
 if(brand?.category&&brand.category!==input.merchant)return {error:'This merchant/category combination does not match. Choose its published route or select a different merchant.'};
 if(brand?.allowedMethods&&!brand.allowedMethods.includes(input.method))return {error:brand.name+' is an in-store comparison. Online purchases or vouchers need their own merchant and terms.'};
 const amount=Number(input.amount);
 if(!Number.isFinite(amount)||amount<=0||amount>10000000)return {error:'Enter an amount greater than 0 and up to 10,000,000 '+market.currency+'.'};
 const merchant=market.merchants.find(m=>m.id===input.merchant);
 if(!merchant)return {error:'Choose a merchant or category available in '+market.name+'.'};
 if(!['pos','online','upi','neuupi'].includes(input.method))return {error:'Choose a supported payment method.'};
 if(input.date&&weekend(input.date)===null)return {error:'Choose a valid purchase date.'};
 const disabled=new Set(state.disabled||[]);
 const active=wallet.filter(c=>(!state.walletOnly||state.portfolio?.[c.id]?.active!==false)&&c.country===country&&c.currency===market.currency&&(!input.cardType||input.cardType==='all'||c.type===input.cardType)&&!disabled.has(c.id));
 const results=[],points=[],outcomes=[];
 try{intelligence.validate({benefits:[],offers:input.verifiedOffers||[]},wallet);}catch{return {error:'Published offer data failed validation.'};}
 function remaining(bucket,cap){const used=state.used?.[bucket];if(used!==undefined&&used!==''&&(!Number.isFinite(Number(used))||Number(used)<0))throw Error('Reward-cap usage must be a non-negative number.');return {amount:cap===null?Infinity:Math.max(0,cap-Number(used||0)),assumed:cap!==null&&(used===undefined||used==='')};}
 try{for(const card of active){
  const candidates=rules.filter(r=>r.card===card.id&&(!r.brands||r.brands.includes(input.brandId))&&(!r.effectiveFrom||!input.date||input.date>=r.effectiveFrom)&&r.merchants.includes(input.merchant)&&r.methods.includes(input.method));
  candidates.sort((a,b)=>(b.priority||0)-(a.priority||0)||a.id.localeCompare(b.id));
  const rule=candidates.find(r=>!r.requires||input.eligibility?.[r.requires]===true);
  const override=(input.offers||[]).find(o=>o.card===card.id);
  let reward=null,waiver=0,notes=[],assumption=false,pointsOnly=false,appliedOffer=null;
  if(rule&&!input.excluded){
   let rate=rule.primeRate&&input.prime?rule.primeRate:rule.neuRate&&input.method==='neuupi'?rule.neuRate:rule.plusRate&&input.eligibility?.['flipkart-plus']?rule.plusRate:rule.rate;
   const day=weekend(input.date);
   if(rule.weekendRate){if(day===true)rate=rule.weekendRate;else if(day===null){assumption=true;notes.push('Weekday base rate shown. Choose the purchase date to include weekend rewards.');}}
   const earnAmount=rule.amountRound?Math.round(amount/rule.amountRound)*rule.amountRound:amount;
   const base=amount<(rule.minAmount||0)?0:rule.step?Math.floor((earnAmount+1e-8)/rule.step)*rule.step:earnAmount;
   const cap=rule.plusCap&&input.eligibility?.['flipkart-plus']?rule.plusCap:rule.cap;
   const rem=rule.period==='transaction'?{amount:cap===null?Infinity:cap,assumed:false}:remaining(rule.capBucket||rule.id,cap);assumption=assumption||rem.assumed;
   reward=Math.min(base*rate,rem.amount);pointsOnly=rule.pointsOnly===true;
   if(rule.monthlyTier){
    const prior=state.spend?.[card.id];
    if(prior!==undefined&&prior!==''&&(!Number.isFinite(Number(prior))||Number(prior)<0))throw Error('Prior eligible spend must be a non-negative number.');
    const below=Math.min(base,Math.max(0,rule.monthlyTier.threshold-Number(prior||0)));
    const normal=rule.step?Math.floor((below+1e-8)/rule.step)*rule.step:below;
    const above=Math.max(0,base-below),accelerated=rule.step?Math.floor((above+1e-8)/rule.step)*rule.step:above;
    reward=normal*rate+accelerated*rule.monthlyTier.rate;
    if(prior===undefined||prior===''){assumption=true;notes.push('Assumes no earlier eligible spend this month. Enter this card’s prior spend to refine the tier.');}
   }
   if(rule.fallbackRate!==undefined){const accelerated=rate>0?Math.min(base,rem.amount/rate):0;reward=accelerated*rate+(base-accelerated)*rule.fallbackRate;}
   if(rule.bonusRate){const b=remaining(rule.bonusBucket,rule.bonusCap);reward+=Math.min(base*rule.bonusRate,b.amount);assumption=assumption||b.assumed;}
   for(const limit of rule.limits||[]){const other=remaining(limit.bucket,limit.cap);reward=Math.min(reward,other.amount);assumption=assumption||other.assumed;}
   if(rule.roundDown)reward=Math.floor((reward+1e-8)/rule.roundDown)*rule.roundDown;
   notes.push(rule.label,rule.note);
   if(base===0&&rule.minAmount)notes.push('Below the issuer minimum transaction amount of '+rule.minAmount+' '+market.currency+'; no standard rewards for this transaction.');
   if(rem.assumed)notes.push('Assumes the full reward cap is available. Enter rewards already earned to refine.');
   const w=rule.waiverModel||(rule.waiver?{min:0,max:4000,rate:.01,cap:100,bucket:'bpcl-waiver'}:null);
   if(w&&amount>=w.min&&amount<=w.max){const available=remaining(w.bucket,w.cap);waiver=Math.min(amount*w.rate,available.amount);assumption=assumption||available.assumed;if(available.assumed)notes.push('Assumes the '+w.cap+' '+market.currency+' surcharge-waiver cap is available. GST and fuel transaction fees are excluded.');}
  }
  if(!override&&!input.excluded){
   const eligible=(input.verifiedOffers||[]).map(o=>({offer:o,result:intelligence.offerValue(o,{date:input.date,card:card.id,brandId:input.brandId,merchant:input.merchant,method:input.method,amount,confirmed:input.offerEligibility?.[o.id]===true})})).filter(x=>x.result.status==='calculated'&&['instant','coupon','cashback'].includes(x.offer.kind));
   let best=reward===null?-Infinity:reward+waiver;
   for(const x of eligible){const value=x.offer.stacking==='exclusive'?x.result.discount:!pointsOnly&&reward!==null?reward+waiver+x.result.discount:-Infinity;if(value>best){best=value;appliedOffer=x.offer;}}
   if(appliedOffer){if(appliedOffer.stacking==='exclusive'){reward=best;waiver=0;pointsOnly=false;}else reward=best-waiver;notes.push('Verified '+appliedOffer.kind+' offer '+appliedOffer.id+' applied with '+appliedOffer.stacking+' stacking. No other offer combined.');}
  }
  if(override){const value=Number(override.benefit),fee=Number(override.fee||0);if(!Number.isFinite(value)||value<0||!Number.isFinite(fee)||fee<0)throw Error('Confirmed benefits and fees must be non-negative numbers.');reward=value;waiver=0;notes=['Your confirmed total benefit replaces calculated rewards and waivers; no rewards stacked.'];assumption=false;pointsOnly=false;}
  if(reward!==null){
   const fee=Number(override?.fee||0),result={card,rule,manual:!!override,offer:appliedOffer,reward:round(reward),waiver:round(waiver),fee,total:round(reward+waiver-fee),notes,assumption,currency:market.currency,rewardMax:pointsOnly&&rule?.maxRate?round(Math.min((rule.step?Math.floor((amount+1e-8)/rule.step)*rule.step:amount)*rule.maxRate,rule.cap===null?Infinity:Math.max(0,rule.cap-Number(state.used?.[rule.capBucket||rule.id]||0)))):undefined,benefitKind:override?'confirmed':pointsOnly?'points':rule?.benefitKind||'cash-equivalent'};
   (pointsOnly?points:results).push(result);outcomes.push({card,status:pointsOnly?'points':'calculated',reason:rule?.label||'Confirmed checkout offer'});continue;
  }
  let status='needs-details',reason;
  if(input.excluded){reason='EMI, wallet, gift-card or cash-like purchase selected. Standard retail rates cannot be applied; use a confirmed checkout benefit.';}
  else if(rules.some(r=>r.card===card.id&&r.effectiveFrom&&input.date&&input.date<r.effectiveFrom)){status='terms-check';reason='This purchase predates the effective date of the reviewed rule. Historical reward terms are not implemented; no current rate has been substituted.';}
  else if(card.identityStatus==='unverified-import'){status='identity-unverified';reason='Imported workbook listing. Product existence, network/edition and reward terms have not been independently verified. No rewards or UPI support are inferred; this is not zero rewards.';}
  else if(country==='IN'&&['upi','neuupi'].includes(input.method)&&!card.upi){status='unsupported-method';reason=card.type==='debit'?'This option is RuPay credit-card UPI. Bank-account UPI does not earn debit-card purchase rewards.':'This card/network does not support the selected RuPay credit-card UPI route. Pay directly by card.';}
  else if(candidates.some(r=>r.requires)){reason=candidates.filter(r=>r.requires).map(r=>eligibilityLabels[r.requires]||'Confirm the required account eligibility.').join(' ');}
  else if(input.merchant==='utility'){reason='Choose Direct telecom / utility, Insurance premium or Rent. They have different reward exclusions; the combined bill category is too broad.';}
  else if(['bpcl','hpcl','otherfuel'].includes(input.merchant)&&card.coverage?.fuelNote){reason=card.coverage.fuelNote;}
  else if(card.coverage?.excludedMerchants?.includes(input.merchant)){status='excluded';reason=card.coverage?.categoryNotes?.[input.merchant]||'The issuer excludes this category from standard reward points/cashback. Any separate surcharge waiver or targeted offer needs its own terms.';}
  else if(country==='IN'&&['upi','neuupi'].includes(input.method)){reason='This RuPay card can use merchant UPI, but this category’s earn rules or account variant need confirmation. No direct-card reward rate has been substituted.';}
  else if(merchant.method==='online'&&input.method==='pos'){status='unsupported-method';reason='This option is an online/app purchase. Choose direct online card payment, or choose the physical merchant category.';}
  else{status='terms-check';reason=(card.coverage?.categoryNotes?.[input.merchant]||'This merchant can be coded under different categories. The published base/category rules do not establish a reliable reward for this exact route. Check the linked issuer terms; do not treat this as zero rewards.');}
  outcomes.push({card,status,reason,source:sources[card.id],checkedAt:card.coverage?.checkedAt});
 }}catch(error){return {error:error.message};}
 results.sort((a,b)=>b.total-a.total);
 return {results,points,outcomes,unknown:outcomes.filter(o=>!['calculated','points'].includes(o.status)).map(o=>o.card),amount,country,currency:market.currency};
}
function round(n){return Math.round((n+Number.EPSILON)*100)/100;}
const api={wallet,rules,sources,markets,merchantBrands,compare};
if(typeof module!=='undefined')module.exports=api;else root.Compass=api;
})(typeof window!=='undefined'?window:globalThis);
