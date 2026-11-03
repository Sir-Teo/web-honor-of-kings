import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const receipt=page=>page.evaluate(()=>JSON.parse(document.querySelector('#report').dataset.receipt));
async function tap(page,selector){
  const point=await page.evaluate(selector=>{
    const button=document.querySelector(selector);button.scrollIntoView({block:'center'});
    const r=button.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height,disabled:button.disabled??false};
  },selector);
  assert.equal(point.disabled,false,selector);assert.ok(point.width>=44&&point.height>=44,selector);
  await page.touch('touchStart',[{id:1,x:point.x,y:point.y}]);await page.touch('touchEnd');
}
async function seek(page,frame){
  await page.evaluate(frame=>{document.querySelector('#target-frame').value=String(frame);},frame);
  await tap(page,'#run-to-frame button[type="submit"]');
  await page.waitFor(`frame ${frame}`,frame=>{
    const report=document.querySelector('#report');return report&&JSON.parse(report.dataset.receipt).frames===frame&&document.querySelector('#cancel-run').hidden;
  },frame);
}

/** Real mobile-width lab controls and current Game, with actual CDP touch.
 * The canvas is a diagnostic view; this is not native graphics/phone parity. */
export async function checkSparkforgedChain(browser,base,heroes,results,screenshotDirectory){
  for(const hero of heroes)for(const owner of['player','opponent'])for(const nearby of[false,true]){
    const url=new URL('tools/interaction/simulation-lab.html',base.endsWith('/')?base:base+'/');
    url.search=new URLSearchParams({scenario:'hero-duel',hero}).toString();
    const page=await browser.page({url:url.href});
    try{
      await page.waitFor('duel lab ready',()=>!!document.querySelector('#report')?.dataset.receipt);
      if(nearby)await tap(page,'#duel-add-minions');
      await tap(page,'#duel-fund-equipment');
      await tap(page,'#duel-catalog summary');
      await page.evaluate(owner=>{
        for(const [id,value]of[['duel-equipment-owner',owner],['duel-equipment-item','1135']]){
          const select=document.getElementById(id);select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
        }
      },owner);
      await tap(page,'#duel-buy-equipment');
      let data=await receipt(page);assert.deepEqual(data.duel.catalogEquipment[owner].inventory,['1135']);
      await seek(page,1);
      for(let i=0;i<3;i++){
        await tap(page,owner==='player'?'#duel-attack':'#duel-enemy-attack');
        await seek(page,36+i*35);
      }
      data=await receipt(page);const equipment=data.duel.catalogEquipment[owner],chain=equipment.sparkforged.chain;
      assert.ok(chain.markTriggers>=1);assert.equal(chain.damage.delivered,nearby?3:1);assert.ok(chain.damage.hpDamage>0);
      if(nearby){
        assert.equal(data.duel.nearbyMinions.length,4);
        for(const minion of data.duel.nearbyMinions)assert.equal(minion.health<minion.maximumHealth,minion.team!==(owner==='player'?'blue':'red'));
        assert.equal(await page.evaluate(()=>document.querySelector('#duel-add-minions').disabled),true);
      }
      const status=await page.evaluate(()=>document.querySelector('#duel-catalog-status').textContent);
      assert.match(status,/chain \d+ hits/);assert.match(status,/marks \d\/3/);
      await tap(page,'#replay');
      await page.waitFor('replay matched',()=>document.querySelector('#summary').textContent.includes('Replay matched'));
      assert.deepEqual((await receipt(page)).duel.catalogEquipment[owner],equipment);
      await seek(page,0);assert.equal((await receipt(page)).duel.catalogEquipment[owner].sparkforged.chain.damage.delivered,0);
      await seek(page,106);assert.deepEqual((await receipt(page)).duel.catalogEquipment[owner],equipment);
      const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
      assert.equal(layout.width,390);assert.equal(layout.scroll,390);
      assert.deepEqual(page.errors,[]);
      assert.deepEqual(page.requests.filter(url=>/\.(?:png|jpe?g|webp|mesh|bin)(?:\?|$)/i.test(url)),[]);
      let screenshot,mapScreenshot;
      if(owner==='player'){
        await page.evaluate(selector=>document.querySelector(selector).scrollIntoView({block:'start'}),nearby?'#duel-minions-status':'#duel-catalog');
        const capture=await page.call('Page.captureScreenshot',{format:'png'});
        screenshot=resolve(screenshotDirectory,`sparkforged-chain-${hero}${nearby?'-nearby':''}.png`);await writeFile(screenshot,Buffer.from(capture.data,'base64'));
        if(nearby){
          await page.evaluate(()=>document.querySelector('#map').scrollIntoView({block:'center'}));
          const mapCapture=await page.call('Page.captureScreenshot',{format:'png'});
          mapScreenshot=resolve(screenshotDirectory,`sparkforged-chain-${hero}-nearby-map.png`);await writeFile(mapScreenshot,Buffer.from(mapCapture.data,'base64'));
        }
      }
      results.push({hero,owner,nearby,case:'sparkforged-whole-item-touch-replay-rewind',frames:106,nearbyMinions:data.duel.nearbyMinions,
        flat:equipment.sparkforged.delivered,chain:chain.damage,marks:chain.mark,layout,status,screenshot,mapScreenshot});
    }finally{await page.close();}
  }
}
