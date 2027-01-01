const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:width===320?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(webgl?45000:18000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Arthur")')
    await press('#commonPick')
    await press('[data-common=teleport]')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this,u=g.player
        g.time=90;g.until=0;g.wave=Infinity;g.bot=g.defend=()=>{}
        g.settings.autoAttack=g.settings.autoBuy=g.settings.holdSkillInfo=false
        Object.assign(u,{x:12,y:14,shield:1500,shieldUntil:120})
        g.sprite.deadUntil=150
        g.portal.open=true
        window.mid=g.defenses.find(d=>d.team===u.team&&d.lane===1&&d.tier===2)
        const tower=g.defenses.find(d=>d.kind==='tower'&&d.team!==u.team)
        Object.assign(tower,{x:u.x+6,y:u.y,atk:300})
        window.fire=()=>g.attack(tower,u)
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
        step(1)
      }
    })
    await press('.confirm button')
    await page.waitForSelector('#portal')
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    const advance=n=>page.evaluate(n=>step(n),n)
    const map=page.locator('#portalMap canvas')
    const start=async spell=>{
      if(touch)await press(spell?'#common':'#portal')
      else await page.keyboard.press(spell?'g':'p')
      await map.waitFor()
      const b=await map.boundingBox()
      const {x,y}=await page.evaluate(()=>({x:mid.x,y:mid.y}))
      const point=[b.x+b.width*x/100,b.y+b.height*y/100]
      if(touch)await page.touchscreen.tap(...point)
      else await page.mouse.click(...point)
      await map.waitFor({state:'hidden'})
      assert.ok(await page.evaluate(spell=>(spell?game.player.teleport:game.portal.channel)?.v===mid,spell))
    }
    const status=async (state,text,capture=false)=>{
      const label=page.locator('#status > span[data-travel="'+state+'"]')
      await label.waitFor()
      await page.waitForFunction(text=>document.querySelector('#status > span')?.textContent===text,text)
      const b=await label.boundingBox()
      assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height,JSON.stringify(b))
      const elapsed=await label.evaluate(el=>el.style.getPropertyValue('--elapsed'))
      if(state==='broken')assert.equal(elapsed,'')
      else{
        const progress=text.startsWith('Teleport')?25:50
        assert.ok(Math.abs(parseFloat(elapsed)-progress)<.01,elapsed)
        const clip=await label.evaluate(el=>getComputedStyle(el,'::after').clipPath)
        assert.ok(clip.includes((100-progress)+'%'),clip)
      }
      if(capture&&process.env.CAPTURE)await page.screenshot({path:'.work/travel-status-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
    }
    const send=touch&&await sendTouch(page)
    const hold=async selector=>{
      const b=await page.locator(selector).boundingBox()
      const x=b.x+b.width/2,y=b.y+b.height/2
      if(touch)await send('touchStart',{x,y,id:1})
      else{await page.mouse.move(x,y);await page.mouse.down()}
    }
    const release=async()=>{
      if(touch)await send('touchEnd')
      else await page.mouse.up()
      assert.ok(await map.isHidden(),'a late Cancel opened the destination picker')
    }
    await page.evaluate(()=>{
      const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
      proto.fillText=function(text,...args){
        if(text==='Teleport'||text==='Portal')window.labeled={text,time:game.time}
        return draw.call(this,text,...args)
      }
    })
    const overhead=async name=>assert.ok(await page.evaluate(name=>
      window.labeled?.text===name&&window.labeled.time===game.time,name),'missing overhead '+name)
    await start(true)
    await advance(15)
    await status('active','Teleport · Mid tower · 1.5s',true)
    if(touch)await press('#common')
    else await page.keyboard.press('Escape')
    await status('broken','Teleport · Canceled · 50s left')
    assert.ok(await page.evaluate(()=>!game.player.teleport&&!mid.teleportGuards))

    // A visible tower shot takes 21 ticks to arrive. It still breaks
    // the lane portal when a shield absorbs every point of damage.
    await start(false)
    await page.evaluate(()=>{step(36);fire();step(9)})
    await status('danger','Portal · 1.5s · Hit in 0.4s',true)
    await overhead('Portal')
    await page.evaluate(()=>game.settings.shotWarnings=false)
    await status('active','Portal · Mid tower · 1.5s')
    await page.evaluate(()=>game.settings.shotWarnings=true)
    await status('danger','Portal · 1.5s · Hit in 0.4s')
    await hold('#portal')
    await advance(12)
    await status('broken','Portal · Hit',true)
    await release()
    assert.ok(await page.evaluate(()=>!game.portal.channel&&game.portal.owner===game.player&&game.player.shield===1200))

    // The button can disappear under the finger on a successful landing.
    await start(false)
    await advance(45)
    await status('active','Portal · Mid tower · 1.5s')
    await hold('#portal')
    await advance(45)
    await page.locator('#status > span[data-travel]').waitFor({state:'detached'})
    await release()
    assert.ok(await page.evaluate(()=>game.portal.ready>game.time&&!game.portal.channel&&
      game.player.x===mid.x&&game.player.y===mid.y))
    // Skip the opening frames, then hold the clock still. The overhead
    // label should already be visible on the very first rendered frame.
    await page.evaluate(()=>{
      const p=game.player
      p.commonReady=0
      const home=game.defenses.find(d=>d.kind==='base'&&d.team===p.team)
      if(!game.useCommon(p,{destination:home}))throw Error('Teleport failed')
      step(15)
    })
    await status('active','Teleport · Home · 1.5s')
    await overhead('Teleport')
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','travel timer, cancellation, warning, hit and stale arrival passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
