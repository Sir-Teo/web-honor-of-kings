const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(20000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const key=k=>p.keyboard.press(k)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=name=>process.env.CAPTURE&&p.screenshot({path:'.work/assist-'+name+'-'+width+'.png'})
  const move=async n=>p.evaluate(n=>{while(n--)advance()},n)
  try{
    await p.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          g.settings.autoBuy=g.settings.autoAttack=false
          window.g=g
          window.ally=g.heroes[1]
          window.advance=()=>frame(last+200)
          window.orders=view.mapOrders
          window.reset=()=>{
            g.stopAttacks()
            g.time=95
            g.call=null
            g.shareReady=0
            Object.assign(g.player,{x:45,y:50})
            Object.assign(ally,{x:55,y:50})
            advance()
          }
        }`)
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.advance)
    await p.evaluate(async()=>{
      const {sendSignal}=await import('./signals.js')
      window.protect=()=>{
        if(!sendSignal(g,'protect',ally))throw Error('Protect failed')
        advance()
      }
      reset()
    })
    if(touch){
      await press('#score')
      await press('#scoreSignals')
    }else{
      await key('Tab')
      await key('s')
    }
    await press('[data-sender="1"] [data-ping=protect]')
    await p.waitForSelector('.pingBoards',{state:'hidden'})
    await move(2)
    const help='#openingWalk.assistWalk'
    const shortcut=touch?help:'#openingHint'
    await p.waitForSelector(shortcut)
    assert.ok(await p.evaluate(()=>orders.rallyPlan&&!g.input.order&&g.call.heroTarget===ally))
    assert.match(await p.getAttribute(help,'aria-label'),/^Walk to protect .+, about [1-7] seconds?$/)
    if(!touch)assert.match(await p.textContent(shortcut),/End.*Help /)
    if(touch){
      assert.match(await p.textContent(help),/Help · ~[1-7]s/)
      const clipped=await p.locator(help+' strong').evaluate(async el=>{
        const {heroes}=await import('./heroes.js')
        const initial=el.textContent
        const names=heroes.map(h=>h.name).filter(name=>{
          el.textContent=name
          return el.scrollWidth>el.clientWidth
        })
        el.textContent=initial
        return names
      })
      assert.deepEqual(clipped,[])
    }
    await capture('offer')
    const send=touch&&await sendTouch(p)
    const hold=async()=>{
      const b=await p.locator(help).boundingBox()
      const point={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
      assert.ok(await p.evaluate(({x,y})=>document.elementFromPoint(x,y).id==='openingWalk',point))
      await send('touchStart',point)
    }
    if(touch)await hold()
    await p.evaluate(()=>{ally.y=47;advance();advance()})
    if(touch)await send('touchEnd')
    else await key('End')
    assert.ok(await p.evaluate(()=>{
      const o=window.assist=g.input.order
      return o?.avoid&&o.objectiveWalk?.target===ally&&!o.attackMove&&
        Math.hypot(o.goal.x-ally.x,o.goal.y-ally.y)<=2.5
    }))
    await p.evaluate(()=>{ally.y=51;advance();advance()})
    assert.ok(await p.evaluate(()=>g.input.order===assist&&assist.goal.y>50&&!orders.rallyPlan))
    await capture('walking')
    if(touch)await press('#routeStop')
    else await key('x')
    await move(1)
    assert.ok(await p.evaluate(()=>!g.input.order&&!orders.rallyPlan))
    // A second mark on the same teammate is still a separate decision.
    await p.evaluate(()=>{reset();protect();advance()})
    if(touch){
      await hold()
      await p.evaluate(()=>{g.time+=1;protect()})
      await send('touchEnd')
      assert.ok(await p.evaluate(()=>!g.input.order))
      await press(help)
    }else await key('End')
    await move(14)
    assert.ok(await p.evaluate(()=>Math.hypot(g.player.x-ally.x,g.player.y-ally.y)<=2.5&&
      !g.input.order&&!g.input.lock&&!orders.rallyPlan&&!g.input.attack&&!g.input.bufferedAttack))
    assert.deepEqual(errors,[])
    console.log(width,height,'Protect, moving Help, Stop, fresh call and safe arrival passed')
  }finally{await p.close()}
}

;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[740,320,true],[320,568,true],[1280,720,false]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
