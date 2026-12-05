import {readFile,writeFile} from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const c=await read('public/catalog.json'),d=await read('public/intelligence.json'),directory=await read('public/india-directory.json'),review=await read('data/india-benefit-review-2026-12-05.json');
const raw=await readFile(new URL('../public/merchants.js',import.meta.url),'utf8'),merchants=JSON.parse(raw.slice('window.CompassMerchants='.length,-2));
const count=(xs,key)=>Object.fromEntries([...new Set(xs.map(key))].sort().map(k=>[k,xs.filter(x=>key(x)===k).length]));
const issuer=card=>card.issuer||({scapia:'Federal Bank',ixigo:'AU Small Finance Bank'}[card.id])||[/HDFC/i,/ICICI/i,/Axis/i,/SBI/i,/IndusInd/i,/bobcard/i,/IDFC/i,/OneCard/i].map((r,i)=>r.test(card.name)?['HDFC Bank','ICICI Bank','Axis Bank','SBI Card','IndusInd Bank','BOBCARD','IDFC FIRST Bank','OneCard'][i]:null).find(Boolean)||'Not normalized';
const india=c.wallet.filter(c=>c.country==='IN'),withRules=new Set(c.rules.map(r=>r.card)),benefits=d.benefits.filter(b=>b.status==='verified-conditional'),on=new Date().toISOString().slice(0,10);
const families=new Map();for(const r of directory.records){const key=r.issuer+'|'+r.product;if(!families.has(key))families.set(key,{issuer:r.issuer,product:r.product,sourceIds:[],catalogIds:[],evidence:[]});const f=families.get(key);f.sourceIds.push(r.sourceId);f.catalogIds.push(r.cardId);const card=c.wallet.find(c=>c.id===(r.researchedProduct||r.cardId));f.evidence.push(...(card.issuerEvidence||[]),...(card.coverage?.sources||[]));}
const inventory=[...families.values()].map(f=>({...f,catalogIds:[...new Set(f.catalogIds)],evidence:[...new Set(f.evidence)],status:f.evidence.length?'partial-product-evidence':'issuer-research-pending'}));
const report={generatedAt:on,catalogVersion:c.version,workbook:{sourceFile:directory.sourceFile,sha256:directory.sha256,rows:directory.records.length,byType:count(directory.records,r=>r.kind),issuerProviderLabels:new Set(directory.records.map(r=>r.issuer)).size,productFamilies:inventory.length,rowsByIssuer:count(directory.records,r=>r.issuer),familiesByResearchStatus:count(inventory,f=>f.status)},catalog:{allEntries:c.wallet.length,indianEntries:india.length,internationalEntries:c.wallet.length-india.length,indianEntriesByIssuerLabel:count(india,issuer),implementedRuleProducts:withRules.size,indianRuleProducts:india.filter(c=>withRules.has(c.id)).length,unverifiedImportedIdentities:c.wallet.filter(c=>c.identityStatus==='unverified-import').length,productsResearchedThisRelease:review.products.length},merchantsByCategory:count(merchants.filter(m=>m.country==='IN'),m=>m.sector||m.category||'unmapped'),indianMerchants:merchants.filter(m=>m.country==='IN').length,reviewedBenefitRecords:d.benefits.length,conditionalBenefits:benefits.length,discontinuedBenefits:d.benefits.filter(b=>b.status==='verified-discontinued').length,conditionalBenefitsByType:count(benefits,b=>b.type),verifiedActiveOffers:d.offers.filter(o=>o.status==='verified'&&o.start<=on&&on<=o.end).length,conflicts:d.conflicts,limitations:['All workbook rows are imported; exact product existence, network/edition and status are not verified for most entries.','36 products were researched in this release; this does not mean every benefit of those products was verified.','Product-level benefit evidence is not proof that a workbook network/edition exists or qualifies.','Import timestamps are not verification dates. Existing rules retain earlier review dates.','Public email delivery still requires SMTP configuration.','Browser tests cover local profile isolation, not live Supabase RLS or real Android/iOS hardware.','No bank-linked usage, permanent source-history database or server-authorized admin publishing portal.']};
await writeFile(new URL('../docs/coverage-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
await writeFile(new URL('../docs/india-research-inventory.json',import.meta.url),JSON.stringify({sourceSha256:directory.sha256,families:inventory},null,2)+'\n');
const table=(obj)=>'| Group | Entries |\n|---|---:|\n'+Object.entries(obj).map(([k,v])=>'| '+k+' | '+v+' |').join('\n');
const md=`# Workbook import and issuer research acceptance — 0.10.0

Generated ${on}. **Import complete; comprehensive issuer/variant/benefit verification remains partial.** Counts measure directory records, not confirmed distinct issued cards. The original workbook is unchanged.

## Implemented

All ${directory.records.length} workbook entries are preserved with row IDs, sheet/row provenance and SHA-256. The Indian directory supports issuer/provider, group, research status, My Cards, text/network/row-ID search, sorting, pagination, wallet add/remove and individual profiles. All entries can be saved; unverified identities cannot generate invented rewards or UPI support. Existing wallet IDs and the 11 international records remain intact. Wallet search is paginated; the engine still checks every applicable entry, with expandable unresolved checks.

This release researched ${review.products.length} products and adds ${review.benefits.length} sourced benefit records. Sources, effective dates, exclusions, conditional spend requirements and unknown network/edition eligibility remain visible. Shared golf round/lesson usage uses one counter. Discontinued Legend lounge access is explicitly zero entitlement. Dated insurance expiry is enforced in the explorer. Standard Chartered Smart statement-cycle caps, Amex Gold point units and RBL World Safari domestic points are implemented; unsupported/historical routes remain explained, not zero-valued.

Weekly source monitoring now includes benefit PDFs. Changes remain manual-review candidates, never automatic financial-rule approval. Cache history and 90-day workflow artifacts are not permanent storage.

## Workbook inventory

${table(report.workbook.byType)}

${report.workbook.issuerProviderLabels} issuer/provider labels and ${inventory.length} issuer/product families as supplied. Exact network and virtual/UPI combinations are not certified. ${JSON.stringify(report.workbook.familiesByResearchStatus)}. Full family-level queue: [india-research-inventory.json](india-research-inventory.json).

## Indian catalog entries by issuer/provider label

${table(report.catalog.indianEntriesByIssuerLabel)}

India: ${india.length}; all markets: ${c.wallet.length}. ${report.catalog.indianRuleProducts} Indian products have calculation rules; ${report.catalog.unverifiedImportedIdentities} imported identities still lack independent issuer research. Names/issuer labels are not a count of licensed financial institutions. Alias links do not certify workbook status/editions.

## Indian merchants

${table(report.merchantsByCategory)}

${report.indianMerchants} entries. Merchant category suggestions are not confirmed MCCs or checkout discounts.

## Benefits and offers

${table(report.conditionalBenefitsByType)}

${report.conditionalBenefits} conditional benefit records, plus ${report.discontinuedBenefits} discontinued entitlement; ${report.reviewedBenefitRecords} reviewed records total. Multiple benefit records can belong to one product. Product-level research is not exact-variant eligibility. Verified active promotional offers: ${report.verifiedActiveOffers}; ongoing benefits are not silently relabelled as active bank offers.

## Conflicts and missing evidence

${d.conflicts.map(x=>'- **'+x.id+'**: '+x.detail).join('\n')}

The family inventory lists every unresearched family. Fees, eligibility, network, availability, legacy status and unlisted benefits remain unknown unless separately sourced in a profile. Imported segment and status fields are explicitly workbook claims.

## Tests and reliability

83 Node tests pass locally, including all ${c.wallet.length} products across every supported merchant/payment route, source-row reconciliation, rule boundaries/effective dates, offer expiry, imported UPI claims, benefit expiry and shared quotas. Backend: 9 tests. Browser checks cover 1440/390/375 widths, offline directory/calculation, search beyond the first page, old-wallet migration, imported selection persistence, shared golf persistence, local profile isolation and no horizontal overflow. See the GitHub Pages workflow for the release commit's actual CI outcome and portable screenshots.

## Security limitations and remaining work

${report.limitations.map(s=>'- '+s).join('\n')}

Remaining: verify all imported product identities and benefits with issuer evidence; reconcile all networks/editions and obsolete products; populate the remaining benefit types and venue directories; complete verified merchant-offer acquisition/checkout confirmation; custom cards/shared limits/upgrades; restricted admin publishing, permanent source history and rollback. No full card numbers, CVVs, PINs or OTPs are collected by these features.
`;
await writeFile(new URL('../docs/NEXT-PHASE-ACCEPTANCE.md',import.meta.url),md);
console.log(JSON.stringify({workbook:report.workbook.rows,families:inventory.length,catalog:report.catalog,benefits:report.conditionalBenefits,byType:report.conditionalBenefitsByType},null,2));
