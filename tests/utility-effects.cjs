// Use the actual battle controls and a deterministic clock. Exercise item
// changes separately from cooldown expiry and from a shared team cooldown.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,mode] of [[844,390,'normal'],[1280,720,'normal'],[390,844,'normal'],[740,320,'eco'],[320,568,'reduce']]){
      const touch=width<1000,reduce=mode==='reduce'
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduce?'reduce':'no-preference'})
      page.setDefaultTimeout(14000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.paintAt){
            window.game=g
            settings.quality='${mode==='eco'?'eco':'standard'}'
            settings.skillDecimals=true
            g.time=10
            Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4,activeItem:1239,
              roam:{id:1747,skill:{name:'Starburst',text:'Starburst'}},stars:1})
            window.paintAt=t=>{g.time=t;frame(last)}
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await page.waitForFunction(()=>window.paintAt)
      const buttons=page.locator('#common,#recovery,#moon,#roam')
      const bounds=()=>buttons.evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()))
      const boxes=await bounds()
      const effects=()=>buttons.evaluateAll(bs=>Object.fromEntries(bs.map(b=>[b.id,
        [b.querySelectorAll('em').length,b.querySelectorAll('.skillReady').length]])))
      await page.evaluate(()=>{
        Object.assign(game.player,{commonReady:70,commonDuration:60,recoveryReady:70,moonReady:85})
        Object.assign(game.roaming[0],{ready:15,duration:5})
        paintAt(10)
        paintAt(10.18)
      })
      for(const [id,[layers,ready]] of Object.entries(await effects())){
        assert.equal(layers,reduce?0:2,'cooldown flash on '+id)
        assert.equal(ready,0)
      }
      const labelColor=()=>page.locator('#common span').evaluate(el=>getComputedStyle(el).color)
      assert.equal(await labelColor(),'rgb(255, 255, 255)','spell countdown must be visible on the first paint')
      await page.evaluate(()=>paintAt(12.5))
      assert.deepEqual(await bounds(),boxes)
      const art=await buttons.evaluateAll(bs=>bs.map(b=>{
        const frame=b.lastElementChild,style=getComputedStyle(frame)
        const mask=getComputedStyle(frame,'::before'),pointer=getComputedStyle(frame,'::after')
        const {x,y,width,height}=b.getBoundingClientRect()
        return [b.id,b.textContent,parseFloat(b.style.getPropertyValue('--sweep')),
          style.backgroundImage.includes('skill-frame.png'),mask.backgroundImage.includes('skill-cooldown.png'),
          pointer.backgroundImage.includes('skill-pointer.png'),style.pointerEvents,
          b.contains(document.elementFromPoint(x+width/2,y+height/2)),
          parseFloat(style.width)/b.clientWidth,parseFloat(mask.width)/b.clientWidth]
      }))
      for(const [id,text,turn,frame,shade,pointer,events,hit,frameRatio,maskRatio] of art){
        const duration={common:60,recovery:60,moon:75,roam:5}[id]
        assert.equal(text,String(Math.ceil(duration-2.5)))
        assert.ok(Math.abs(turn-2.5/duration)<1e-5,id)
        assert.deepEqual([frame,shade,pointer,events,hit],[true,true,true,'none',true])
        assert.ok(Math.abs(frameRatio-88/76)<.03&&Math.abs(maskRatio-78/76)<.03,id)
      }
      assert.equal(await page.getAttribute('#roam','data-charges'),'1')
      const capture=label=>process.env.CAPTURE&&page.screenshot({path:'.work/utility-'+label+'-'+width+'.jpg',quality:94})
      await capture('cool')
      await page.evaluate(()=>{
        game.player.activeItem=11311
        game.player.stun=14
        paintAt(13)
      })
      assert.deepEqual((await effects()).moon,[0,0],'a different item must not inherit the ready cue')
      assert.ok(await page.locator('#recovery i').evaluate(i=>getComputedStyle(i,'::after').backgroundImage.includes('skill-disabled.png')))
      await capture('blocked')
      await page.evaluate(()=>{
        game.player.activeItem=1239
        game.player.stars=0
        game.player.nextStar=63
        paintAt(13)
      })
      assert.deepEqual((await effects()).moon,[0,0],'re-equipping a cooling item is not a cast')
      assert.equal(await page.textContent('#roam'),'50')
      await page.evaluate(()=>paintAt(69.5))
      assert.equal(await page.textContent('#roam'),'')
      assert.equal(await page.textContent('#recovery'),'1')
      const alpha=await page.evaluate(()=>{
        paintAt(70)
        return getComputedStyle(document.querySelector('#common span')).color
      })
      assert.equal(alpha,'rgba(0, 0, 0, 0)','the old label must disappear on the ready frame')
      if(mode==='normal')await page.waitForFunction(()=>{paintAt(70.08);return !!document.querySelector('#common .skillReady')})
      else await page.evaluate(()=>paintAt(70.08))
      const state=await effects()
      assert.deepEqual(state.common,[0,mode==='normal'?1:0])
      assert.deepEqual(state.recovery,state.common)
      assert.deepEqual(state.moon,[0,0])
      await capture('ready')
      await page.evaluate(()=>{
        game.player.activeItem=null
        game.player.roam=null
        paintAt(86)
      })
      assert.equal(await page.locator('.skillReady').count(),0)
      assert.deepEqual(errors,[])
      console.log(width,mode,'utility controls, shared timer, charge, item swap, cooldown art and readiness passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
