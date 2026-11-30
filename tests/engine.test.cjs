const {test}=require('node:test');const assert=require('node:assert/strict');const c=require('../public/engine.js');
const input={amount:3000,merchant:'bpcl',method:'pos'};
test('BPCL reward and waiver are separate',()=>{const r=c.compare(input).results.find(x=>x.card.id==='bpcl');assert.equal(r.reward,97.5);assert.equal(r.waiver,30);assert.equal(r.total,127.5);});
test('an unselected card is excluded',()=>assert.ok(!c.compare(input,{disabled:['bpcl']}).results.some(r=>r.card.id==='bpcl')));
test('fuel card does not inherit UPI rewards',()=>assert.equal(c.compare({...input,method:'upi'}).results.length,0));
test('fully used caps stop both benefits',()=>assert.equal(c.compare(input,{used:{'bpcl-fuel':325,'bpcl-waiver':100}}).results.find(x=>x.card.id==='bpcl').total,0));
test('partial cap is respected',()=>assert.equal(c.compare(input,{used:{'bpcl-fuel':320,'bpcl-waiver':95}}).results.find(x=>x.card.id==='bpcl').total,10));
test('waiver upper transaction bound',()=>assert.equal(c.compare({...input,amount:4001}).results[0].waiver,0));
test('excluded purchases have no automatic recommendation',()=>assert.equal(c.compare({...input,excluded:true}).results.length,0));
test('Swiggy ranking',()=>assert.equal(c.compare({amount:1000,merchant:'swiggy',method:'online'}).results[0].card.id,'swiggy'));
test('Myntra ranking',()=>assert.equal(c.compare({amount:1000,merchant:'myntra',method:'online'}).results[0].card.id,'flipkart'));
test('manual total replaces reward and waiver',()=>{const r=c.compare({...input,offers:[{card:'bpcl',benefit:200,fee:10}]}).results.find(x=>x.card.id==='bpcl');assert.equal(r.total,190);assert.equal(r.waiver,0);});
test('bad amounts are rejected',()=>{for(const amount of [0,-1,Infinity,NaN,10000001])assert.ok(c.compare({...input,amount}).error);});
test('unsupported countries fail visibly',()=>assert.ok(c.compare({...input,country:'ZZ'}).error));
test('unknown cards do not become zero-reward cards',()=>assert.ok(c.compare(input).unknown.some(x=>x.id==='pinnacle')));

test('US restaurant ranking uses USD and no Indian products',()=>{const r=c.compare({country:'US',currency:'USD',amount:100,merchant:'restaurant',method:'pos'});assert.equal(r.results[0].card.id,'us-freedom');assert.equal(r.results[0].total,3);assert.ok(r.results.every(x=>x.card.country==='US'));assert.equal(r.currency,'USD');});
test('US retail ranking uses flat cashback',()=>assert.equal(c.compare({country:'US',amount:100,merchant:'retail',method:'pos'}).results[0].card.id,'us-wf-active'));
test('Canada grocery capped rewards fall back on excess spend',()=>{const r=c.compare({country:'CA',amount:1000,merchant:'grocery',method:'pos'},{used:{'ca-simplycash-preferred-grocery':1180}}).results.find(x=>x.card.id==='ca-simplycash-preferred');assert.equal(r.reward,30);});
test('Canada exhausted grocery cap earns base rate',()=>{const r=c.compare({country:'CA',amount:1000,merchant:'grocery',method:'pos'},{used:{'ca-simplycash-preferred-grocery':1200}}).results.find(x=>x.card.id==='ca-simplycash-preferred');assert.equal(r.reward,20);});
test('Singapore retail ranking uses SGD',()=>{const r=c.compare({country:'SG',amount:100,merchant:'retail',method:'pos'});assert.equal(r.results[0].card.id,'sg-citi-cashbackplus');assert.equal(r.results[0].total,1.6);});
test('UK Amazon rewards use GBP',()=>assert.equal(c.compare({country:'GB',amount:100,merchant:'amazon',method:'online'}).results[0].total,1));
test('UK conditional debit rewards are excluded without qualification',()=>assert.equal(c.compare({country:'GB',amount:100,merchant:'grocery',method:'pos',cardType:'debit'}).results.length,0));
test('UK qualified debit reward respects its cap',()=>{const r=c.compare({country:'GB',amount:2000,merchant:'grocery',method:'pos',cardType:'debit',eligibility:{'chase-eligible':true}});assert.equal(r.results[0].total,20);});
test('cross-currency comparisons fail visibly',()=>assert.ok(c.compare({country:'GB',currency:'USD',amount:100,merchant:'retail',method:'pos'}).error));
test('Indian debit categories share the same reward cap',()=>{const r=c.compare({country:'IN',amount:1000,merchant:'grocery',method:'pos',cardType:'debit'},{used:{'in-hdfc-debit-shared':748}});assert.equal(r.results[0].reward,2);});
test('debit-only comparison excludes credit products',()=>{const r=c.compare({country:'IN',amount:1000,merchant:'grocery',method:'pos',cardType:'debit'});assert.ok(r.results.every(x=>x.card.type==='debit'));});
test('SBI Cashback online cap follows 2026 revision',()=>{const r=c.compare({country:'IN',amount:50000,merchant:'amazon',method:'online'}).results.find(x=>x.card.id==='in-sbi-cashback');assert.equal(r.reward,2000);});

test('Coral and Neo wallet calculates retail estimates',()=>{const keep=['coral-v','neo'];const r=c.compare({amount:3000,merchant:'retail',method:'pos'},{disabled:c.wallet.filter(x=>!keep.includes(x.id)).map(x=>x.id)});assert.equal(r.results.length,2);assert.equal(r.results[0].card.id,'coral-v');assert.equal(r.results[0].reward,15);assert.equal(r.results[1].reward,3);assert.ok(r.results.every(x=>x.notes.join(' ').includes('ASSUMED')));});
test('every implemented rule produces a calculation on its supported route',()=>{for(const rule of c.rules){const card=c.wallet.find(x=>x.id===rule.card);for(const merchant of rule.merchants)for(const method of rule.methods){const r=c.compare({amount:1000,country:card.country,merchant,method,eligibility:{'chase-eligible':true,'idfc-salary':true,'hpcl-coral':rule.requires==='hpcl-coral','hpcl-super':rule.requires==='hpcl-super','rupay-variant':true}},{disabled:c.wallet.filter(x=>x.id!==card.id).map(x=>x.id)});assert.ok(r.results.length+r.points.length>0,rule.id+' '+merchant+' '+method);assert.ok(Number.isFinite([...r.results,...r.points][0].total));}}});

test('SimplySAVE grocery rule uses published points and monthly overflow',()=>{const input={country:'IN',amount:3000,merchant:'grocery',method:'pos'};const filter={disabled:c.wallet.filter(x=>x.id!=='sbi-save').map(x=>x.id)};assert.equal(c.compare(input,filter).results[0].total,50);assert.equal(c.compare(input,{...filter,used:{'simplysave-bonus':1250}}).results[0].total,5);});
test('Millennia other-spend bucket is independent of partner cap',()=>{const r=c.compare({country:'IN',amount:3000,merchant:'restaurant',method:'pos'},{used:{'millennia-partner':1000}}).results.find(x=>x.card.id==='millennia');assert.equal(r.reward,30);});
