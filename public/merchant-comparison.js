(function(root){
 const engine=typeof module!=='undefined'?require('./engine.js'):root.Compass;
 function compare(input,state={}){
  const store=engine.merchantBrands.find(b=>b.id===input.brandId&&b.country===(input.country||'IN'));
  if(!store)return {error:'Choose a listed merchant in this country. No substitute selected.'};
  const request={...input,merchant:store.category||input.merchant};
  const baseline=engine.compare(request,state);if(baseline.error)return baseline;
  const potential=[];
  if(!input.eligibility?.['tata-partner-confirmed']&&engine.rules.some(r=>r.brands?.includes(store.id)&&r.requires==='tata-partner-confirmed')){
   const scenario=engine.compare({...request,eligibility:{...input.eligibility,'tata-partner-confirmed':true}},state);
   if(!scenario.error)for(const r of scenario.results.filter(r=>r.rule?.requires==='tata-partner-confirmed'))potential.push({...r,conditional:true});
  }
  return {...baseline,store,cash:baseline.results.filter(r=>r.benefitKind!=='restricted'),restricted:baseline.results.filter(r=>r.benefitKind==='restricted').sort((a,b)=>b.total-a.total),potential:potential.sort((a,b)=>b.total-a.total)};
 }
 const api={compare};if(typeof module!=='undefined')module.exports=api;else root.CompassMerchantComparison=api;
})(globalThis);
