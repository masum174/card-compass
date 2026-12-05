const {test}=require('node:test'),assert=require('node:assert/strict'),c=require('../public/engine.js');
const fixtures=require('./fixtures/standard-spend.json');
const disabledById=new Map();
const only=id=>{if(!disabledById.has(id))disabledById.set(id,c.wallet.filter(x=>x.id!==id).map(x=>x.id));return {disabled:disabledById.get(id)};};
const purchase=(id,extra={})=>({country:c.wallet.find(x=>x.id===id).country,amount:1000,merchant:'retail',method:'pos',date:'2026-11-30',...extra});
const calculate=(id,extra={},state={})=>c.compare(purchase(id,extra),{...only(id),...state});
test('independent standard-spend fixtures cover every reward-implemented product exactly once',()=>{
 assert.equal(new Set(fixtures.cases.map(x=>x[0])).size,new Set(c.rules.map(r=>r.card)).size);
 assert.deepEqual([...fixtures.cases.map(x=>x[0])].sort(),[...new Set(c.rules.map(x=>x.card))].sort());
 for(const [id,value,units=false,merchant='retail',date='2026-11-30'] of fixtures.cases){const r=calculate(id,{merchant,date,eligibility:{'idfc-salary':true,'chase-eligible':true}});assert.ok(!r.error,id+': '+r.error);const earned=(units?r.points:r.results)[0];assert.ok(earned,id+' should calculate');assert.equal(earned.reward,value,id);}
});
test('every listed card × merchant × payment option gets exactly one explained outcome',()=>{
 let count=0;
 for(const market of c.markets)for(const merchant of market.merchants)for(const method of ['pos','online','upi','neuupi']){
  const r=c.compare({country:market.country,amount:1000,merchant:merchant.id,method,date:'2026-12-05'});assert.ok(!r.error,merchant.id+' '+method);const expected=c.wallet.filter(x=>x.country===market.country).length;assert.equal(r.outcomes.length,expected);assert.equal(new Set(r.outcomes.map(o=>o.card.id)).size,expected);assert.equal(r.results.length+r.points.length+r.unknown.length,expected);
  for(const o of r.outcomes)assert.ok(o.reason?.length>10,o.card.id);for(const result of [...r.results,...r.points])assert.ok(Number.isFinite(result.reward)&&result.reward>=0);count+=expected;
 }
 assert.ok(count>100000);console.log('Checked '+count+' product/category/payment combinations.');
});
test('SimplySAVE / Legend / Flipkart now all calculate regular retail',()=>{
 const ids=['sbi-save','legend','flipkart'],r=c.compare(purchase('legend',{amount:3000}),{disabled:c.wallet.filter(x=>!ids.includes(x.id)).map(x=>x.id)});
 assert.deepEqual(r.results.map(x=>[x.card.id,x.reward]),[['flipkart',30],['legend',15],['sbi-save',5]]);assert.equal(r.unknown.length,0);
});
test('SimplySAVE fuel waiver respects inclusive transaction boundaries and independent cap',()=>{
 for(const [amount,expected] of [[499,0],[500,5],[3000,30],[3001,0]])assert.equal(calculate('sbi-save',{amount,merchant:'bpcl'}).results[0].waiver,expected);
 assert.equal(calculate('sbi-save',{amount:3000,merchant:'bpcl'},{used:{'sbi-save-waiver':95}}).results[0].waiver,5);
});
test('Legend uses the chosen date and the newer cash-credit valuation',()=>{
 assert.equal(calculate('legend',{amount:3000,date:'2026-11-28'}).results[0].reward,30);
 assert.equal(calculate('legend',{amount:3000,date:'2026-11-30'}).results[0].reward,15);
 assert.ok(calculate('legend',{date:'2026-02-30'}).error);
});
test('IDFC monthly threshold is incremental and does not assume whole purchase gets 10X',()=>{
 assert.equal(calculate('idfc',{amount:3000},{spend:{idfc:19000}}).results[0].reward,28.75);
 assert.equal(calculate('idfc',{amount:3000},{spend:{idfc:20000}}).results[0].reward,37.5);
 assert.ok(calculate('idfc',{}, {spend:{idfc:-1}}).error);
});
test('salary debit rewards require actual account eligibility',()=>{
 assert.equal(calculate('idfc-debit').results.length,0);assert.match(calculate('idfc-debit').outcomes[0].reason,/salary/);
 assert.equal(calculate('idfc-debit',{eligibility:{'idfc-salary':true}}).results[0].reward,1.5);
});
test('points cannot accidentally win a currency-value ranking',()=>{
 const r=calculate('in-axis-atlas');assert.equal(r.results.length,0);assert.equal(r.points[0].reward,20);assert.equal(r.points[0].benefitKind,'points');
});
test('HPCL variant choice changes fuel cashback instead of guessing the product',()=>{
 assert.equal(calculate('hpcl',{merchant:'hpcl',amount:3000}).results.length,0);
 assert.equal(calculate('hpcl',{merchant:'hpcl',amount:3000,eligibility:{'hpcl-coral':true}}).results[0].reward,75);
 assert.equal(calculate('hpcl',{merchant:'hpcl',amount:3000,eligibility:{'hpcl-super':true}}).results[0].reward,120);
});
test('Swiggy minimum and PIXEL integer rounding do not overstate small purchases',()=>{
 assert.equal(calculate('swiggy',{merchant:'swiggy',method:'online',amount:248}).results[0].reward,0);
 assert.equal(calculate('swiggy',{merchant:'swiggy',method:'online',amount:249}).results[0].reward,24.9);
 assert.equal(calculate('in-hdfc-pixel-go',{amount:199}).results[0].reward,1);
 assert.equal(calculate('in-hdfc-pixel-go',{amount:99}).results[0].reward,0);
});
test('restricted Scapia value and issuer minimum are explicit',()=>{
 assert.equal(calculate('scapia',{amount:500}).results[0].reward,0);
 const r=calculate('scapia',{amount:1000,method:'upi'}).results[0];assert.equal(r.reward,10);assert.equal(r.benefitKind,'restricted');
});
test('grocery sublimit and overall statement limit are both enforced',()=>{
 const id='in-hdfc-regalia-gold';assert.equal(calculate(id,{amount:100000,merchant:'grocery'}).results[0].reward,400);
 assert.equal(calculate(id,{amount:100000,merchant:'grocery'},{used:{[id+'-base']:9990}}).results[0].reward,10);
});
test('exactly excluded and unsupported routes are not described as missing implementations',()=>{
 assert.equal(calculate('icici-debit',{merchant:'insurance',method:'online'}).outcomes[0].status,'excluded');
 assert.equal(calculate('sbi-save',{method:'upi'}).outcomes[0].status,'unsupported-method');
 assert.ok(calculate('legend',{merchant:'utility',method:'online'}).error);assert.equal(calculate('legend',{merchant:'utility-telecom',method:'online'}).results[0].reward,3.5);
});
test('ixigo conflicting source values stay a point range, never fixed cash',()=>{
 const r=calculate('ixigo',{merchant:'amazon',method:'online'});assert.equal(r.results.length,0);assert.equal(r.points[0].reward,25);assert.equal(r.points[0].rewardMax,50);
});
test('SG True Cashback follows issuer purchase-rounding and cent truncation',()=>assert.equal(calculate('sg-amex-true',{amount:10.51}).results[0].reward,.16));

test('transaction coin cap resets for each purchase, regardless of old monthly settings',()=>{
 const r=calculate('in-axis-flipkart-super-elite',{merchant:'flipkart',method:'online',amount:5000},{used:{'in-axis-flipkart-super-elite-flipkart':150}});assert.equal(r.points[0].reward,150);
});

test('HDFC metal/premium variants do not inherit a fuel waiver from a different product',()=>{
 for(const id of ['in-hdfc-diners-club-black-metal','in-hdfc-bizblack-metal','in-hdfc-regalia-gold','in-hdfc-bizpower','in-hdfc-diners-club-privilege']){
  const r=calculate(id,{merchant:'bpcl',amount:3000});assert.equal(r.results.length,0);assert.equal(r.outcomes[0].status,'excluded');assert.match(r.outcomes[0].reason,/no fuel surcharge waiver/);
 }
 assert.equal(calculate('millennia',{merchant:'bpcl',amount:3000}).results[0].waiver,30);
 assert.equal(calculate('in-hdfc-infinia-metal-edition',{merchant:'bpcl',amount:6000}).results[0].waiver,60);
});

test('explicit priority preserves intended rewards when storage order changes',()=>{const before=calculate('millennia',{merchant:'amazon',method:'online'}).results[0].reward;const saved=[...c.rules];try{c.rules.reverse();assert.equal(calculate('millennia',{merchant:'amazon',method:'online'}).results[0].reward,before);}finally{c.rules.splice(0,c.rules.length,...saved);}});
test('inactive owned cards are excluded in wallet mode',()=>assert.equal(c.compare(purchase('legend'),{...only('legend'),walletOnly:true,portfolio:{legend:{active:false}}}).results.length,0));
