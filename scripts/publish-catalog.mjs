// Publish a normalized, source-checked catalog. Never guesses provider rate semantics.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{validateCatalog}=require('../public/catalog-validation.js');
const input=process.argv[2];
if(!input){console.error('Usage: node scripts/publish-catalog.mjs path/to/reviewed-catalog.json');process.exit(1);}
try{
 const catalog=validateCatalog(JSON.parse(await readFile(input,'utf8')));
 const destination=new URL('../public/catalog.json',import.meta.url);
 const temporary=new URL('../public/catalog.json.tmp',import.meta.url);
 await writeFile(temporary,JSON.stringify(catalog,null,2)+'\n');await rename(temporary,destination);
 await writeFile(new URL('../public/catalog-v3.js',import.meta.url),'(function(root){const catalog='+JSON.stringify(catalog)+';if(typeof module!=="undefined")module.exports=catalog;else root.CompassCatalog=catalog;})(typeof window!=="undefined"?window:globalThis);\n');
 console.log('Published '+catalog.wallet.length+' card records, '+catalog.rules.length+' checked rules. Deploy public/ to distribute.');
}catch(error){console.error(error.message);process.exit(1);}
