(function(root){
function validateCatalog(data){
 const fail=message=>{throw Error('Invalid catalog: '+message);};
 if(!data||data.schemaVersion!==2||!Array.isArray(data.markets)||!data.markets.length)fail('unsupported schema');
 if(typeof data.version!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(data.checkedAt||''))fail('version and check date required');
 if(!Array.isArray(data.wallet)||!data.wallet.length||data.wallet.length>100000||!Array.isArray(data.rules)||!data.sources)fail('missing records');
 const markets=new Map(),cards=new Map(),rules=new Set(),buckets=new Map();
 const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!/["'<>\s]/.test(value);}catch{return false;}};
 for(const market of data.markets){
  if(!market||!/^[A-Z]{2}$/.test(market.country)||!/^[A-Z]{3}$/.test(market.currency)||markets.has(market.country)||typeof market.name!=='string'||typeof market.locale!=='string'||!Array.isArray(market.merchants)||!market.merchants.length)fail('invalid market');
  try{new Intl.NumberFormat(market.locale,{style:'currency',currency:market.currency});}catch{fail('invalid locale/currency');}
  const ids=new Set();
  for(const merchant of market.merchants){if(!merchant||typeof merchant.id!=='string'||ids.has(merchant.id)||typeof merchant.name!=='string'||!['pos','online','upi','neuupi'].includes(merchant.method))fail('invalid merchant');ids.add(merchant.id);}
  markets.set(market.country,{...market,merchantIds:ids});
 }
 if(!markets.has(data.country)||markets.get(data.country).currency!==data.currency)fail('default market mismatch');
 for(const card of data.wallet){
  if(!card||typeof card.id!=='string'||!/^[-a-z0-9]+$/.test(card.id)||cards.has(card.id)||typeof card.name!=='string'||!card.name.trim()||!['credit','debit'].includes(card.type)||!markets.has(card.country)||card.currency!==markets.get(card.country).currency)fail('duplicate or malformed card');
  if(card.listingSource&&!https(card.listingSource))fail('invalid listing source');cards.set(card.id,card);
 }
 for(const rule of data.rules){
  if(!rule||!cards.has(rule.card)||typeof rule.id!=='string'||rules.has(rule.id))fail('missing card or duplicate rule');rules.add(rule.id);
  const market=markets.get(cards.get(rule.card).country);
  if(!Array.isArray(rule.merchants)||!rule.merchants.length||rule.merchants.some(x=>!market.merchantIds.has(x))||!Array.isArray(rule.methods)||!rule.methods.length||rule.methods.some(x=>!['pos','online','upi','neuupi'].includes(x)))fail('merchant/payment route missing');
  if(typeof rule.rate!=='number'||!Number.isFinite(rule.rate)||rule.rate<0||rule.rate>1||!(rule.cap===null||(typeof rule.cap==='number'&&Number.isFinite(rule.cap)&&rule.cap>=0)))fail('invalid rate or cap');
  for(const key of ['primeRate','neuRate','fallbackRate'])if(rule[key]!==undefined&&(typeof rule[key]!=='number'||!Number.isFinite(rule[key])||rule[key]<0||rule[key]>1))fail('invalid alternate rate');
  if(rule.fallbackRate!==undefined&&rule.fallbackRate>rule.rate)fail('overflow rate exceeds main rate');
  if(rule.step!==undefined&&(!Number.isFinite(rule.step)||rule.step<=0))fail('invalid spend block');
  if(typeof rule.label!=='string'||typeof rule.note!=='string'||typeof rule.period!=='string'||!https(data.sources[rule.card]))fail('conditions and HTTPS source required');
  if(rule.requires&&rule.requires!=='chase-eligible')fail('eligibility condition needs UI support');
  if(rule.waiver&&rule.card!=='bpcl')fail('new waiver model needs engine support');
  if(!rule.review||rule.review.status!=='source-checked'||!/^\d{4}-\d{2}-\d{2}$/.test(rule.review.checkedAt||''))fail('rule review required');
  const key=rule.capBucket||rule.id,value=JSON.stringify([rule.card,rule.cap,rule.period]);
  if(buckets.has(key)&&buckets.get(key)!==value)fail('inconsistent shared cap');buckets.set(key,value);
 }
 return data;
}
if(typeof module!=='undefined')module.exports={validateCatalog};else root.CardCatalogValidation={validateCatalog};
})(typeof window!=='undefined'?window:globalThis);
