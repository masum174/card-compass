const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flags={IN:'🇮🇳',US:'🇺🇸',GB:'🇬🇧',CA:'🇨🇦',SG:'🇸🇬'};
const flag=country=>flags[country]||country.replace(/[A-Z]/g,c=>String.fromCodePoint(c.charCodeAt(0)+127397));
const blankState=()=>({country:Compass.markets[0].country,cardType:'all',eligibility:{},spend:{},portfolio:{},ledger:[],benefitUsage:{},disabled:Compass.wallet.map(c=>c.id),used:{},walletOnly:false,knownCards:Compass.wallet.map(c=>c.id)});
let state=blankState(),storageOK=true,profileKey='card-compass-v2:guest';
const market=()=>Compass.markets.find(m=>m.country===state.country)||Compass.markets[0];
const money=n=>new Intl.NumberFormat(market().locale,{style:'currency',currency:market().currency,maximumFractionDigits:2}).format(n);
function validate(s){
 if(!s||!Array.isArray(s.disabled)||!s.used||typeof s.used!=='object')throw Error('Invalid settings');
 const next={...blankState(),country:Compass.markets.some(m=>m.country===s.country)?s.country:Compass.markets[0].country,cardType:['all','credit','debit','prepaid'].includes(s.cardType)?s.cardType:'all',walletOnly:s.walletOnly===true};
 next.disabled=s.disabled.filter(id=>Compass.wallet.some(c=>c.id===id));
 const known=new Set(Array.isArray(s.knownCards)?s.knownCards:(window.CompassBundledIds||Compass.wallet.map(c=>c.id)));
 for(const card of Compass.wallet)if(!known.has(card.id)&&!next.disabled.includes(card.id))next.disabled.push(card.id);
 for(const [key,value]of Object.entries(s.used)){
  if(![...Compass.rules.flatMap(r=>[r.capBucket||r.id,r.waiverModel?.bucket,r.bonusBucket,...(r.limits||[]).map(l=>l.bucket)]),'bpcl-waiver'].includes(key))continue;
  if(value!==''&&(!Number.isFinite(Number(value))||Number(value)<0))throw Error('Invalid cap usage');
  next.used[key]=value;
 }
 for(const key of ['chase-eligible','idfc-salary','hpcl-coral','hpcl-super','flipkart-plus','rupay-variant'])next.eligibility[key]=s.eligibility?.[key]===true;
 for(const [key,value] of Object.entries(s.spend||{}))if(Compass.wallet.some(c=>c.id===key)&&(value===''||(Number.isFinite(Number(value))&&Number(value)>=0)))next.spend[key]=value;
 for(const [id,m] of Object.entries(s.portfolio||{})){
  if(!Compass.wallet.some(c=>c.id===id)||!m||typeof m!=='object')continue;
  const meta={nickname:String(m.nickname||'').slice(0,50),active:m.active!==false,ltf:m.ltf===true};
  for(const key of ['limit','outstanding','annualFee'])if(m[key]!==''&&m[key]!==undefined&&Number.isFinite(+m[key])&&+m[key]>=0&&+m[key]<=100000000)meta[key]=+m[key];
  if(/^\d{4}-\d{2}-\d{2}$/.test(m.dueDate||''))meta.dueDate=m.dueDate;
  next.portfolio[id]=meta;
 }
 next.ledger=(Array.isArray(s.ledger)?s.ledger:[]).filter(r=>r&&Compass.wallet.some(c=>c.id===r.card)&&['spend','cashback','points','benefit'].includes(r.kind)&&Number.isFinite(+r.amount)&&+r.amount>=0&&+r.amount<=100000000&&/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')).slice(-1000).map(r=>({id:String(r.id).slice(0,80),card:r.card,kind:r.kind,amount:+r.amount,date:r.date}));
 for(const [key,value] of Object.entries(s.benefitUsage||{}))if(/^[a-z0-9-]+:[0-9Q-]+$/.test(key)&&Number.isInteger(value)&&value>=0&&value<=1000)next.benefitUsage[key]=value;
 return next;
}
try{const saved=JSON.parse(localStorage.getItem(profileKey));if(saved)state=validate(saved);}catch{storageOK=false;}
function save(){
 try{localStorage.setItem(profileKey,JSON.stringify(state));$('storage-status').textContent='Saved in this browser.';}catch{storageOK=false;$('storage-status').textContent='Browser storage unavailable. Export your settings to keep them.';}
 window.dispatchEvent(new CustomEvent('compass:change',{detail:JSON.parse(JSON.stringify(state))}));
}
const cardName=card=>card.id==='hpcl'&&(state.eligibility['hpcl-super']||state.eligibility['hpcl-coral'])?'ICICI HPCL '+(state.eligibility['hpcl-super']?'Super Saver':'Coral Visa'):card.name;
const supportedCard=id=>Compass.rules.some(r=>r.card===id);
function currentCards(){return Compass.wallet.filter(c=>c.country===state.country);}
function currentRules(){const ids=new Set(currentCards().map(c=>c.id));return Compass.rules.filter(r=>ids.has(r.card));}
function drawMarkets(){
 $('country').innerHTML=Compass.markets.map(m=>'<option value="'+m.country+'">'+flag(m.country)+' '+esc(m.name)+' · '+m.currency+'</option>').join('');
 $('country').value=state.country;
 $('amount-label').textContent='Bill amount · '+market().currency;
 $('market-note').textContent='Domestic '+market().currency+' purchases · standard ongoing rewards';
 $('offer-benefit-label').textContent='Confirmed total benefit · '+market().currency;
 $('offer-fee-label').textContent='Additional fees · '+market().currency;
 $('card-type').value=state.cardType;
 $('chase-label').classList.toggle('hidden',state.country!=='GB');
 $('chase-eligible').checked=!!state.eligibility['chase-eligible'];
 $('rupay-variant').checked=!!state.eligibility['rupay-variant'];
 $('idfc-salary').checked=!!state.eligibility['idfc-salary'];$('flipkart-plus').checked=!!state.eligibility['flipkart-plus'];
 $('hpcl-variant').value=state.eligibility['hpcl-coral']?'coral':state.eligibility['hpcl-super']?'super':'';
 $('idfc-prior-spend').value=state.spend.idfc??'';
 $('india-details').classList.toggle('hidden',state.country!=='IN');
 for(const option of $('method').options)option.hidden=state.country!=='IN'&&['upi','neuupi'].includes(option.value);
}
function drawMerchants(reset=false){
 const previous=$('merchant').value;
 $('merchant').innerHTML=market().merchants.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('');
 if(!reset&&market().merchants.some(m=>m.id===previous))$('merchant').value=previous;
 setDefaultMethod();
}
function setDefaultMethod(){
 for(const option of $('method').options)option.disabled=false;
 $('method').value=market().merchants.find(m=>m.id===$('merchant').value)?.method||'pos';
}
function drawWallet(){
 const cards=currentCards();
 $('count').textContent=cards.filter(c=>!state.disabled.includes(c.id)).length;
 $('wallet-market').textContent=flag(state.country)+' '+market().name+' · '+cards.length+' card entries';
 renderWalletPage();
 $('offer-card').innerHTML='<option value="">Choose a card</option>'+cards.filter(c=>!state.walletOnly||!state.disabled.includes(c.id)).map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
}

let walletPage=0;
function renderWalletPage(){const q=$('wallet-search').value.toLowerCase().trim(),cards=currentCards().filter(c=>(c.name+' '+(c.issuer||'')+' '+(c.provenance?.sourceId||'')).toLowerCase().includes(q)),size=48;walletPage=Math.min(walletPage,Math.max(0,Math.ceil(cards.length/size)-1));$('cards').innerHTML=cards.slice(walletPage*size,(walletPage+1)*size).map(c=>'<div class="wallet-card" data-name="'+esc(c.name.toLowerCase())+'"><input id="wallet-'+c.id+'" type="checkbox" data-card="'+c.id+'" '+(state.disabled.includes(c.id)?'':'checked')+'><label for="wallet-'+c.id+'">'+esc(c.name)+'<span class="tag">'+esc(c.type)+' · '+(Compass.rules.some(r=>r.card===c.id)?'Published calculation rules':c.identityStatus==='unverified-import'?'Workbook listing · identity and rewards unverified':'Reward calculation pending')+'</span></label></div>').join('')||'<p>No cards match your search.</p>';$('wallet-page').textContent=cards.length+' matches · '+(walletPage+1)+' / '+Math.max(1,Math.ceil(cards.length/size));$('wallet-prev').disabled=walletPage===0;$('wallet-next').disabled=(walletPage+1)*size>=cards.length;}
function applyWalletSearch(){walletPage=0;renderWalletPage();}
$('wallet-prev').onclick=()=>{walletPage--;renderWalletPage();};$('wallet-next').onclick=()=>{walletPage++;renderWalletPage();};
function drawCaps(){
 const buckets=new Map();
 for(const r of currentRules()){
  const add=(id,cap,period,label,units)=>{if(cap!==null&&cap!==undefined&&!buckets.has(id))buckets.set(id,{card:r.card,cap,period,label,units});};
  if(r.period!=='transaction')add(r.capBucket||r.id,r.cap,r.period,r.label,r.pointsOnly?'reward units':market().currency);
  if(r.waiverModel){const w=r.waiverModel;add(w.bucket,w.cap,w.period,'Fuel surcharge waiver',market().currency);}
  if(r.bonusRate)add(r.bonusBucket,r.bonusCap,r.period,'Additional category points value',market().currency);
  for(const l of r.limits||[])add(l.bucket,l.cap,l.period,'Shared overall reward limit',market().currency);
 }
 if(state.country==='IN')buckets.set('bpcl-waiver',{card:'bpcl',cap:100,period:'statement cycle',label:'Fuel surcharge waiver',units:'INR'});
 const visible=[...buckets].filter(([,r])=>!state.walletOnly||!state.disabled.includes(r.card));
 $('cap-fields').innerHTML=visible.map(([id,r])=>'<div class="cap"><label for="cap-'+esc(id)+'">'+esc(Compass.wallet.find(c=>c.id===r.card).name)+'</label><p class="hint">'+esc(r.label)+' · '+r.cap+' '+esc(r.units)+' / '+esc(r.period)+'</p><input id="cap-'+esc(id)+'" data-cap="'+esc(id)+'" type="number" min="0" max="'+r.cap+'" step=".01" inputmode="decimal" placeholder="Unknown / full cap assumed" value="'+esc(state.used[id]??'')+'"></div>').join('')||'<p class="muted">No adjustable reward caps for this selection.</p>';
}
function drawCoverage(){
 const supported=new Set(Compass.rules.map(r=>r.card));
 $('coverage-cards').textContent=Compass.wallet.length;
 $('coverage-markets').textContent=Compass.markets.length;
 $('coverage-rules').textContent=supported.size;
 $('coverage-table').innerHTML=Compass.markets.map(m=>{
  const cards=Compass.wallet.filter(c=>c.country===m.country),ranked=cards.filter(c=>supported.has(c.id));
  return '<div class="coverage-row"><span>'+flag(m.country)+' '+esc(m.name)+'</span><span>'+cards.length+' listed</span><strong>'+ranked.length+' with rules</strong></div>';
 }).join('');
}
function compare(){
 const activeIds=new Set(currentCards().filter(c=>(!state.walletOnly||!state.disabled.includes(c.id))&&(state.cardType==='all'||state.cardType===c.type)).map(c=>c.id));
 for(const [id,cards] of Object.entries({'idfc-salary':['idfc-debit'],'flipkart-plus':['in-axis-flipkart-super-elite'],'rupay-variant':['in-hdfc-tata-neu-infinity']}))$(id).closest('label').classList.toggle('hidden',!cards.some(c=>activeIds.has(c)));
 for(const [id,card] of [['hpcl-variant','hpcl'],['idfc-prior-spend','idfc']]){const hidden=!activeIds.has(card);$(id).classList.toggle('hidden',hidden);document.querySelector('label[for="'+id+'"]').classList.toggle('hidden',hidden);}
 const dateHidden=!activeIds.has('legend')&&!activeIds.has('in-hdfc-diners-club-black-metal');$('purchase-date').classList.toggle('hidden',dateHidden);document.querySelector('label[for="purchase-date"]').classList.toggle('hidden',dateHidden);
 const offers=[];const selected=currentCards().filter(c=>!state.disabled.includes(c.id));
 $('prime-label').classList.toggle('hidden',!(state.country==='IN'&&$('merchant').value==='amazon'));
 if(state.walletOnly&&!selected.length){$('results').innerHTML='<div class="empty"><span class="eyebrow">Your wallet</span><h2>Choose your cards once.</h2><p>Tick the cards you own, or switch off Only my cards to explore this country’s catalog.</p><button type="button" id="open-wallet">Choose my cards</button></div>';$('open-wallet').onclick=()=>openTab('wallet');return;}
 if($('offer-value').value!==''){
  if(!$('offer-card').value){$('results').innerHTML='<div class="empty error">Choose the card for your confirmed offer.</div>';return;}
  offers.push({card:$('offer-card').value,benefit:$('offer-value').value,fee:$('offer-fee').value});
 }
 if(!$('merchant').value){$('results').innerHTML='<div class="empty"><h2>Choose a supported spending option</h2><p>The previous spend is not supported by your current card selection. Choose an enabled merchant, change your selected cards, or check any account eligibility under Optional payment details.</p></div>';return;}
 const data=Compass.compare({amount:$('amount').value,country:state.country,currency:market().currency,cardType:state.cardType,merchant:$('merchant').value,method:$('method').value,verifiedOffers:window.CompassIntelligence?.offers||[],prime:$('prime').checked,date:$('purchase-date').value,excluded:$('excluded').checked,eligibility:state.eligibility,offers},{...state,disabled:state.walletOnly?state.disabled:[]});
 if(data.error){$('results').innerHTML='<div class="empty error">'+esc(data.error)+'</div>';return;}
 data.results.sort((a,b)=>(a.benefitKind==='restricted')-(b.benefitKind==='restricted')||b.total-a.total);
 const top=data.results.find(r=>r.benefitKind!=='restricted')||data.results[0];let html='';
 const explain=r=>'<details class="explanation"><summary>Calculation and issuer terms</summary>'+r.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+(r.fee?'<p>Entered fees: '+money(r.fee)+'</p>':'')+(r.rule&&!r.manual?'<p>'+[...new Set(r.rule.review?.sources||[Compass.sources[r.card.id]])].map((url,i)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">Issuer source '+(i+1)+' ↗</a>').join(' · ')+' · checked '+esc(r.rule.review?.checkedAt||'')+'</p>':'')+'</details>';
 if(top){
  const tied=data.results.filter(r=>r.total===top.total).length>1;
  html='<div class="winner"><div class="eyebrow">'+(top.total<=0?'No positive benefit calculated':tied?'Joint highest estimated value':'Highest estimated value among valued cards')+'</div><h2>'+esc(cardName(top.card))+'</h2><div class="big">'+money(top.total)+'</div><p>estimated value on '+money(data.amount)+(top.benefitKind==='restricted'?' · restricted redemption':'')+'</p><div class="stats"><div><strong>'+money(top.reward)+'</strong>Reward value / confirmed offer</div><div><strong>'+money(top.waiver)+'</strong>Surcharge reversed</div></div></div>';
  html+='<p class="result-context">'+flag(state.country)+' '+market().name+' · '+(state.walletOnly?'Your selected cards':'Listed cards in this market')+'</p>';
  html+='<div class="notice">'+data.results.length+' cash-value estimate(s), '+data.points.length+' points-only calculation(s). '+(data.results.some(r=>r.assumption)?'Check the assumptions shown below. ':'')+'Restricted balances and point estimates are not necessarily cash. Cards shown in reward units may be better depending on redemption. Welcome offers, annual fees, interest, FX and transaction fees are excluded unless entered.</div>';
  html+='<div class="panel"><h2>Compare estimated values</h2><p class="hint">Standard earn rates only where shown. Base-only estimates can miss extra rewards from selected packs, monthly tiers or checkout offers. Coral / Rubyx estimates assume INR 0.25 per point and Neo INR 0.20; these are illustrative values.</p>'+data.results.map((r,i)=>'<p class="hint">'+(r.benefitKind==='restricted'?'Restricted redemption value':'Cash / statement-value estimate')+'</p><div class="rank-row"><div class="rank-number">'+data.results.slice(0,i+1).filter(x=>(x.benefitKind==='restricted')===(r.benefitKind==='restricted')).length+'</div><div class="rank-main"><strong>'+esc(cardName(r.card))+'</strong><span class="tag">'+esc(r.manual?'Confirmed total':r.offer?'Verified '+r.offer.kind+' offer':r.rule.label)+'</span></div><strong class="rank-value">'+money(r.total)+'</strong></div>'+explain(r)).join('')+'</div>';
 }else{
  html='<div class="empty"><span class="eyebrow">Your comparison</span><h2>'+(data.points.length?'Reward units calculated.':'This purchase needs a closer match.')+'</h2><p>'+(data.points.length?'See the points earned below. These reward currencies cannot be fairly ranked in rupees without a redemption value.':'Each selected card is checked below. The reason explains an excluded category, payment route or missing account detail.')+'</p></div>';
 }
 if(data.points.length)html+='<div class="panel"><h2>Points and miles earned</h2><p class="hint">Shown separately: reward units from different programmes are not equal in value. Order follows the catalog, not a monetary ranking.</p>'+data.points.map(r=>'<div class="rank-row"><div class="rank-main"><strong>'+esc(cardName(r.card))+'</strong><span class="tag">'+esc(r.rule.label)+'</span></div><strong class="rank-value">'+r.reward.toLocaleString(market().locale)+(r.rewardMax?'–'+r.rewardMax.toLocaleString(market().locale):'')+' units</strong></div>'+explain(r)).join('')+'</div>';
 const unresolved=data.outcomes.filter(o=>!['calculated','points'].includes(o.status));
 if(unresolved.length)html+='<div class="panel unranked"><h2>Other selected card checks</h2>'+unresolved.slice(0,40).map(o=>'<div class="card-check"><strong>'+esc(o.card.name)+'</strong><span class="tag">'+esc({'excluded':'Excluded from standard rewards','unsupported-method':'Choose a different payment route','needs-details':'More specific details needed','terms-check':'Merchant terms need confirmation'}[o.status]||o.status)+'</span><p>'+esc(o.reason)+'</p>'+(o.source?'<a href="'+esc(o.source)+'" target="_blank" rel="noopener">Issuer terms ↗</a>':'')+'</div>').join('')+(unresolved.length>40?'<p>'+unresolved.length+' unresolved entries in total.</p><button id="show-other-checks" type="button">Show all remaining card checks</button>':'')+'</div>';
 $('results').innerHTML=html;
 if($('show-other-checks'))$('show-other-checks').onclick=()=>{const b=$('show-other-checks'),fragment=document.createDocumentFragment();for(const o of unresolved.slice(40)){const box=document.createElement('div');box.className='card-check';const h=document.createElement('strong'),p=document.createElement('p');h.textContent=o.card.name;p.textContent=o.reason;box.append(h,p);if(o.source){const a=document.createElement('a');a.href=o.source;a.target='_blank';a.rel='noopener';a.textContent='Issuer terms ↗';box.append(a);}fragment.append(box);}b.replaceWith(fragment);};
 if($('view-coverage'))$('view-coverage').onclick=()=>openTab('coverage');
}
function openTab(id){document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('hidden',s.id!==id));document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));}
function redraw(reset=false){drawMarkets();drawMerchants(reset);drawWallet();drawCaps();$('wallet-only').checked=state.walletOnly;$('offer-value').value='';compare();}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
$('country').onchange=e=>{state.country=e.target.value;save();redraw(true);};
$('form').onsubmit=e=>{e.preventDefault();compare();};
$('form').addEventListener('change',e=>{if(e.target.id==='merchant'){setDefaultMethod();$('offer-value').value='';$('offer-fee').value='0';}compare();});
$('wallet-only').onchange=e=>{state.walletOnly=e.target.checked;save();drawWallet();drawCaps();drawMerchants();compare();};
$('card-type').onchange=e=>{state.cardType=e.target.value;save();drawMerchants();compare();};
$('chase-eligible').onchange=e=>{state.eligibility['chase-eligible']=e.target.checked;save();drawMerchants();compare();};
$('rupay-variant').onchange=e=>{state.eligibility['rupay-variant']=e.target.checked;save();compare();};
$('idfc-salary').onchange=e=>{state.eligibility['idfc-salary']=e.target.checked;save();compare();};
$('flipkart-plus').onchange=e=>{state.eligibility['flipkart-plus']=e.target.checked;save();compare();};
$('hpcl-variant').onchange=e=>{state.eligibility['hpcl-coral']=e.target.value==='coral';state.eligibility['hpcl-super']=e.target.value==='super';save();compare();};
$('idfc-prior-spend').onchange=e=>{if(!e.target.checkValidity()){e.target.reportValidity();return;}state.spend.idfc=e.target.value;save();compare();};
const today=new Date();$('purchase-date').value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
$('wallet-search').oninput=applyWalletSearch;
$('cards').addEventListener('change',e=>{const id=e.target.dataset.card;if(!id)return;state.disabled=state.disabled.filter(x=>x!==id);if(!e.target.checked)state.disabled.push(id);save();drawWallet();drawCaps();drawMerchants();$('offer-value').value='';compare();});
$('cap-fields').addEventListener('change',e=>{const id=e.target.dataset.cap;if(!id)return;if(!e.target.checkValidity()){e.target.reportValidity();return;}state.used[id]=e.target.value;save();compare();});
$('reset-caps').onclick=()=>{state.used={};save();drawCaps();compare();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='card-compass-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('import').onclick=()=>$('import-file').click();
$('import-file').onchange=async e=>{try{if(!e.target.files[0])return;state=validate(JSON.parse(await e.target.files[0].text()));save();redraw();}catch{$('storage-status').textContent='Could not import: choose a valid Card Compass settings file.';}e.target.value='';};
window.CardCompassApp={applyCatalog(data){
 const next=window.CardCatalogValidation.validateCatalog(data);
 Compass.wallet.splice(0,Compass.wallet.length,...next.wallet);
 Compass.rules.splice(0,Compass.rules.length,...next.rules);
 Compass.markets.splice(0,Compass.markets.length,...next.markets);
 Compass.merchantBrands.splice(0,Compass.merchantBrands.length,...(next.merchantBrands||[]));
 for(const key of Object.keys(Compass.sources))delete Compass.sources[key];
 Object.assign(Compass.sources,next.sources);
 state=validate(state);save();drawCoverage();redraw();
},updateSettings(patch){state=validate({...state,...patch});save();redraw();},getState:()=>JSON.parse(JSON.stringify(state)),setProfile(id,remote){profileKey='card-compass-v2:'+id;try{const local=localStorage.getItem(profileKey);state=remote?validate(remote):local?validate(JSON.parse(local)):blankState();localStorage.setItem(profileKey,JSON.stringify(state));}catch(e){if(remote)throw e;state=blankState();storageOK=false;}redraw();}};
drawCoverage();redraw();
