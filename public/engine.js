(function(root){
const catalog=typeof module!=='undefined'?require('./catalog.js'):root.CompassCatalog;
const {wallet,rules,sources,markets}=catalog;
function compare(input,state={}){
 const country=input.country||catalog.country;
 const market=markets.find(m=>m.country===country);
 if(!market)return {error:'This country is not supported by the reviewed catalog yet.'};
 if(input.currency&&input.currency!==market.currency)return {error:'Choose the transaction amount in '+market.currency+'. Cross-currency comparisons are not supported.'};
 const amount=Number(input.amount);
 if(!Number.isFinite(amount)||amount<=0||amount>10000000)return {error:'Enter an amount greater than 0 and up to 10,000,000 '+market.currency+'.'};
 if(!market.merchants.some(m=>m.id===input.merchant))return {error:'Choose a merchant or category available in '+market.name+'.'};
 const active=wallet.filter(c=>c.country===country&&c.currency===market.currency&&(!input.cardType||input.cardType==='all'||c.type===input.cardType)&&!(state.disabled||[]).includes(c.id));
 const results=[];
 for(const card of active){
  const rule=rules.find(r=>r.card===card.id&&r.merchants.includes(input.merchant)&&r.methods.includes(input.method)&&(!r.requires||input.eligibility?.[r.requires]===true)&&!input.excluded);
  const override=(input.offers||[]).find(o=>o.card===card.id);
  let reward=null,waiver=0,notes=[],assumption=false;
  if(rule){
   const rate=rule.primeRate&&input.prime?rule.primeRate:rule.neuRate&&input.method==='neuupi'?rule.neuRate:rule.rate;
   const base=rule.step?Math.floor(amount/rule.step)*rule.step:amount;
   const used=state.used?.[rule.capBucket||rule.id];
   if(used!==undefined&&used!==''&&(!Number.isFinite(Number(used))||Number(used)<0))return {error:'Reward-cap usage must be a non-negative number.'};
   assumption=rule.cap!==null&&(used===undefined||used==='');
   const remaining=rule.cap===null?Infinity:Math.max(0,rule.cap-Number(used||0));
   reward=Math.min(base*rate,remaining);
   if(rule.fallbackRate!==undefined){
    const acceleratedSpend=rate>0?Math.min(base,remaining/rate):0;
    reward=acceleratedSpend*rate+(base-acceleratedSpend)*rule.fallbackRate;
   }
   notes.push(rule.label,rule.note);
   if(assumption)notes.push('Assumes the full reward cap is available. Enter rewards already earned to refine.');
   if(rule.waiver&&amount<=4000){
    const usedWaiver=state.used?.['bpcl-waiver'];
    waiver=Math.min(amount*.01,Math.max(0,100-Number(usedWaiver||0)));
    if(usedWaiver===undefined||usedWaiver===''){assumption=true;notes.push('Assumes the INR 100/cycle surcharge-waiver cap is available.');}
   }
  }
  if(override){
   const value=Number(override.benefit),fee=Number(override.fee||0);
   if(!Number.isFinite(value)||value<0||!Number.isFinite(fee)||fee<0)return {error:'Confirmed benefits and fees must be non-negative numbers.'};
   reward=value;waiver=0;notes=['Your confirmed total benefit replaces calculated rewards and waivers; no rewards stacked.'];assumption=false;
  }
  if(reward!==null){
   const fee=Number(override?.fee||0);
   results.push({card,rule,manual:!!override,reward:round(reward),waiver:round(waiver),fee,total:round(reward+waiver-fee),notes,assumption,currency:market.currency});
  }
 }
 results.sort((a,b)=>b.total-a.total);
 return {results,unknown:active.filter(c=>!results.some(r=>r.card.id===c.id)),amount,country,currency:market.currency};
}
function round(n){return Math.round((n+Number.EPSILON)*100)/100;}
const api={wallet,rules,sources,markets,compare};
if(typeof module!=='undefined')module.exports=api;else root.Compass=api;
})(typeof window!=='undefined'?window:globalThis);
