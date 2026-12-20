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
      await p.evaluate(()=>localStorage.setItem('hok.preferences',JSON.stringify({
        wanted:[166,142],banPresets:[166,142,153],autoBan:true
      })))
      await p.reload()
      await p.evaluate(async()=>{
        const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
        const reset=BanPick.prototype.resetPositions
        BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const use=(s,k)=>touch?press(s):p.keyboard.press(k)
      const ally=i=>'[data-side="0"] [data-seat="'+i+'"]'
      async function fit(state){
        await p.evaluate(()=>document.fonts.ready)
        for(const [width,height] of sizes){
          await p.setViewportSize({width,height})
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          const bad=await p.evaluate(()=>[...document.querySelectorAll(
            '.bpBar,.bpSlot,.bpBubble,.bpBubbleText,.bpBubbleText>span,.bpBubbleFace,.bpFooter,#bpChoice,#bpHelp,#bpKeys,#bpConfirm')]
            .filter(b=>b.offsetWidth&&(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
              b.getBoundingClientRect().right>innerWidth+1||b.getBoundingClientRect().bottom>innerHeight+1))
            .map(b=>[b.id||b.className,b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]))
          assert.deepEqual(bad,[],width+' '+state+' '+JSON.stringify(bad))
          if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+state+width+'.jpg'})
        }
      }

      const start=async()=>{
        await press('#banPick')
        await press('[data-hero="166"]')
        await use(ally(0),'1')
        await press('#bpConfirm')
        assert.equal(await p.locator('.bpSlot.banRequest').count(),2)
        assert.match(await p.getAttribute(ally(1),'aria-label'),/Daji/)
      }
      const ask=()=>use('#bpHelp','h')
      const preview=()=>use(ally(1),'2')
      const banned=()=>p.locator('[data-side="0"] .bpBans span').evaluateAll(list=>list.map(b=>b.title))
      await start()
      await press('[data-hero="153"]')
      await fit('banAsk')
      await ask()
      assert.equal(await p.isDisabled('#bpConfirm'),true)
      assert.match(await p.getAttribute(ally(0),'aria-label'),/Gao Changgong/)
      await press('[data-hero="152"]')
      await fit('banReplace')
      await ask()
      assert.match(await p.getAttribute(ally(0),'aria-label'),/Wang Zhaojun/)
      await use(ally(0),'1')
      assert.equal(await p.locator('.me.banRequest').count(),0)
      await press('[data-hero="153"]')
      await ask()
      await press('[data-hero="174"]')
      await preview()
      assert.equal(await p.textContent('#bpConfirm'),'Help ban')
      assert.match(await p.textContent('#bpChoice small'),/On timeout · Consort Yu/)
      await fit('banPreview')
      await use(ally(1),'Escape')
      assert.equal(await p.textContent('#bpChoice b'),'Consort Yu')
      await preview()
      await use('#bpConfirm','Enter')
      assert.deepEqual((await banned()).slice(0,2),['Daji banned','Gao Changgong banned'])
      assert.equal(await p.locator('.banRequest,.bpHelpBan').count(),0)
      await press('#bpExit')
      for(const manual of [true,false]){
        await start()
        if(manual)await press('[data-hero="174"]')
        await preview()
        assert.match(await p.textContent('#bpChoice small'),manual?/Consort Yu/:/Gao Changgong/)
        await p.clock.fastForward(21000)
        assert.equal((await banned())[0],(manual?'Consort Yu':'Gao Changgong')+' banned')
        await press('#bpExit')
      }
      assert.deepEqual(errors,[])
      console.log(touch?'touch':'keyboard','ban requests, cancel, replace, help, manual and preset expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
