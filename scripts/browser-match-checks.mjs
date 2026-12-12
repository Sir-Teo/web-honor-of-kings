import assert from 'node:assert/strict';

const click=(page,action)=>page.evaluate(action=>document.querySelector(`[data-game-action="${action}"]`).click(),action);
const key=(page,key,down=true,repeat=false)=>page.call('Input.dispatchKeyEvent',{
  type:down?'rawKeyDown':'keyUp',key,code:key==='d'?'KeyD':'ArrowRight',windowsVirtualKeyCode:key==='d'?68:39,autoRepeat:repeat,
});
const advance=page=>page.evaluate(()=>{
  for(let i=0;i<8;i++){
    window.matchTestTime+=17;const frame=window.matchTestFrame;window.matchTestFrame=null;
    if(!frame)throw new Error('Missing match animation frame');frame(window.matchTestTime);
  }
});
const state=page=>page.evaluate(()=>({move:{...window.matchTestGame.input.move},pos:{...window.matchTestGame.player.pos},paused:window.matchTestGame.isPaused}));
async function resize(page,width,height){
  const previous=await page.evaluate(()=>window.matchTestResizes);
  await page.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  // Metrics change before Chrome delivers resize. A manually driven RAF must
  // wait for the real event so it cannot overtake the match's cancellation.
  await page.waitFor('match resize event',(previous,width,height)=>window.matchTestResizes>previous&&innerWidth===width&&innerHeight===height,previous,width,height);
}

async function openMatch(browser,base,hero){
  const page=await browser.page({url:base,width:844,height:390});
  try{
    await page.waitFor('hero selection',()=>!!document.querySelector('[data-action="start"]'));
    await page.evaluate(async(base,hero)=>{
      // Use the same Vite module identity as main, including a possible HMR
      // query. Only graphics loading/rendering and the render clock are stubbed.
      const main=await(await fetch(new URL('src/main.ts',base))).text();
      const runtime=main.match(/["']([^"']*\/src\/match-runtime\.ts[^"']*)["']/)?.[1];
      if(!runtime)throw new Error('Match checks require a Vite development server');
      const {Game}=await import(new URL(runtime,base).href);
      const {NativeBattlefield}=await import(new URL('src/native-battlefield.ts',base).href);
      NativeBattlefield.prototype.load=async()=>{};NativeBattlefield.prototype.loadJungleTemplates=async()=>{};
      NativeBattlefield.prototype.render=()=>{};NativeBattlefield.prototype.renderMinimap=()=>{};
      window.matchTestFrame=null;
      window.matchTestResizes=0;window.addEventListener('resize',()=>window.matchTestResizes++);
      window.requestAnimationFrame=frame=>{window.matchTestFrame=frame;return 1;};
      window.cancelAnimationFrame=()=>{window.matchTestFrame=null;};
      const logic=Game.prototype.updateNativeLogic;
      Game.prototype.updateNativeLogic=function(...args){window.matchTestGame=this;return logic.apply(this,args);};
      document.querySelector(`[data-hero="${hero}"]`).click();document.querySelector('[data-action="start"]').click();
    },base,hero);
    await page.waitFor('battlefield ready',()=>!!document.querySelector('#game-canvas')&&!document.querySelector('.battlefield-loading')&&!!window.matchTestFrame);
    await page.evaluate(()=>{window.matchTestTime=performance.now();const frame=window.matchTestFrame;window.matchTestFrame=null;frame(window.matchTestTime);});
    await advance(page);
    return page;
  }catch(error){await page.close();throw error;}
}

/** Actual main.ts DOM/keyboard/Game checks; no production rendering or phone
 * benchmark. Run after generator-backed tests, which can cause Vite reloads. */
export async function checkMatchControls(browser,url,heroes,results){
  const base=new URL(url.endsWith('/')?url:url+'/').href;
  for(const hero of heroes){
    for(const boundary of ['resize','blur','hidden','portrait','pause','help','shop','scores','lanes','blocked-lanes','blocked-pause','blocked-help','blocked-scores']){
      const page=await openMatch(browser,base,hero);
      try{
        const movementKey=boundary==='resize'?'ArrowRight':'d';
        if(!boundary.startsWith('blocked-')){
          const before=await state(page);await key(page,movementKey);await advance(page);
          const moving=await state(page);assert.equal(moving.move.x,1);assert.notDeepEqual(moving.pos,before.pos,'Held key must move the real Game');
        }
        if(boundary==='resize')await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
        else if(boundary==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
        else if(boundary==='hidden')await page.evaluate(()=>{
          Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        });
        else if(boundary==='portrait'){
          await resize(page,390,844);
        }else await click(page,boundary.replace('blocked-',''));
        // Fresh movement attempts while a menu blocks input are ignored too.
        if(boundary.startsWith('blocked-'))await key(page,movementKey);
        await key(page,movementKey,true,true);await advance(page);
        assert.deepEqual((await state(page)).move,{x:0,y:0},`${hero}/${boundary}: blocked movement`);
        if(['blur','hidden','pause','blocked-pause'].includes(boundary))await click(page,'resume');
        if(boundary.includes('help'))await click(page,'close-help');
        if(boundary==='shop')await page.evaluate(()=>document.querySelector('.native-equip-close').click());
        if(boundary.includes('scores'))await click(page,'close-scores');
        if(boundary.includes('lanes')){
          await page.evaluate(()=>{
            document.querySelector('[data-lane="bottom"]').click();
            document.querySelector('[data-order="push"]').click();
          });
          const order=await page.evaluate(()=>window.matchTestGame.laneStatus().order);
          assert.equal(order.lane,'bottom');assert.equal(order.intent,'push');assert.equal(order.allies.length,2);
          assert.equal(await page.evaluate(()=>document.activeElement.dataset.gameAction),'lanes');
          await key(page,'m');await key(page,'m',false);
          assert.equal(await page.evaluate(()=>document.querySelector('.lane-map').open),true);
          await page.evaluate(()=>document.querySelector('.lane-release').click());
          assert.equal(await page.evaluate(()=>window.matchTestGame.laneStatus().order),null);
        }
        if(boundary==='shop'||boundary.includes('scores'))assert.equal(await page.evaluate(()=>document.activeElement.dataset.gameAction),boundary==='shop'?'shop':'scores','Closing a cached overlay must restore HUD focus');
        if(boundary==='portrait'){
          await resize(page,844,390);
        }
        const before=await state(page);await key(page,movementKey,true,true);await advance(page);
        const stopped=await state(page);
        assert.deepEqual(stopped.move,{x:0,y:0},`${hero}/${boundary}: cancelled movement resumed from autorepeat`);
        assert.deepEqual(stopped.pos,before.pos,'Cancelled input must not move Game');assert.equal(stopped.paused,false);
        await key(page,movementKey,false);await key(page,movementKey);await advance(page);
        assert.equal((await state(page)).move.x,1,'Fresh press must move');
        await key(page,movementKey,false);await advance(page);assert.deepEqual((await state(page)).move,{x:0,y:0});
        assert.deepEqual(page.errors,[],'Unexpected browser errors');results.push({hero,case:`movement-${boundary}`,stopped});
      }finally{await page.close();}
    }
    const page=await openMatch(browser,base,hero);
    try{
      await click(page,'shop');
      const tab=shift=>page.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:shift?8:0});
      const releaseTab=()=>page.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      const focus=()=>page.evaluate(()=>{
        const root=document.querySelector('.native-equipment-shop');
        const buttons=[...root.querySelectorAll('button:not(:disabled)')].filter(button=>button.getClientRects().length>0);
        return{index:buttons.indexOf(document.activeElement),last:buttons.length-1};
      });
      assert.equal((await focus()).index,0,'Shop opens with Close focused');
      await tab(true);await releaseTab();const selected=await focus();assert.equal(selected.index,selected.last,'Shift+Tab stays in the shop');
      await tab(false);await releaseTab();assert.equal((await focus()).index,0,'Tab wraps back to Close');
      // Quotes and real purchases change visibility and the focusable set.
      await page.evaluate(()=>window.matchTestGame.player.gold=30000);
      await advance(page);
      await page.evaluate(()=>document.querySelector('.native-equip-buy').focus());
      await tab(false);await releaseTab();assert.equal((await focus()).index,0,'Hidden sale/empty slots do not capture Tab');
      await page.evaluate(()=>document.querySelector('.native-equip-buy').click());await advance(page);
      await page.evaluate(()=>document.querySelector('.native-equip-slot:not(:disabled)').focus());
      await tab(false);await releaseTab();assert.equal((await focus()).index,0,'Tab wraps from an owned slot');
      await tab(true);await releaseTab();const owned=await focus();assert.equal(owned.index,owned.last,'Shift+Tab reaches the owned slot');
      await page.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      await page.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.gameAction),'shop');
      await click(page,'shop');assert.equal((await focus()).index,0,'Cached shop restores its initial focus');
      assert.deepEqual(page.errors,[]);results.push({hero,case:'shop-keyboard-focus'});
    }finally{await page.close();}
    const transactions=await openMatch(browser,base,hero);
    try{
      await transactions.evaluate(()=>{
        const game=window.matchTestGame;game.player.gold=30000;
        for(const id of ['1111','1111','1211'])if(!game.buyItem(id))throw new Error('Shop transaction setup failed');
        document.querySelector('[data-game-action="shop"]').click();
        document.querySelector('.native-equip-slot[data-inventory-index="0"]').click();
        const sell=document.querySelector('.native-equip-sell');sell.click();sell.click();
      });
      const sold=await transactions.evaluate(()=>({inventory:[...window.matchTestGame.player.inventory],saleHidden:document.querySelector('.native-equip-sell').hidden,
        slots:[...document.querySelectorAll('.native-equip-slot:not(:disabled)')].map(slot=>slot.title),gold:document.querySelector('.native-equip-gold').textContent,actualGold:window.matchTestGame.player.gold.toLocaleString('en-US')}));
      assert.deepEqual(sold.inventory,['1111','1211'],'A rapid repeated sale must not consume the next item');
      assert.equal(sold.saleHidden,true);assert.deepEqual(sold.slots,['Iron Sword','Spell Tome']);assert.equal(sold.gold,sold.actualGold);
      await transactions.evaluate(()=>{
        document.querySelector('.native-equip-card[data-item-id="1121"]').click();
        document.querySelector('.native-equip-buy').click();
      });
      const bought=await transactions.evaluate(()=>({inventory:[...window.matchTestGame.player.inventory],slots:[...document.querySelectorAll('.native-equip-slot:not(:disabled)')].map(slot=>slot.title),
        gold:document.querySelector('.native-equip-gold').textContent,actualGold:window.matchTestGame.player.gold.toLocaleString('en-US')}));
      assert.deepEqual(bought.inventory,['1211','1121']);assert.deepEqual(bought.slots,['Spell Tome','Storm Sword']);assert.equal(bought.gold,bought.actualGold);
      await transactions.evaluate(()=>{
        window.matchTestRecipeFocus=document.querySelector('.native-equip-component');window.matchTestRecipeFocus.focus();
        window.matchTestGame.player.gold+=100;
      });
      await advance(transactions);
      assert.equal(await transactions.evaluate(()=>document.activeElement===window.matchTestRecipeFocus&&window.matchTestRecipeFocus.isConnected),true,'A gold refresh must preserve focused recipe controls');
      await transactions.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
      await transactions.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      assert.equal(await transactions.evaluate(()=>document.querySelector('.native-equip-name').textContent),'Iron Sword','The retained component still navigates with Enter');
      assert.equal(await transactions.evaluate(()=>document.querySelectorAll('.native-equip-component').length),0);
      assert.deepEqual(transactions.errors,[]);results.push({hero,case:'shop-immediate-transactions',sold,bought});
    }finally{await transactions.close();}
  }
}
