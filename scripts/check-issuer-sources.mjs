import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export async function checkSources(catalog,{fetchImpl=fetch,previous={}}={}){
 const urls=new Map(),missing=[];
 for(const card of catalog.wallet){
  const evidence=[...new Set([catalog.sources[card.id]||card.listingSource,...(card.coverage?.sources||[]),...(catalog.rules||[]).filter(r=>r.card===card.id).flatMap(r=>r.review?.sources||[])].filter(Boolean))];
  if(!evidence.length){missing.push({id:card.id,name:card.name});continue;}
  for(const url of evidence){if(!urls.has(url))urls.set(url,[]);if(!urls.get(url).includes(card.id))urls.get(url).push(card.id);}
 }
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
    records.push({url,cards,status:truncated?'partial_snapshot':!old?'first_snapshot':old.sha256===sha256?'unchanged':'page_changed',sha256,bytes,truncated,contentType:response.headers.get('content-type')});
   }catch(error){records.push({url,cards,status:'fetch_failed',reason:error.name==='TimeoutError'?'timeout':error.message});}
  }
 }
 await Promise.all(Array.from({length:Math.min(4,queue.length)},worker));
 return {checkedAt:new Date().toISOString(),notice:'Page fetches and hashes are review signals, not approval of reward rules. Dynamic page content can change without a reward-policy change.',records,missingSources:missing};
}
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const catalog=JSON.parse(await readFile(new URL('../public/catalog.json',import.meta.url),'utf8'));
 const dir=path.join(root,'var/issuer-checks');await mkdir(dir,{recursive:true});
 let previous={};try{const prior=JSON.parse(await readFile(path.join(dir,'latest.json'),'utf8'));previous=Object.fromEntries(prior.records.filter(r=>r.sha256).map(r=>[r.url,r]));}catch{}
 const report=await checkSources(catalog,{previous});
 await writeFile(path.join(dir,'latest.json'),JSON.stringify(report,null,2)+'\n');
 const summary={cards:catalog.wallet.length,sourceUrls:report.records.length,missingSources:report.missingSources.length,statuses:{}};
 for(const record of report.records)summary.statuses[record.status]=(summary.statuses[record.status]||0)+1;
 console.log(JSON.stringify(summary,null,2));
}
