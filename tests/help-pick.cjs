const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const sizes=touch?[[320,568],[390,844],[568,320],[740,320],[844,390]]:
        [[960,540],[1024,768],[1280,720]]
      const [width,height]=sizes.at(-1)
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.clock.install()
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
        const reset=BanPick.prototype.resetPositions
        BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const use=(s,k)=>touch?press(s):p.keyboard.press(k)
      const ally=i=>'[data-side="0"] [data-seat="'+i+'"]'
      const me=()=>p.getAttribute('.bpSlot.me','data-seat')
      const locked=()=>p.getAttribute('.bpSlot.me','data-pick')
      const ask=()=>use('#bpHelp','h')
      const confirm=()=>use('#bpConfirm','Enter')
      const preview=()=>use(ally(3),'4')
      const start=async slot=>{
        await press('#banPick')
        await press('[data-hero="153"]')
        await use(ally(slot),String(slot+1))
      }
      const ban=async()=>{
        await press('#bpConfirm')
        await press('[data-hero="169"]')
        await press('#bpConfirm')
      }
      async function fit(state){
        await p.evaluate(()=>document.fonts.ready)
        for(const [width,height] of sizes){
          await p.setViewportSize({width,height})
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          const bad=await p.evaluate(()=>[...document.querySelectorAll(
            '.bpBar,.bpSlot,.bpSlotContent,.bpHelpStrip,.bpFooter,#bpChoice,#bpHelp,#bpKeys,#bpConfirm')]
            .filter(b=>b.offsetWidth&&(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
              b.getBoundingClientRect().right>innerWidth+1||b.getBoundingClientRect().bottom>innerHeight+1))
            .map(b=>[b.id||b.className,b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]))
          assert.deepEqual(bad,[],width+' '+state+' '+JSON.stringify(bad))
          if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+state+width+'.jpg'})
        }
      }

      await start(4)
      await ask()
      assert.equal(await p.getAttribute('#bpHelp','aria-pressed'),'true')
      await fit('ask')
      await use('.bpSlot.asking','h')
      assert.equal(await p.getAttribute('#bpHelp','aria-pressed'),'false')
      await ask()
      await press('[data-hero="129"]')
      assert.equal(await p.getAttribute('#bpHelp','aria-pressed'),'false')
      await press('[data-hero="153"]')
      await ask()
      await ban()
      await p.waitForSelector('.bpSlot.me[data-pick="153"]')
      assert.equal(await me(),'0')
      assert.match(await p.getAttribute('.bpSlot.me','aria-label'),/Jungle/)
      assert.equal(await p.isVisible('#bpHelp'),false)
      await press('#bpConfirm')
      await p.waitForSelector('#bpSpell')
      assert.match(await p.textContent('#bpSpell'),/Smite/)
      await use('#bpExit','Escape')

      // Ask during live picks with the other team choosing first. The
      // ban recap must release the seats and start the bot clock once.
      await p.emulateMedia({reducedMotion:'no-preference'})
      await start(4)
      await use('#bpSide','f')
      await ban()
      await p.waitForSelector('.banRecap')
      assert.equal(await p.isVisible('#bpHelp'),false)
      if(touch)await press('.banRecap')
      await ask()
      assert.equal(await p.getAttribute('#bpHelp','aria-pressed'),'true')
      await press('#bpConfirm')
      await p.waitForSelector('#bpSpell')
      assert.equal(await me(),'0')
      assert.equal(await locked(),'153')
      assert.equal(await p.getAttribute('[data-side="1"] [data-seat="0"]','data-pick'),'123')
      await use('#bpExit','Escape')
      await p.emulateMedia({reducedMotion:'reduce'})

      await start(0)
      assert.equal(await p.isVisible('#bpHelp'),false)
      await ban()
      assert.equal(await p.locator('.bpSlot.offering').count(),4)
      await fit('allies')
      await preview()
      assert.equal(await p.innerText('#bpConfirm'),'Help pick')
      assert.equal(await p.innerText('#bpChoice b'),'Consort Yu')
      await fit('preview')
      await use(ally(3),'Escape')
      assert.equal(await p.innerText('#bpChoice b'),'Gao Changgong')
      assert.equal(await p.innerText('#bpConfirm'),'Lock in')
      await preview()
      await p.clock.fastForward(31000)
      assert.equal(await me(),'0')
      assert.equal(await locked(),'153','a preview must never be accepted at timeout')
      await use('#bpExit','Escape')

      await start(0)
      await ban()
      await preview()
      await confirm()
      assert.equal(await me(),'3')
      assert.equal(await locked(),'')
      assert.equal(await p.getAttribute(ally(0),'data-pick'),'174')
      assert.match(await p.getAttribute(ally(0),'aria-label'),/Farm Lane/)
      await press('#bpConfirm')
      await p.waitForSelector('[data-turn=player]')
      assert.equal(await p.innerText('#bpChoice b'),'Gao Changgong')
      await confirm()
      assert.equal(await locked(),'153')
      if(await p.isVisible('[data-turn=bot]'))await press('#bpConfirm')
      await p.waitForSelector('#bpStage[data-hero="153"][aria-busy=false]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.match=this;tick.call(this,dt)}
      })
      await press('#bpConfirm')
      await p.waitForFunction(()=>window.match?.time>.1)
      assert.deepEqual(await p.evaluate(()=>[match.player.hero.id,match.player.hero.lane,match.player.common,
        match.heroes.find(u=>u.hero.id===174).hero.lane,new Set(match.heroes.map(u=>u.hero.id)).size]),
        [153,'Jungle','smite','Farm Lane',10])
      assert.deepEqual(errors,[])
      console.log(touch?'touch':'keyboard','request, cancel, ally preview, timeout, lock and battle passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
