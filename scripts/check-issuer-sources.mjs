import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export async function checkSources(catalog,{fetchImpl=fetch,previous={}}={}){
 const urls=new Map(),missing=[];
 for(const card of catalog.wallet){
  const evidence=[...new Set([catalog.sources[card.id]||card.listingSource,...(card.coverage?.sources||[]),...(card.issuerEvidence||[]),...(catalog.benefitSources?.[card.id]||[]),...(catalog.rules||[]).filter(r=>r.card===card.id).flatMap(r=>r.review?.sources||[])].filter(Boolean))];
  if(!evidence.length){missing.push({id:card.id,name:card.name});continue;}
  for(const url of evidence){if(!urls.has(url))urls.set(url,[]);if(!urls.get(url).includes(card.id))urls.get(url).push(card.id);}
 }
 for(const brand of catalog.merchantBrands||[])for(const url of brand.sources||[])if(!urls.has(url))urls.set(url,[]);
 const records=[];
 const queue=[...urls];
 async function worker(){
  while(queue.length){
   const [url,cards]=queue.shift();
   try{
    if(!url.startsWith('https://'))throw Error('HTTPS source required');
    const response=await fetchImpl(url,{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'CardCompass-SourceReview/0.7','Accept':'text/html,application/pdf'}});
    if(!response.ok){records.push({url,cards,status:'fetch_failed',httpStatus:response.status});continue;}
    const reader=response.body.getReader();let bytes=0;const chunks=[];let truncated=false;
    for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>2000000){truncated=true;await reader.cancel();break;}chunks.push(value);}
    const hash=createHash('sha256');for(const chunk of chunks)hash.update(chunk);
    const sha256=hash.digest('hex'),old=previous[url];
    const isHtml=(response.headers.get('content-type')||'').includes('html');
    const raw=isHtml?new TextDecoder().decode(Buffer.concat(chunks)):'';
    const main=raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||raw;
    const normalized=main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    const normalizedSha256=isHtml&&!truncated?createHash('sha256').update(normalized).digest('hex'):null;
    const numericSignals=isHtml&&!truncated?[...new Set(normalized.match(/\d[\d,.]*(?:%|\s*(?:points|INR|days|months))?/gi)||[])].sort().slice(0,500):null;
    const semanticChange=old?.normalizedSha256&&normalizedSha256?old.normalizedSha256!==normalizedSha256:null;
    records.push({url,cards,status:truncated?'partial_snapshot':!old?'first_snapshot':old.sha256===sha256?'unchanged':'page_changed',sha256,normalizedSha256,numericSignals,semanticChange,reviewRequired:semanticChange===true||(!isHtml&&old?.sha256!==sha256),bytes,truncated,contentType:response.headers.get('content-type')});
   }catch(error){records.push({url,cards,status:'fetch_failed',reason:error.name==='TimeoutError'?'timeout':error.message});}
  }
 }
 await Promise.all(Array.from({length:Math.min(4,queue.length)},worker));
 return {checkedAt:new Date().toISOString(),notice:'Page fetches and hashes are review signals, not approval of reward rules. Dynamic page content can change without a reward-policy change.',records:records.map(r=>({...r,brands:(catalog.merchantBrands||[]).filter(b=>b.sources?.includes(r.url)).map(b=>b.id)})),missingSources:missing};
}
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const catalog=JSON.parse(await readFile(new URL('../public/catalog.json',import.meta.url),'utf8'));
 const dir=path.join(root,'var/issuer-checks');await mkdir(dir,{recursive:true});
 let previous={};try{const prior=JSON.parse(await readFile(path.join(dir,'latest.json'),'utf8'));previous=Object.fromEntries(prior.records.filter(r=>r.sha256).map(r=>[r.url,r]));}catch{}
 const intelligence=JSON.parse(await readFile(new URL('../public/intelligence.json',import.meta.url),'utf8'));
 catalog.benefitSources=Object.fromEntries(catalog.wallet.map(card=>[card.id,[...new Set(intelligence.benefits.filter(b=>b.card===card.id).flatMap(b=>b.sources))]]));
 const report=await checkSources(catalog,{previous});
 await writeFile(path.join(dir,'history-'+report.checkedAt.replace(/[:.]/g,'-')+'.json'),JSON.stringify(report,null,2)+'\n');
 const candidates=report.records.filter(r=>r.reviewRequired).map(r=>({url:r.url,cards:r.cards,brands:r.brands,sha256:r.sha256,numericSignals:r.numericSignals,status:'manual-verification-required',proposedRuleChanges:[]}));
 await writeFile(path.join(dir,'candidate-updates.json'),JSON.stringify({checkedAt:report.checkedAt,candidates,notice:'Source changes only; no financial rule changes are approved or inferred.'},null,2)+'\n');
 await writeFile(path.join(dir,'latest.json'),JSON.stringify(report,null,2)+'\n');
 const summary={cards:catalog.wallet.length,sourceUrls:report.records.length,missingSources:report.missingSources.length,statuses:{}};
 for(const record of report.records)summary.statuses[record.status]=(summary.statuses[record.status]||0)+1;
 console.log(JSON.stringify(summary,null,2));
}
