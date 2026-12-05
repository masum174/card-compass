const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{}),headless:true});
 try{
  const context=await browser.newContext({viewport:{width:Number(process.env.VIEWPORT_WIDTH||390),height:844}}),p=await context.newPage(),errors=[];
  await context.addInitScript(({ids})=>{if(!localStorage.getItem('card-compass-v2:guest'))localStorage.setItem('card-compass-v2:guest',JSON.stringify({country:'IN',disabled:ids,knownCards:ids,used:{}}));},{ids:require('../public/catalog.json').wallet.filter(c=>!c.provenance).map(c=>c.id)});
  p.on('pageerror',e=>errors.push(e.message));
  const ready=()=>p.waitForFunction(()=>window.CompassWorkspaceReady&&window.CompassBenefitsReady&&window.CompassDirectoryReady);
  const nav=id=>p.locator('nav [data-tab='+id+']').click();
  const benefits=async()=>{await nav('more');await p.locator('#more [data-tab=benefits]').click();};
  const directory=async()=>{await nav('more');await p.locator('#more [data-tab=india-directory]').click();};
  await p.goto(process.env.TEST_URL||'http://localhost:4180');await ready();assert.equal(await p.locator('#owned-total').textContent(),'0');assert.equal(await p.evaluate(()=>{const s=CardCompassApp.getState();return Compass.wallet.filter(c=>c.provenance).every(c=>s.disabled.includes(c.id));}),true,'New imports must not be auto-selected in a migrated wallet');
  await nav('explore');await p.fill('#merchant-search','Westside');await p.locator('.merchant-tile').click();assert.equal(await p.locator('#merchant').inputValue(),'retail');assert.equal(await p.locator('#compare').isHidden(),false);
  await p.evaluate(()=>{const s=CardCompassApp.getState();CardCompassApp.updateSettings({disabled:s.disabled.filter(id=>id!=='legend'),portfolio:{legend:{nickname:'Travel',limit:10000,outstanding:1000,dueDate:'2026-12-20',active:true}},ledger:[{id:'example',card:'legend',kind:'spend',amount:100,date:'2026-12-05'}]});});
  await nav('home');assert.match(await p.locator('#portfolio-summary').textContent(),/10.0%/);
  await p.evaluate(()=>{const guest=CardCompassApp.getState();CardCompassApp.setProfile('isolation-a',{...guest,ledger:[{id:'private',card:'legend',kind:'spend',amount:1,date:'2026-12-05'}]});CardCompassApp.setProfile('isolation-b');if(CardCompassApp.getState().ledger.length)throw Error('Local profiles leaked');CardCompassApp.setProfile('guest',guest);});
  await benefits();await p.selectOption('#benefit-mode','all');await p.selectOption('#benefit-type','Domestic airport lounges');assert.match(await p.locator('#benefit-results').textContent(),/Platinum Travel/);
  await nav('explore');await p.fill('#merchant-search','MakeMyTrip');await p.locator('.merchant-tile').click();assert.equal(await p.locator('#merchant').inputValue(),'');
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await ready();assert.equal(await p.locator('#owned-total').textContent(),'1');
  await context.setOffline(true);await p.reload();await ready();assert.match(await p.locator('#connection-status').textContent(),/Offline/);
  await nav('compare');await p.selectOption('#merchant','retail');await p.locator('#form .primary').click();assert.match(await p.locator('#results').textContent(),/IndusInd Legend/);
  await directory();assert.match(await p.locator('#india-summary').textContent(),/1320 workbook entries/);
  await p.fill('#india-query','CC-1108');assert.equal(await p.locator('.directory-card').count(),1);await p.locator('.directory-card').getByRole('button',{name:'Add to my wallet',exact:true}).click();
  await p.locator('.directory-card').getByRole('button',{name:'View card profile',exact:true}).click();assert.match(await p.locator('#card-profile-details').textContent(),/No issuer evidence/);assert.equal(await p.locator('#card-profile-details a').count(),0);
  await nav('wallet');await p.fill('#wallet-search','CC-1108');assert.equal(await p.locator('.wallet-card').count(),1);assert.equal(await p.locator('#wallet-in-directory-cc-1108').isChecked(),true);
  await p.reload();await ready();assert.equal(await p.locator('#owned-total').textContent(),'2');
  await p.evaluate(()=>CardCompassApp.updateSettings({disabled:CardCompassApp.getState().disabled.filter(id=>id!=='in-directory-cc-0153')}));
  await benefits();await p.selectOption('#benefit-mode','mine');await p.selectOption('#benefit-type','Golf games');await p.locator('#benefit-results').getByRole('button',{name:'Record a use',exact:true}).click();assert.match(await p.locator('#benefit-results').textContent(),/1 \/ 4 uses/);
  await p.selectOption('#benefit-type','Golf coaching');assert.match(await p.locator('#benefit-results').textContent(),/1 \/ 4 uses/);
  await p.reload();await ready();await benefits();await p.selectOption('#benefit-mode','mine');await p.selectOption('#benefit-type','Golf coaching');assert.match(await p.locator('#benefit-results').textContent(),/1 \/ 4 uses/);
  await directory();await p.fill('#india-query','CC-1108');await p.locator('#india-mine').check();assert.equal(await p.locator('.directory-card').count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Horizontal overflow');assert.deepEqual(errors,[]);
  console.log('PASS width '+(process.env.VIEWPORT_WIDTH||390)+': routing, offline calculation/directory, wallet and shared benefit persistence, local profile isolation');
  require('fs').mkdirSync(process.env.ARTIFACT_DIR||'artifacts',{recursive:true});await p.screenshot({path:require('path').join(process.env.ARTIFACT_DIR||'artifacts','browser-'+(process.env.VIEWPORT_WIDTH||390)+'.png'),fullPage:true});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
