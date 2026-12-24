const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/advance-'+state+'-'+width+'.jpg'})
  }
  await p.goto(url)
  await press('#play')
  await press('.roster button:has-text("Arthur")')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const {deployWave}=await import('./waves.js')
    const ctx=CanvasRenderingContext2D.prototype,stroke=ctx.stroke
    ctx.stroke=function(...args){
      if(this.canvas.id==='mini'&&this.strokeStyle==='#8effe9')window.routeShown=true
      if(this.canvas.id==='mini'&&this.strokeStyle==='#ffb562')window.contested=true
      return stroke.apply(this,args)
    }
    const tick=Match.prototype.tick
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
      this.time=300
      this.wave=Infinity
      this.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(this,u,dt)}
      deployWave(this,0,1)
      step(421)
      Object.assign(this.player,{x:50,y:50})
      window.tower=this.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
      window.block=()=>{
        deployWave(this,1,1)
        window.wave=this.units.filter(m=>m.kind==='minion'&&m.team&&m.hp)
        wave.forEach((m,i)=>Object.assign(m,{x:52+i,y:48-i,step:4}))
      }
      window.helper=this.heroes[2]
      helper.common='teleport'
      this.bot=(u,dt)=>{if(!u.hero||u===helper)Match.prototype.bot.call(this,u,dt)}
    }
  })
  await press('.confirm button')
  await p.waitForFunction(()=>window.helper)
  const prompt=p.locator('#siegeAlert')
  assert.equal(await prompt.count(),0)
  const mini=await p.locator('#mini').boundingBox()
  const scout={id:1,x:mini.x+mini.width*.61,y:mini.y+mini.height*.42}
  const finger=touch&&await sendTouch(p)
  if(touch)await finger('touchStart',scout)
  else{
    await p.mouse.move(scout.x,scout.y)
    await p.mouse.down()
  }
  await prompt.waitFor()
  assert.match(await prompt.textContent(),/Attack Mid towerWave in ~3s/)
  assert.ok(await p.evaluate(()=>game.input.pressure.siege&&game.input.pressure.points.length>1))
  const box=await prompt.boundingBox()
  assert.ok(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=height+1)
  await prompt.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
  await p.waitForFunction(()=>window.routeShown)
  await capture('scout')
  const clear=p.locator('#clearAlert')
  // Change the target under a held finger. Neither a replacement
  // action nor a no-longer-visible blocker should get the release.
  const held={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
  if(touch)await finger('touchStart',scout,held)
  await p.evaluate(()=>block())
  await clear.waitFor()
  await p.waitForFunction(()=>window.contested&&game.input.pressure.blocker===wave[0])
  assert.match(await clear.textContent(),/Clear Mid waveBlocking push/)
  if(touch)await finger('touchEnd',held)
  assert.ok(await p.evaluate(()=>!game.call))
  await clear.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
  await capture('contested')
  if(touch){
    const r=await clear.boundingBox()
    const order={id:2,x:r.x+r.width/2,y:r.y+r.height/2}
    await finger('touchStart',scout,order)
    await p.evaluate(()=>{for(const m of wave)m.hp=0})
    await prompt.waitFor()
    await finger('touchEnd',order)
    assert.ok(await p.evaluate(()=>!game.call))
    await p.evaluate(()=>block())
    await clear.waitFor()
    await finger('touchStart',scout,order)
    await finger('touchEnd',order)
  }else await p.keyboard.press('Shift+i')
  await p.waitForFunction(()=>game.call?.waveTarget===wave[0])
  assert.ok(await p.evaluate(()=>!game.call.objective&&!helper.teleport&&helper.commonReady===0))
  await p.evaluate(()=>{for(const m of wave)m.hp=0;game.time+=1.1})
  await prompt.waitFor()
  if(touch){
    const button={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
    await finger('touchStart',scout,button)
    await p.evaluate(()=>game.bases[0].underAttackUntil=game.time+1)
    await p.locator('#defendAlert').waitFor()
    await finger('touchEnd',button)
    assert.ok(await p.evaluate(()=>game.call.waveTarget===wave[0]&&!game.input.pressure))
    await p.evaluate(()=>game.bases[0].underAttackUntil=0)
    await prompt.waitFor()
    await finger('touchStart',scout,button)
    await finger('touchEnd',button)
    await p.waitForFunction(()=>game.call?.objective===tower&&game.input.camera)
    await finger('touchEnd')
  }else{
    await p.mouse.up()
    await p.waitForFunction(()=>!game.input.camera)
    await p.keyboard.press('Shift+i')
  }
  await prompt.waitFor({state:'detached'})
  assert.ok(await p.evaluate(()=>game.call.objective===tower&&!game.input.pressure))
  await p.evaluate(()=>step(15))
  const status=p.locator('#scoreMessage b')
  const see=label=>p.waitForFunction(label=>document.querySelector('#scoreMessage b').textContent.endsWith(label),label)
  await see('Waiting for minions')
  assert.ok(await status.isVisible())
  assert.ok(await p.evaluate(()=>!helper.teleport&&helper.commonReady===0))
  await capture('wait')
  await p.evaluate(()=>step(60))
  await see('Teleporting')
  assert.ok(await p.evaluate(()=>helper.teleport.v.teleportGuards===1))
  await p.evaluate(()=>step(60))
  assert.ok(await p.evaluate(()=>helper.teleportedAt>game.call.at))
  await press('#score')
  await press('[data-panel="2"]')
  const table=p.locator('.structure-report')
  const attack=table.getByRole('button',{name:'Attack Mid Lane outer tower'})
  await attack.scrollIntoViewIfNeeded()
  assert.match(await table.innerText(),/Minions in range/)
  assert.ok(await table.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await capture('report')
  await press('.structure-report [aria-label="Attack Mid Lane outer tower"]')
  await table.waitFor({state:'hidden'})
  assert.ok(await p.evaluate(()=>game.call.at===game.time&&game.call.objective===tower))
  assert.deepEqual(errors,[])
  console.log(width,height,'scouted, waited for cover, landed and called through Objectives')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const args of [[1280,720],[320,568],[740,320],[390,844]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
