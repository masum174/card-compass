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