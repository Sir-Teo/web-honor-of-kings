const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({hasTouch:true,isMobile:true})
    const cdp=await p.context().newCDPSession(p)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(12000)
    let safe
    async function layout(width,height,insets){
      safe={left:0,top:0,right:0,bottom:0,...insets}
      await p.setViewportSize({width,height})
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe})
      await p.waitForFunction(w=>innerWidth===w,width)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    }
    async function inside(selectors){
      const clipped=await p.evaluate(({safe,selectors})=>[...document.querySelectorAll(selectors)].filter(el=>{
        const r=el.getBoundingClientRect()
        return r.width&&r.height&&(r.left<safe.left-1||r.right>innerWidth-safe.right+1||
          r.top<safe.top-1||r.bottom>innerHeight-safe.bottom+1)
      }).map(el=>el.id||el.className),{safe,selectors})
      assert.deepEqual(clipped,[],JSON.stringify(safe))
    }
    const portrait=()=>layout(390,844,{top:48,bottom:34})
    const landscape=()=>layout(844,390,{left:48,right:48,bottom:21})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {Battle_greenHp_v44:[sx,sy]}=await (await fetch('./assets/bars.json')).json()
      const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
      ctx.drawImage=function(image,x,y,...rest){
        if(this.canvas.id==='overlay'&&x===sx&&y===sy&&image.src?.endsWith('/bars.png')){
          const m=this.getTransform()
          window.health={width:innerWidth,x:m.e/m.a,y:m.f/m.d,left:m.e/m.a-56*rest[5]/16}
        }
        return draw.call(this,image,x,y,...rest)
      }
    })
    for(const rotate of [landscape,()=>layout(740,320,{right:50,bottom:18}),portrait]){
      await rotate()
      await inside('.profile,#settings,#play,#solo,#prepick,.lobby nav button')
      await p.tap('#prepick')
      await inside('.prepick button')
      await p.tap('.prepick .dismiss')
    }
    await p.tap('#play')
    await inside('.back,.browse,.confirm button,.ally,.help')
    await landscape()
    await inside('.back,.browse,.confirm button,.ally,.help')
    await p.tap('.confirm button')
    await p.waitForSelector('#score b')
    for(const rotate of [landscape,portrait,()=>layout(568,320,{left:32,bottom:12}),()=>layout(740,320,{left:42,right:25,bottom:18})]){
      await rotate()
      await inside('#mini,#expandMap,#allies,#pause,#score,#stick,#attack,#recall,#recovery,#common,.spell,#shop,#quick')
      const width=p.viewportSize().width
      await p.waitForFunction(w=>window.health?.width===w,width)
      if(width>p.viewportSize().height){
        const offer=await p.locator('#quick').boundingBox()
        assert.ok(offer.x+offer.width<await p.evaluate(()=>health.left),width+' quick buy covers level badge')
      }
      const field=await p.locator('#overlay').boundingBox()
      assert.deepEqual(field,{x:0,y:0,...p.viewportSize()})
      if(process.env.CAPTURE)await p.screenshot({path:'.work/insets'+width+'.jpg'})
      await p.tap('#expandMap')
      await inside('#signalMap header,#signalMap canvas,#signalMap button')
      await p.tap('#signalMap header button')
      const b=await p.locator('.spell.s0').boundingBox()
      const start={x:b.x+b.width/2,y:b.y+b.height/2}
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      await touch('touchStart',[start])
      await touch('touchMove',[{...start,x:start.x-25}])
      await p.waitForSelector('#skillWheel')
      const wheel=await p.locator('#skillWheel').boundingBox()
      assert.ok(Math.abs(start.x-wheel.x-wheel.width/2)<1&&Math.abs(start.y-wheel.y-wheel.height/2)<1)
      await touch('touchCancel',[])
      await p.tap('#pause')
      await inside('.pauseMenu header,#leave,#resume,#replay')
      await p.tap('#resume')
      console.log(width,'Screen cutouts, signal map and skill-drag origin OK')
    }
    // The HP bar clears the animated head. Compare the same pose across
    // the purchase while the renderer and the real touch handlers keep running.
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=()=>{}
      window.health=null
    })
    await p.waitForFunction(()=>window.health)
    const before=await p.evaluate(()=>health)
    await p.tap('#quick')
    await p.waitForSelector('#quick',{state:'hidden'})
    await p.evaluate(()=>{window.health=null})
    await p.waitForFunction(()=>window.health)
    assert.deepEqual(await p.evaluate(()=>health),before,'A purchase moved the player on screen')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
