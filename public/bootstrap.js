(async function(){
 window.CompassBundledIds=window.CompassCatalog.wallet.map(c=>c.id);
 const status=document.getElementById('catalog-status');
 const config=window.CARD_COMPASS_CONFIG||{};
 try{
  const response=await fetch(config.catalogUrl||'./catalog.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Catalog unavailable');
  window.CompassCatalog=window.CardCatalogValidation.validateCatalog(await response.json());
  status.textContent='Shared catalog '+window.CompassCatalog.version+' · rules checked '+window.CompassCatalog.checkedAt;
 }catch{
  status.textContent='Bundled starter catalog · shared update unavailable. Rules checked '+window.CompassCatalog.checkedAt+'.';
 }
 try{
  for(const path of ['intelligence.js','intelligence-core.js','merchants.js','engine.js','app.js','rules-client.js','feedback.js','auth.js','workspace.js','portfolio.js','benefits.js','india-directory.js','directory-core.js','card-directory.js','merchant-comparison.js','merchant-view.js'])await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=path+'?v=0.11.0';script.onload=()=>{if(path==='app.js')document.querySelector('#form button[type=submit]').disabled=false;resolve();};script.onerror=reject;document.body.appendChild(script);});
 }catch{status.textContent='App files could not load. Reload the page or check the deployment.';}
})();
