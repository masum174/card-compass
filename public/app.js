const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flags={IN:'🇮🇳',US:'🇺🇸',GB:'🇬🇧',CA:'🇨🇦',SG:'🇸🇬'};
const blankState=()=>({country:'IN',cardType:'all',eligibility:{},disabled:Compass.wallet.map(c=>c.id),used:{},walletOnly:false,knownCards:Compass.wallet.map(c=>c.id)});
let state=blankState(),storageOK=true,profileKey='card-compass-v2:guest';
const market=()=>Compass.markets.find(m=>m.country===state.country)||Compass.markets[0];
const money=n=>new Intl.NumberFormat(market().locale,{style:'currency',currency:market().currency,maximumFractionDigits:2}).format(n);
function validate(s){
 if(!s||!Array.isArray(s.disabled)||!s.used||typeof s.used!=='object')throw Error('Invalid settings');
 const next={...blankState(),country:Compass.markets.some(m=>m.country===s.country)?s.country:'IN',cardType:['all','credit','debit'].includes(s.cardType)?s.cardType:'all',walletOnly:s.walletOnly===true};
 next.disabled=s.disabled.filter(id=>Compass.wallet.some(c=>c.id===id));
 const known=new Set(Array.isArray(s.knownCards)?s.knownCards:(window.CompassBundledIds||Compass.wallet.map(c=>c.id)));
 for(const card of Compass.wallet)if(!known.has(card.id)&&!next.disabled.includes(card.id))next.disabled.push(card.id);
 for(const [key,value]of Object.entries(s.used)){
  if(![...Compass.rules.map(r=>r.capBucket||r.id),'bpcl-waiver'].includes(key))continue;
  if(value!==''&&(!Number.isFinite(Number(value))||Number(value)<0))throw Error('Invalid cap usage');
  next.used[key]=value;
 }
 next.eligibility={'chase-eligible':s.eligibility?.['chase-eligible']===true};
 return next;
}
try{const saved=JSON.parse(localStorage.getItem(profileKey));if(saved)state=validate(saved);}catch{storageOK=false;}
function save(){
 try{localStorage.setItem(profileKey,JSON.stringify(state));$('storage-status').textContent='Saved in this browser.';}catch{storageOK=false;$('storage-status').textContent='Browser storage unavailable. Export your settings to keep them.';}
 window.dispatchEvent(new CustomEvent('compass:change',{detail:JSON.parse(JSON.stringify(state))}));
}
const supportedCard=id=>Compass.rules.some(r=>r.card===id);
function currentCards(){return Compass.wallet.filter(c=>c.country===state.country);}
function currentRules(){const ids=new Set(currentCards().map(c=>c.id));return Compass.rules.filter(r=>ids.has(r.card));}
function drawMarkets(){
 $('country').innerHTML=Compass.markets.map(m=>'<option value="'+m.country+'">'+flags[m.country]+' '+esc(m.name)+' · '+m.currency+'</option>').join('');
 $('country').value=state.country;
 $('amount-label').textContent='Bill amount · '+market().currency;
 $('market-note').textContent='Domestic '+market().currency+' purchases · standard ongoing rewards';
 $('offer-benefit-label').textContent='Confirmed total benefit · '+market().currency;
 $('offer-fee-label').textContent='Additional fees · '+market().currency;
 $('card-type').value=state.cardType;
 $('chase-label').classList.toggle('hidden',state.country!=='GB');
 $('chase-eligible').checked=!!state.eligibility['chase-eligible'];
 for(const option of $('method').options)option.hidden=state.country!=='IN'&&['upi','neuupi'].includes(option.value);
}
function drawMerchants(reset=false){
 const previous=$('merchant').value;
 const cards=currentCards().filter(c=>supportedCard(c.id)&&(!state.walletOnly||!state.disabled.includes(c.id))&&(state.cardType==='all'||c.type===state.cardType));
 const ids=new Set(cards.map(c=>c.id));
 const available=m=>Compass.rules.some(r=>ids.has(r.card)&&r.merchants.includes(m.id)&&r.methods.includes(m.method)&&(!r.requires||state.eligibility[r.requires]===true));
 $('merchant').innerHTML=market().merchants.map(m=>'<option value="'+esc(m.id)+'" '+(available(m)?'':'disabled')+'>'+esc(m.name)+(available(m)?'':' · not supported for this selection')+'</option>').join('');
 const first=market().merchants.find(available);
 if(!reset&&market().merchants.some(m=>m.id===previous&&available(m)))$('merchant').value=previous;
 else if(!reset&&previous){$('merchant').insertAdjacentHTML('afterbegin','<option value="" disabled selected>Choose a supported spending option</option>');$('merchant').value='';}
 else if(first)$('merchant').value=first.id;
 else $('merchant').selectedIndex=-1;
 setDefaultMethod();
}
function setDefaultMethod(){
 const ids=new Set(currentCards().filter(c=>supportedCard(c.id)&&(!state.walletOnly||!state.disabled.includes(c.id))&&(state.cardType==='all'||c.type===state.cardType)).map(c=>c.id));
 for(const option of $('method').options)option.disabled=!Compass.rules.some(r=>ids.has(r.card)&&r.merchants.includes($('merchant').value)&&r.methods.includes(option.value));
 const preferred=market().merchants.find(m=>m.id===$('merchant').value)?.method||'pos';
 $('method').value=preferred;
 if($('method').selectedOptions[0]?.disabled)$('method').value=[...$('method').options].find(o=>!o.disabled)?.value||'pos';
}
function drawWallet(){
 const cards=currentCards();
 $('count').textContent=cards.filter(c=>!state.disabled.includes(c.id)&&supportedCard(c.id)).length;
 $('wallet-market').textContent=flags[state.country]+' '+market().name+' · '+cards.length+' card entries';
 $('cards').innerHTML=cards.map(c=>'<div class="wallet-card" data-name="'+esc(c.name.toLowerCase())+'"><input id="wallet-'+c.id+'" type="checkbox" '+(supportedCard(c.id)?'':'disabled ')+'data-card="'+c.id+'" '+(state.disabled.includes(c.id)?'':'checked')+'><label for="wallet-'+c.id+'">'+esc(c.name)+'<span class="tag">'+esc(c.type||'credit')+' · '+(Compass.rules.some(r=>r.card===c.id)?'Selected reward rules available':'Listed only · reward verification pending')+'</span></label></div>').join('');
 $('offer-card').innerHTML='<option value="">Choose a card</option>'+cards.filter(c=>!state.walletOnly||!state.disabled.includes(c.id)).map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
 applyWalletSearch();
}
function applyWalletSearch(){const text=$('wallet-search').value.toLowerCase().trim();document.querySelectorAll('.wallet-card').forEach(card=>card.classList.toggle('hidden',!card.dataset.name.includes(text)));}
function drawCaps(){
 const buckets=new Map();
 for(const r of currentRules())if(r.cap!==null&&!buckets.has(r.capBucket||r.id))buckets.set(r.capBucket||r.id,r);
 $('cap-fields').innerHTML=[...buckets].map(([id,r])=>'<div class="cap"><label for="cap-'+id+'">'+esc(Compass.wallet.find(c=>c.id===r.card).name)+'</label><p class="hint">'+esc(r.label)+' · '+money(r.cap)+' / '+esc(r.period)+'</p><input id="cap-'+id+'" data-cap="'+id+'" type="number" min="0" max="'+r.cap+'" step=".01" inputmode="decimal" placeholder="Unknown / full cap assumed" value="'+esc(state.used[id]??'')+'"></div>').join('')||(state.country==='IN'?'':'<p class="muted">The supported standard rewards in this market have no manual cap fields.</p>');
 if(state.country==='IN')$('cap-fields').innerHTML+='<div class="cap"><label for="waiver-cap">SBI BPCL surcharge waiver already used · INR</label><input id="waiver-cap" data-cap="bpcl-waiver" type="number" min="0" max="100" step=".01" placeholder="Unknown" value="'+esc(state.used['bpcl-waiver']??'')+'"></div>';
}
function drawCoverage(){
 const supported=new Set(Compass.rules.map(r=>r.card));
 $('coverage-cards').textContent=Compass.wallet.length;
 $('coverage-markets').textContent=Compass.markets.length;
 $('coverage-rules').textContent=supported.size;
 $('coverage-table').innerHTML=Compass.markets.map(m=>{
  const cards=Compass.wallet.filter(c=>c.country===m.country),ranked=cards.filter(c=>supported.has(c.id));
  return '<div class="coverage-row"><span>'+flags[m.country]+' '+esc(m.name)+'</span><span>'+cards.length+' listed</span><strong>'+ranked.length+' with rules</strong></div>';
 }).join('');
}
function compare(){
 const offers=[];const selected=currentCards().filter(c=>!state.disabled.includes(c.id));
 $('prime-label').classList.toggle('hidden',!(state.country==='IN'&&$('merchant').value==='amazon'));
 if(state.walletOnly&&!selected.length){$('results').innerHTML='<div class="empty"><span class="eyebrow">Your wallet</span><h2>Choose your cards once.</h2><p>Tick the cards you own, or switch off Only my cards to explore this country’s catalog.</p><button type="button" id="open-wallet">Choose my cards</button></div>';$('open-wallet').onclick=()=>openTab('wallet');return;}
 if($('offer-value').value!==''){
  if(!$('offer-card').value){$('results').innerHTML='<div class="empty error">Choose the card for your confirmed offer.</div>';return;}
  offers.push({card:$('offer-card').value,benefit:$('offer-value').value,fee:$('offer-fee').value});
 }
 if(!$('merchant').value){$('results').innerHTML='<div class="empty"><h2>Choose a supported spending option</h2><p>The previous spend is not supported by your current card selection. Choose an enabled merchant, change your selected cards, or check any account eligibility under Optional payment details.</p></div>';return;}
 const data=Compass.compare({amount:$('amount').value,country:state.country,currency:market().currency,cardType:state.cardType,merchant:$('merchant').value,method:$('method').value,prime:$('prime').checked,excluded:$('excluded').checked,eligibility:state.eligibility,offers},{...state,disabled:state.walletOnly?state.disabled:[]});
 if(data.error){$('results').innerHTML='<div class="empty error">'+esc(data.error)+'</div>';return;}
 const top=data.results[0];let html='';
 if(top){
  const tied=data.results.filter(r=>r.total===top.total).length>1;
  html='<div class="winner"><div class="eyebrow">'+(top.total<=0?'No positive benefit calculated':tied?'Joint highest calculated value':'Highest calculated value')+'</div><h2>'+esc(top.card.name)+'</h2><div class="big">'+money(top.total)+'</div><p>estimated benefit on '+money(data.amount)+'</p><div class="stats"><div><strong>'+money(top.reward)+'</strong>Rewards / confirmed offer</div><div><strong>'+money(top.waiver)+'</strong>Surcharge reversed</div></div></div>';
  html+='<p class="result-context">'+flags[state.country]+' '+market().name+' · '+(state.walletOnly?'Your selected cards':'All supported cards in this market')+'</p>';
  html+='<div class="notice">'+data.results.length+' card option(s) calculated. Coverage is incomplete; other cards may be better. '+(data.results.some(r=>r.assumption)?'Full reward caps assumed where usage is unknown. ':'')+'Standard domestic rewards only. Welcome offers, interest, annual fees and FX costs are excluded unless manually entered.</div>';
  html+='<div class="panel"><h2>Compare your options</h2><p class="hint">Point-based values can be illustrative estimates rather than cash. In particular, Coral uses an assumed INR 0.25/point and Neo INR 0.20/point; redemption costs and values vary.</p>'+data.results.map((r,i)=>'<div class="rank-row"><div class="rank-number">'+(i+1)+'</div><div class="rank-main"><strong>'+esc(r.card.name)+'</strong><span class="tag">'+esc(r.card.type||'credit')+' · '+esc(r.manual?'Confirmed total':r.rule.label)+'</span></div><strong class="rank-value">'+money(r.total)+'</strong></div><details class="explanation"><summary>Why this estimate?</summary>'+r.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+(r.fee?'<p>Entered fees: '+money(r.fee)+'</p>':'')+(r.rule&&!r.manual?'<p><a href="'+Compass.sources[r.card.id]+'" target="_blank" rel="noopener">Issuer source ↗</a> · checked '+esc(r.rule.review?.checkedAt||'2026-11-30')+'</p>':'')+'</details>').join('')+'</div>';
 }else{
  html='<div class="empty"><span class="eyebrow">Coverage still growing</span><h2>No verified calculation for this spend yet.</h2><p>The selected cards could not be calculated for this purchase. This does not mean zero rewards.</p>'+data.unknown.map(c=>'<p><strong>'+esc(c.name)+'</strong><br>'+(Compass.rules.some(r=>r.card===c.id)?'No matching verified rule for this merchant, payment method or account eligibility.':'Reward calculations have not been implemented for this card yet.')+'</p>').join('')+'<p>Change cards in My wallet or add a confirmed checkout offer.</p><button type="button" id="view-coverage">View coverage</button></div>';
 }
 html+='<details class="panel unranked"><summary>'+data.unknown.length+' cards not ranked for this purchase</summary><p>Reward rules are pending, eligibility is unconfirmed, or the payment route does not match. This does not mean zero rewards.</p>'+data.unknown.map(c=>'<p>'+esc(c.name)+'</p>').join('')+'</details>';
 $('results').innerHTML=html;
 if($('view-coverage'))$('view-coverage').onclick=()=>openTab('coverage');
}
function openTab(id){document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('hidden',s.id!==id));document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));}
function redraw(reset=false){drawMarkets();drawMerchants(reset);drawWallet();drawCaps();$('wallet-only').checked=state.walletOnly;$('offer-value').value='';compare();}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
$('country').onchange=e=>{state.country=e.target.value;save();redraw(true);};
$('form').onsubmit=e=>{e.preventDefault();compare();};
$('form').addEventListener('change',e=>{if(e.target.id==='merchant'){setDefaultMethod();$('offer-value').value='';$('offer-fee').value='0';}compare();});
$('wallet-only').onchange=e=>{state.walletOnly=e.target.checked;save();drawWallet();drawMerchants();compare();};
$('card-type').onchange=e=>{state.cardType=e.target.value;save();drawMerchants();compare();};
$('chase-eligible').onchange=e=>{state.eligibility['chase-eligible']=e.target.checked;save();drawMerchants();compare();};
$('wallet-search').oninput=applyWalletSearch;
$('cards').addEventListener('change',e=>{const id=e.target.dataset.card;if(!id)return;state.disabled=state.disabled.filter(x=>x!==id);if(!e.target.checked)state.disabled.push(id);save();drawWallet();drawMerchants();$('offer-value').value='';compare();});
$('cap-fields').addEventListener('change',e=>{const id=e.target.dataset.cap;if(!id)return;if(!e.target.checkValidity()){e.target.reportValidity();return;}state.used[id]=e.target.value;save();compare();});
$('reset-caps').onclick=()=>{state.used={};save();drawCaps();compare();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='card-compass-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('import').onclick=()=>$('import-file').click();
$('import-file').onchange=async e=>{try{if(!e.target.files[0])return;state=validate(JSON.parse(await e.target.files[0].text()));save();redraw();}catch{$('storage-status').textContent='Could not import: choose a valid Card Compass settings file.';}e.target.value='';};
window.CardCompassApp={getState:()=>JSON.parse(JSON.stringify(state)),setProfile(id,remote){profileKey='card-compass-v2:'+id;try{const local=localStorage.getItem(profileKey);state=remote?validate(remote):local?validate(JSON.parse(local)):blankState();localStorage.setItem(profileKey,JSON.stringify(state));}catch(e){if(remote)throw e;state=blankState();storageOK=false;}redraw();}};
drawCoverage();redraw();
