const {test}=require('node:test'),assert=require('node:assert/strict');
const {validateCatalog}=require('../public/catalog-validation.js'),catalog=require('../public/catalog.json');
const copy=()=>JSON.parse(JSON.stringify(catalog));
test('published catalog keeps reviewed products and imported listings',()=>assert.equal(validateCatalog(copy()).wallet.length,1374));
test('duplicate cards are rejected',()=>{const c=copy();c.wallet.push(c.wallet[0]);assert.throws(()=>validateCatalog(c));});
test('missing reward review is rejected',()=>{const c=copy();delete c.rules[0].review;assert.throws(()=>validateCatalog(c));});
test('unsafe source links are rejected',()=>{const c=copy();c.sources.bpcl='javascript:alert(1)';assert.throws(()=>validateCatalog(c));});
test('unsupported market fails instead of pretending coverage',()=>{const c=copy();c.country='ZZ';assert.throws(()=>validateCatalog(c));});
test('invalid monetary rates are rejected',()=>{const c=copy();c.rules[0].rate=10;assert.throws(()=>validateCatalog(c));});
test('card references must resolve',()=>{const c=copy();c.rules[0].card='missing';assert.throws(()=>validateCatalog(c));});

test('market currency mismatch is rejected',()=>{const c=copy();c.wallet[0].currency='USD';assert.throws(()=>validateCatalog(c));});
test('unknown market merchant is rejected',()=>{const c=copy();c.rules[0].merchants=['not-listed'];assert.throws(()=>validateCatalog(c));});
test('inconsistent shared cap is rejected',()=>{const c=copy();const r=c.rules.find(x=>x.id==='in-hdfc-debit-retail');r.cap=751;assert.throws(()=>validateCatalog(c));});

test('old clients cannot opt into a catalog whose reward units they would misprice',()=>{
 const data=copy();data.schemaVersion=2;assert.throws(()=>validateCatalog(data),/unsupported schema/);
});

test('v3 bundle matches the published JSON and legacy fallback remains v2-safe',()=>{
 const current=require('../public/catalog-v3.js'),legacy=require('../public/catalog.js');assert.deepEqual(current,catalog);assert.equal(legacy.schemaVersion,2);assert.ok(legacy.rules.every(r=>!r.pointsOnly&&!r.waiverModel&&!r.monthlyTier));
});

test('ambiguous equal-priority overlaps are rejected',()=>{const data=copy(),a=data.rules.find(r=>r.id==='millennia-partner'),b=data.rules.find(r=>r.id==='millennia-base');b.priority=a.priority;assert.throws(()=>validateCatalog(data),/ambiguous rule overlap/);});
