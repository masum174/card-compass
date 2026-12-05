// Deterministic import: workbook assertions never become issuer-verified rewards.
import {readFile,writeFile} from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const source=await read('data/imports/india-master-directory.json');
const catalog=await read('public/catalog.json');
// Reviewed aliases apply to the physical row and exact named network only.
const aliases=[
 ['HDFC Bank','Millennia Credit Card','Visa','millennia'],['HDFC Bank','Swiggy HDFC Bank Credit Card','Mastercard','swiggy'],['HDFC Bank','Tata Neu Plus HDFC Bank Credit Card','RuPay','neu'],
 ['ICICI Bank','Coral Credit Card','Visa','coral-v'],['ICICI Bank','Coral Credit Card','RuPay','coral-r'],['ICICI Bank','Rubyx Credit Card','American Express','rubyx-a'],['ICICI Bank','Rubyx Credit Card','Mastercard','rubyx-m'],['ICICI Bank','Amazon Pay ICICI Bank Credit Card','Visa','amazon'],
 ['SBI Card','SimplySAVE SBI Card','Visa','sbi-save'],['SBI Card','BPCL SBI Card','Visa','bpcl'],['SBI Card','SimplyCLICK SBI Card','Visa','in-sbi-simplyclick'],['SBI Card','CASHBACK SBI Card','Visa','in-sbi-cashback'],
 ['Axis Bank','Neo Credit Card','Visa','neo'],['Axis Bank','My Zone Credit Card','Visa','myzone'],['Axis Bank','Flipkart Axis Bank Credit Card','Visa','flipkart'],['IndusInd Bank','Legend Credit Card','Visa','legend'],['IDFC FIRST Bank','Millennia Credit Card','Visa','idfc'],['BOBCARD','Premier Credit Card','RuPay','bob'],['AU Small Finance Bank','ixigo AU Credit Card','Visa','ixigo'],
 ['American Express','Membership Rewards Credit Card (MRCC)','American Express','in-amex-membership-rewards'],['American Express','Platinum Travel Credit Card','American Express','in-amex-platinum-travel']
];
const records=source.records.map(r=>{const a=aliases.find(a=>a[0]===r.issuer&&a[1]===r.product&&a[2]===r.networkClaim&&r.editionClaim==='Standard / Physical');return {...r,cardId:a?.[3]||'in-directory-'+r.sourceId.toLowerCase(),linkBasis:a?'existing exact named product/network; workbook edition/status still unverified':'unverified workbook listing'};});
for(const r of records){if(catalog.wallet.some(c=>c.id===r.cardId))continue;catalog.wallet.push({id:r.cardId,name:r.issuer+' · '+r.name,country:'IN',currency:'INR',type:r.kind==='other'?'prepaid':r.kind,issuer:r.issuer,identityStatus:'unverified-import',provenance:{sourceId:r.sourceId,sheet:r.sheet,row:r.row,sha256:source.sha256},product:r.product,networkClaim:r.networkClaim,editionClaim:r.editionClaim,segmentClaim:r.segmentClaim,statusClaim:r.statusClaim});}
catalog.version='2026-12-05.2';
await writeFile(new URL('../public/catalog.json',import.meta.url),JSON.stringify(catalog,null,2)+'\n');
const directory={schemaVersion:1,sourceFile:source.sourceFile,sha256:source.sha256,importedAt:source.importedAt,warning:source.warning,records};
await writeFile(new URL('../public/india-directory.json',import.meta.url),JSON.stringify(directory,null,2)+'\n');
await writeFile(new URL('../public/india-directory.js',import.meta.url),'window.CompassIndiaDirectory='+JSON.stringify(directory)+';\n');
console.log(records.length+' source rows mapped; '+catalog.wallet.length+' total catalog records. Import assertions are unverified.');
