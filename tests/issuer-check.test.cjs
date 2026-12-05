const {test}=require('node:test'),assert=require('node:assert/strict');
test('issuer checker deduplicates shared source URLs and reports missing ones',async()=>{
 const {checkSources}=await import('../scripts/check-issuer-sources.mjs');
 const catalog={wallet:[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}],sources:{a:'https://bank.example/terms',b:'https://bank.example/terms'}};
 let calls=0;const report=await checkSources(catalog,{fetchImpl:async()=>{calls++;return new Response('test policy',{headers:{'content-type':'text/html'}});}});
 assert.equal(calls,1);assert.equal(report.records[0].status,'first_snapshot');assert.equal(report.missingSources[0].id,'c');
});
test('issuer checker reports failed pages without changing reward data',async()=>{
 const {checkSources}=await import('../scripts/check-issuer-sources.mjs');
 const catalog={wallet:[{id:'a',name:'A'}],sources:{a:'https://bank.example/terms'},rules:[{rate:.01}]};
 const report=await checkSources(catalog,{fetchImpl:async()=>new Response('',{status:403})});
 assert.equal(report.records[0].status,'fetch_failed');assert.equal(catalog.rules[0].rate,.01);
});
test('issuer checker detects page hash changes',async()=>{
 const {checkSources}=await import('../scripts/check-issuer-sources.mjs');
 const catalog={wallet:[{id:'a',name:'A'}],sources:{a:'https://bank.example/terms'}};
 const report=await checkSources(catalog,{fetchImpl:async()=>new Response('new content'),previous:{'https://bank.example/terms':{sha256:'old'}}});
 assert.equal(report.records[0].status,'page_changed');
});
test('issuer review includes product PDFs and additional evidence without duplicate requests',async()=>{
 const {checkSources}=await import('../scripts/check-issuer-sources.mjs');
 const catalog={wallet:[{id:'a',name:'A',coverage:{sources:['https://bank.example/card','https://bank.example/terms.pdf']}}],sources:{a:'https://bank.example/card'},rules:[{card:'a',review:{sources:['https://bank.example/terms.pdf','https://bank.example/revision.pdf']}}]};
 const urls=[];const report=await checkSources(catalog,{fetchImpl:async url=>{urls.push(url);return new Response('policy');}});
 assert.equal(urls.length,3);assert.equal(report.records.length,3);assert.ok(report.records.every(r=>r.cards.length===1));
});

test('normalized issuer content distinguishes whitespace-only edits',async()=>{const {checkSources}=await import('../scripts/check-issuer-sources.mjs'),catalog={wallet:[{id:'x',name:'X'}],sources:{x:'https://bank.example/terms'}};const a=await checkSources(catalog,{fetchImpl:async()=>new Response('<main>Reward 10 points</main>',{headers:{'content-type':'text/html'}})});const b=await checkSources(catalog,{previous:{'https://bank.example/terms':a.records[0]},fetchImpl:async()=>new Response('<main> Reward   10 points </main>',{headers:{'content-type':'text/html'}})});assert.equal(b.records[0].semanticChange,false);assert.equal(b.records[0].reviewRequired,false);});

test('merchant-only evidence is monitored without creating card reward rules',async()=>{const {checkSources}=await import('../scripts/check-issuer-sources.mjs');const c={wallet:[{id:'a',name:'A'}],sources:{},rules:[],merchantBrands:[{id:'merchant-1',sources:['https://store.example/terms']}]};const report=await checkSources(c,{fetchImpl:async()=>new Response('Store terms')});assert.deepEqual(report.records[0].brands,['merchant-1']);assert.equal(c.rules.length,0);assert.equal(report.missingSources.length,1);});
