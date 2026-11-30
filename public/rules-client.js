(function(){
 const config=window.CARD_COMPASS_CONFIG||{},form=document.getElementById('form');
 const previous=form.onsubmit;
 const status=document.createElement('p');status.id='live-rules-status';status.className='hint';status.setAttribute('role','status');document.getElementById('compare').prepend(status);
 let checking=false;
 form.onsubmit=async event=>{
  previous(event);
  if(checking)return;
  const state=CardCompassApp.getState(),country=state.country;
  const active=Compass.wallet.filter(c=>c.country===country&&(!state.walletOnly||!state.disabled.includes(c.id))&&(state.cardType==='all'||state.cardType===c.type));
  const merchant=document.getElementById('merchant').value,method=document.getElementById('method').value;
  const missing=active.filter(c=>!Compass.rules.some(r=>r.card===c.id&&r.merchants.includes(merchant)&&r.methods.includes(method)));
  if(!missing.length){status.textContent='Published rules cover this selection.';return;}
  if(!config.rulesApiUrl){status.textContent=missing.length+' selected card(s) have incomplete coverage in the latest published data. Estimates are shown where available.';return;}
  if(!config.rulesApiUrl.startsWith('https://')&&!config.rulesApiUrl.startsWith('http://localhost:')){status.textContent='Live rule lookup requires a secure backend endpoint.';return;}
  checking=true;status.textContent='Checking the latest shared rules for your selection…';
  const snapshot=JSON.stringify({country,cards:active.map(c=>c.id),merchant,method,amount:document.getElementById('amount').value});
  try{
   const response=await fetch(config.rulesApiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({country,cards:missing.map(c=>c.id),merchant}),signal:AbortSignal.timeout(20000)});
   const result=await response.json();if(!response.ok)throw Error(result.error||'Lookup unavailable');
   const current=CardCompassApp.getState();const ids=Compass.wallet.filter(c=>c.country===current.country&&(!current.walletOnly||!current.disabled.includes(c.id))&&(current.cardType==='all'||current.cardType===c.type)).map(c=>c.id);
   if(snapshot!==JSON.stringify({country:current.country,cards:ids,merchant:document.getElementById('merchant').value,method:document.getElementById('method').value,amount:document.getElementById('amount').value})){status.textContent='Selection changed. Compare again to refresh these cards.';return;}
   CardCompassApp.applyCatalog(result.catalog);
   const unresolved=missing.filter(c=>!Compass.rules.some(r=>r.card===c.id&&r.merchants.includes(merchant)&&r.methods.includes(method))).length;
   status.textContent=unresolved?'Latest feed checked. '+unresolved+' card(s) still await verified rules; the request has been recorded.':'Updated rules loaded and comparison recalculated.';
  }catch(error){status.textContent='Live refresh could not be confirmed. Existing estimates remain visible. '+error.message;}
  finally{checking=false;}
 };
})();