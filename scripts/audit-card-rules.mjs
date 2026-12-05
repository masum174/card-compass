// Coverage and fetch-health audit only. Never turns a fetched page into verified rates.
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),engine=require('../public/engine.js'),catalog=require('../public/catalog.json');
require('../public/catalog-validation.js').validateCatalog(catalog);
let health={records:[]};try{health=JSON.parse(await readFile(new URL('../var/issuer-checks/latest.json',import.meta.url),'utf8'));}catch{}
const records=new Map(catalog.wallet.map(c=>[c.id,{id:c.id,name:c.name,country:c.country,type:c.type,ruleCount:catalog.rules.filter(r=>r.card===c.id).length,merchantSpecificRules:catalog.rules.filter(r=>r.card===c.id&&r.brands).length,ruleReviewDates:[...new Set(catalog.rules.filter(r=>r.card===c.id).map(r=>r.review.checkedAt))],identityStatus:c.identityStatus||'existing-catalog-record',outcomes:{},sourceChecks:health.records.filter(r=>r.cards.includes(c.id)).map(r=>({url:r.url,status:r.status,semanticChange:r.semanticChange??null,checkedAt:health.checkedAt}))}]));
const referenceDate=process.env.AUDIT_DATE||new Date().toISOString().slice(0,10);
let combinations=0;
for(const market of engine.markets)for(const merchant of market.merchants)for(const method of ['pos','online','upi','neuupi']){const r=engine.compare({country:market.country,amount:1000,merchant:merchant.id,method,date:referenceDate});if(r.error)throw Error(r.error);for(const outcome of r.outcomes){const record=records.get(outcome.card.id);record.outcomes[outcome.status]=(record.outcomes[outcome.status]||0)+1;combinations++;}}
const report={generatedAt:new Date().toISOString(),catalogVersion:catalog.version,referenceDate,notice:'A validation/source-fetch audit of all listed cards. Source changes/fetch success are not approval of new reward rates. Comparison samples are diagnostics, not personalized recommendations.',summary:{entries:records.size,ruleProducts:[...records.values()].filter(r=>r.ruleCount).length,withoutRules:[...records.values()].filter(r=>!r.ruleCount).length,rules:catalog.rules.length,combinations,sourceUrls:health.records.length,fetchFailed:health.records.filter(r=>r.status==='fetch_failed').length,missingIssuerEvidence:health.missingSources?.length??null},cards:[...records.values()]};
await writeFile(new URL('../public/rule-audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.summary,null,2));
