// Move the usable area without resizing the viewport or the controls.
// The canvas must avoid the actual buttons, including between two lifts.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(10000)
    // Deliver the new inset geometry before the game handles the lift,
    // in the same dispatch so no observer can have seen it yet.
    await p.addInitScript(()=>window.addEventListener('pointerup',()=>{
      if(!window.shiftAtLift)return
      window.shiftAtLift=false
      document.documentElement.style.setProperty('--safe-insets','16px 0px 0px 48px')
    },true))
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function measureHud(){',`$&
        window.hudMeasures=(window.hudMeasures||0)+1
        window.obstacles=()=>barControls
      `)
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.time=51
        this.settings.autoBuy=false
        Object.assign(this.player,{x:50,y:50,azure:80,crimson:90,gold:670,preorder:1124})
        this.player.hp-=500
        for(const u of this.heroes.slice(5))Object.assign(u,{x:53,y:50,revealed:180})
      }
    })
    await p.tap('.confirm button')
    await p.waitForSelector('#buffs .azure')
    // Sample at the end of the game's resize handler, before an observer
    // can repair the layout that was used to position this frame's bars.
    await p.evaluate(()=>{
      window.staleLayouts=[]
      window.addEventListener('resize',()=>{
        const hud=document.querySelector('#battleControls')
        const {width}=hud.getBoundingClientRect()
        if(hud.classList.contains('stackEffects')!==(width<390)||
           hud.classList.contains('compactScore')!==(width<466))staleLayouts.push(width)
      })
    })
    const settle=()=>p.evaluate(()=>new Promise(done=>
      requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
    const shift=async(left,top)=>{
      await p.evaluate(([left,top])=>{
        const s=document.documentElement.style
        s.setProperty('--safe-insets',[top,48-left,16-top,left].map(n=>n+'px').join(' '))
        s.setProperty('--safe-width','calc(100vw - 48px)')
        s.setProperty('--safe-height','calc(100dvh - 16px)')
      },[left,top])
      await settle()
    }
    const boxes=async()=>{
      const {missing,rects}=await p.evaluate(()=>{
        const missing=[],rects={}
        for(const id of ['stick','recovery','quick','mini','score','pause','attack','recall']){
          const el=document.getElementById(id)
          if(el.hidden)continue
          const r=el.getBoundingClientRect()
          const edges=['left','top','right','bottom']
          if(!obstacles().some(b=>edges.every(k=>Math.abs(r[k]-b[k])<.1)))missing.push(id)
          rects[id]=edges.map(k=>Math.round(r[k]))
        }
        return {missing,rects}
      })
      assert.deepEqual(missing,[],'health bar placement still uses stale controls')
      return rects
    }
    for(const [width,height] of [[390,844],[320,260],[740,320],[844,390]]){
      await p.setViewportSize({width,height})
      await shift(0,0)
      assert.deepEqual(await p.evaluate(()=>staleLayouts),[],'first frame measured the previous HUD layout')
      const before=await boxes()
      await shift(48,0)
      const right=await boxes()
      assert.equal(right.mini[0]-before.mini[0],48)
      await shift(48,16)
      const lower=await boxes()
      assert.equal(lower.mini[1]-right.mini[1],16)
      const count=await p.evaluate(()=>hudMeasures)
      await settle()
      assert.equal(await p.evaluate(()=>hudMeasures),count,'stationary HUD was measured again')
      console.log(width,height,'horizontal and vertical inset shifts update health bar obstacles')
    }
    if(browser.browserType().name()==='chromium'){
      const c=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
      const point=async(sel,id)=>{
        const {x,y,width,height}=await p.locator(sel).boundingBox()
        return {x:x+width/2,y:y+height/2,id}
      }
      const stick=await point('#stick',1),held={...stick,x:stick.x+32}
      const recovery=await point('#recovery',2),buy=await point('#quick',3)
      const before=await boxes()
      await touch('touchStart',stick)
      await touch('touchMove',held)
      await touch('touchStart',held,recovery)
      await touch('touchStart',held,recovery,buy)
      await shift(0,0)
      const during=await boxes()
      for(const id of ['stick','recovery','quick'])assert.deepEqual(during[id],before[id])
      assert.notDeepEqual(during.score,before.score)
      await touch('touchEnd',recovery)
      await settle()
      const after=await boxes()
      assert.notDeepEqual(after.recovery,before.recovery)
      assert.deepEqual(after.quick,before.quick)
      assert.ok(await p.evaluate(()=>game.player.recoveryReady>game.time&&game.input.move.x>.9))
      await touch('touchEnd',buy)
      await settle()
      assert.deepEqual((await boxes()).stick,before.stick)
      assert.equal(await p.evaluate(()=>game.player.bag.length),1)
      await touch('touchEnd')
      await settle()
      assert.notDeepEqual((await boxes()).stick,before.stick)
      assert.equal(await p.evaluate(()=>game.input.move.x),0)
      console.log('Steering, Recovery and Quick Buy stayed anchored until each lift')
    }
    await shift(0,0)
    await p.evaluate(()=>window.shiftAtLift=true)
    await p.tap('#recall')
    assert.ok(await p.evaluate(()=>game.player.recall>game.time),'lost the tap before the resize notification')
    await settle()
    await boxes()
    assert.ok(await p.locator('#recall').evaluate(el=>!el.style.position))
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
