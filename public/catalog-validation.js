(function(root){
function validateCatalog(data){
 const fail=message=>{throw Error('Invalid catalog: '+message);};
 if(!data||data.schemaVersion!==3||!Array.isArray(data.markets)||!data.markets.length)fail('unsupported schema');
 if(typeof data.version!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(data.checkedAt||''))fail('version and check date required');
 if(!Array.isArray(data.wallet)||!data.wallet.length||data.wallet.length>100000||!Array.isArray(data.rules)||!data.sources)fail('missing records');
 const brands=new Map();for(const b of data.merchantBrands||[]){if(typeof b.id!=='string'||brands.has(b.id)||typeof b.name!=='string'||!Array.isArray(b.sources)||b.sources.some(s=>{try{return new URL(s).protocol!=='https:';}catch{return true;}}))fail('invalid merchant brand');brands.set(b.id,b);}
 const markets=new Map(),cards=new Map(),rules=new Set(),buckets=new Map();
 const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!/["'<>\s]/.test(value);}catch{return false;}};
 for(const market of data.markets){
  if(!market||!/^[A-Z]{2}$/.test(market.country)||!/^[A-Z]{3}$/.test(market.currency)||markets.has(market.country)||typeof market.name!=='string'||typeof market.locale!=='string'||!Array.isArray(market.merchants)||!market.merchants.length)fail('invalid market');
  try{new Intl.NumberFormat(market.locale,{style:'currency',currency:market.currency});}catch{fail('invalid locale/currency');}
  const ids=new Set();
  for(const merchant of market.merchants){if(!merchant||typeof merchant.id!=='string'||ids.has(merchant.id)||typeof merchant.name!=='string'||!['pos','online','upi','neuupi'].includes(merchant.method))fail('invalid merchant');ids.add(merchant.id);}
  markets.set(market.country,{...market,merchantIds:ids});
 }
 for(const b of brands.values())if(!markets.has(b.country)||(b.category!==null&&!markets.get(b.country).merchantIds.has(b.category))||!['pos','online','upi','neuupi'].includes(b.method)||(b.allowedMethods&&(!Array.isArray(b.allowedMethods)||!b.allowedMethods.length||!b.allowedMethods.includes(b.method)||b.allowedMethods.some(m=>!['pos','online','upi','neuupi'].includes(m)))))fail('invalid merchant market or payment scope');
 if(!markets.has(data.country)||markets.get(data.country).currency!==data.currency)fail('default market mismatch');
 for(const card of data.wallet){
  if(!card||typeof card.id!=='string'||!/^[-a-z0-9]+$/.test(card.id)||cards.has(card.id)||typeof card.name!=='string'||!card.name.trim()||!['credit','debit','prepaid'].includes(card.type)||!markets.has(card.country)||card.currency!==markets.get(card.country).currency)fail('duplicate or malformed card');
  if(card.coverage&&(!/^\d{4}-\d{2}-\d{2}$/.test(card.coverage.checkedAt)||!Array.isArray(card.coverage.sources)||!card.coverage.sources.length||card.coverage.sources.some(x=>!https(x))||!Array.isArray(card.coverage.excludedMerchants)||card.coverage.excludedMerchants.some(x=>!markets.get(card.country).merchantIds.has(x))||typeof card.coverage.scope!=='string'))fail('invalid product review');
  if(card.provenance&&(!/^(CC|DC|FP)-\d{4}$/.test(card.provenance.sourceId)||!Number.isInteger(card.provenance.row)||card.provenance.row<7||!/^[a-f0-9]{64}$/.test(card.provenance.sha256)))fail('invalid import provenance');
  if(card.issuerEvidence&&(!Array.isArray(card.issuerEvidence)||card.issuerEvidence.some(x=>!https(x))))fail('invalid issuer evidence');
  if(card.listingSource&&!https(card.listingSource))fail('invalid listing source');cards.set(card.id,card);
 }
 for(const rule of data.rules){
  if(!rule||!cards.has(rule.card)||typeof rule.id!=='string'||rules.has(rule.id))fail('missing card or duplicate rule');rules.add(rule.id);
  if(cards.get(rule.card).identityStatus==='unverified-import')fail('unverified imported identity cannot have calculation rules');
  if(rule.effectiveFrom!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(rule.effectiveFrom))fail('invalid rule effective date');
  if(rule.brands&&(!Array.isArray(rule.brands)||!rule.brands.length||rule.brands.some(id=>!brands.has(id)||brands.get(id).country!==cards.get(rule.card).country)))fail('invalid scoped merchant rule');
  if(rule.priority!==undefined&&(!Number.isSafeInteger(rule.priority)||rule.priority<0))fail('invalid rule priority');
  const market=markets.get(cards.get(rule.card).country);
  if(!Array.isArray(rule.merchants)||!rule.merchants.length||rule.merchants.some(x=>!market.merchantIds.has(x))||!Array.isArray(rule.methods)||!rule.methods.length||rule.methods.some(x=>!['pos','online','upi','neuupi'].includes(x)))fail('merchant/payment route missing');
  if(typeof rule.rate!=='number'||!Number.isFinite(rule.rate)||rule.rate<0||rule.rate>1||!(rule.cap===null||(typeof rule.cap==='number'&&Number.isFinite(rule.cap)&&rule.cap>=0)))fail('invalid rate or cap');
  for(const key of ['primeRate','neuRate','fallbackRate'])if(rule[key]!==undefined&&(typeof rule[key]!=='number'||!Number.isFinite(rule[key])||rule[key]<0||rule[key]>1))fail('invalid alternate rate');
  if(rule.fallbackRate!==undefined&&rule.fallbackRate>rule.rate)fail('overflow rate exceeds main rate');
  if(rule.step!==undefined&&(!Number.isFinite(rule.step)||rule.step<=0))fail('invalid spend block');
  if(typeof rule.label!=='string'||typeof rule.note!=='string'||typeof rule.period!=='string'||!https(data.sources[rule.card]))fail('conditions and HTTPS source required');
  if(rule.requires&&!['chase-eligible','idfc-salary','hpcl-coral','hpcl-super','rupay-variant','tata-partner-confirmed'].includes(rule.requires))fail('eligibility condition needs UI support');
  for(const key of ['weekendRate','plusRate','bonusRate','maxRate'])if(rule[key]!==undefined&&(!Number.isFinite(rule[key])||rule[key]<0||rule[key]>1))fail('invalid conditional rate');
  for(const key of ['minAmount','roundDown','bonusCap','plusCap','amountRound'])if(rule[key]!==undefined&&(!Number.isFinite(rule[key])||rule[key]<0))fail('invalid calculation bound');
  if(rule.maxRate!==undefined&&rule.maxRate<rule.rate)fail('invalid reward range');
  if(rule.pointsOnly!==undefined&&typeof rule.pointsOnly!=='boolean')fail('invalid points-only flag');
  if(rule.bonusRate!==undefined&&(typeof rule.bonusBucket!=='string'||!Number.isFinite(rule.bonusCap)))fail('bonus cap missing');
  if(rule.monthlyTier&&(!Number.isFinite(rule.monthlyTier.threshold)||rule.monthlyTier.threshold<=0||!Number.isFinite(rule.monthlyTier.rate)||rule.monthlyTier.rate<rule.rate||rule.monthlyTier.rate>1))fail('invalid spend tier');
  if(rule.waiverModel){const w=rule.waiverModel;if(!Number.isFinite(w.rate)||w.rate<0||w.rate>1||!Number.isFinite(w.min)||!Number.isFinite(w.max)||w.min<0||w.max<w.min||!Number.isFinite(w.cap)||w.cap<0||typeof w.bucket!=='string'||typeof w.period!=='string')fail('invalid fuel waiver');}
  if(rule.limits!==undefined&&(!Array.isArray(rule.limits)||rule.limits.some(l=>typeof l.bucket!=='string'||!Number.isFinite(l.cap)||l.cap<0||typeof l.period!=='string')))fail('invalid aggregate cap');
  if(rule.review?.sources&&(!Array.isArray(rule.review.sources)||rule.review.sources.some(x=>!https(x))))fail('invalid evidence source');
  if(rule.waiver&&rule.card!=='bpcl')fail('new waiver model needs engine support');
  if(!rule.review||rule.review.status!=='source-checked'||!/^\d{4}-\d{2}-\d{2}$/.test(rule.review.checkedAt||''))fail('rule review required');
  const key=rule.capBucket||rule.id,value=JSON.stringify([rule.card,rule.cap,rule.period]);
  if(buckets.has(key)&&buckets.get(key)!==value)fail('inconsistent shared cap');buckets.set(key,value);
 }
 for(let i=0;i<data.rules.length;i++)for(let j=i+1;j<data.rules.length;j++){const a=data.rules[i],b=data.rules[j];if(a.card===b.card&&a.priority!==undefined&&a.priority===b.priority&&a.requires===b.requires&&a.merchants.some(m=>b.merchants.includes(m))&&a.methods.some(m=>b.methods.includes(m))&&(!a.brands||!b.brands||a.brands.some(id=>b.brands.includes(id))))fail('ambiguous rule overlap');}
 return data;
}
if(typeof module!=='undefined')module.exports={validateCatalog};else root.CardCatalogValidation={validateCatalog};
})(typeof window!=='undefined'?window:globalThis);
