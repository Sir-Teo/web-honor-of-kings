const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width:touch?740:1280,height:touch?320:720},
        reducedMotion:touch?'reduce':'no-preference'})
      const errors=[]
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
        const reset=BanPick.prototype.resetPositions
        BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const pick=(n,k)=>touch?press(n):key(k)
      await press('#banPick')
      await press('[data-hero="166"]')
      await pick('[data-side="0"] [data-seat="0"]','1')
      await press('#bpConfirm')
      await press('[data-hero="169"]')
      await press('#bpConfirm')
      await press('[data-hero="153"]')
      await press('#bpConfirm')
      await press('#bpConfirm')
      await p.waitForSelector('#bpStage[data-hero="153"][aria-busy=false]')
      await pick('.bpHero .recordOpen','i')
      await p.waitForSelector('dialog[open] .playerRecord')
      assert.equal(await p.textContent('.recordProfile h2'),'Gao Changgong')
      assert.match(await p.innerText('.recordLane'),/Clash Lane/)
      assert.equal(await p.locator('.recordLane button').count(),0)
      await pick('.recordClose','i')
      await p.waitForSelector('dialog[open]',{state:'detached'})
      const ally='[data-side="0"] [aria-label*="Jungle"]'
      const seat=+await p.getAttribute(ally,'data-seat')
      const other=await p.getAttribute(ally,'data-pick')
      const choose=()=>pick(ally,String(seat+1))
      const mode=()=>pick('[data-trade=lanes]','l')
      await choose()
      assert.equal(await p.textContent('#bpConfirm'),'Swap heroes')
      assert.equal(await p.getAttribute('#bpStage','data-hero'),other)
      await mode()
      assert.equal(await p.textContent('#bpConfirm'),'Swap lanes')
      assert.equal(await p.getAttribute('#bpStage','data-hero'),'153')
      assert.match(await p.innerText('.bpRecipient:first-child'),/Jungle/)
      assert.match(await p.innerText('.bpRecipient:last-child'),/Clash Lane/)
      assert.match(await p.innerText('.bpTradeSpell'),/Smite/)
      if(touch)assert.equal(await p.locator('.bpTradePair').evaluate(el=>el.getAnimations().length),0)
      await pick('#bpCancel','Escape')
      assert.match(await p.getAttribute('.bpSlot.me','aria-label'),/Clash Lane/)
      await choose()
      await mode()
      await pick('[data-trade=heroes]','h')
      assert.equal(await p.getAttribute('#bpStage','data-hero'),other)
      await mode()
      await p.waitForSelector('#bpStage[data-hero="153"][aria-busy=false]')
      await p.evaluate(()=>Promise.all(document.querySelector('.bpTradePair').getAnimations().map(a=>a.finished)))
      for(const [width,height] of touch?[[740,320],[568,320],[390,844],[320,568],[844,390]]:[[1280,720],[960,540],[1024,768]]){
        await p.setViewportSize({width,height})
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'trade'+width+'.jpg'})
        const bad=await p.evaluate(()=>[...document.querySelectorAll(
          '.bpBar,.bpFooter,#bpBuild,#bpReady,.bpTradeMode,.bpTradePair,.bpRecipient,.bpTradeSpell,#bpChoice,#bpConfirm,#bpCancel,.bpSkills')]
          .filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1||
            el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().bottom>innerHeight+1)
          .map(el=>[el.id||el.className,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]))
        assert.deepEqual(bad,[],width+'×'+height+JSON.stringify(bad))
      }
      await pick('#bpConfirm','Enter')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),'153')
      assert.match(await p.getAttribute('.bpSlot.me','aria-label'),/Jungle/)
      assert.equal(await p.getAttribute('[data-side="0"] [data-seat="'+seat+'"]','data-pick'),other)
      assert.match(await p.textContent('#bpSpell'),/Smite/)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
        new MutationObserver((_,observer)=>{
          const card=document.querySelector('.loading .you')
          if(card){window.card=card.innerText;observer.disconnect()}
        }).observe(document.body,{childList:true,subtree:true})
      })
      await press('#bpConfirm')
      await p.waitForFunction(()=>window.game?.time>.1)
      const result=await p.evaluate(id=>[window.card,game.player.hero.id,game.player.hero.lane,game.player.common,
        game.heroes.find(h=>h.hero.id===id).hero.lane],+other)
      assert.match(result[0],/Jungle/)
      assert.deepEqual(result.slice(1),[153,'Jungle','smite','Clash Lane'])
      assert.deepEqual(errors,[])
      console.log(touch?'touch':'keyboard','lane swap, preview, cancel, loading and play passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
