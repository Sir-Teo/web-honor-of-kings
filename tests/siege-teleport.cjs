const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,cancel){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(width===320)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name.startsWith('webgl')?null:get.call(this,name,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/siege-'+state+'-'+width+'.jpg'})
  }
  await p.goto(url)
  await press('#play')
  await press('.roster button:has-text("Arthur")')
  await press('.ally:nth-of-type(2)')
  await press('.teamPairs [data-side="0"][data-lane="Farm Lane"]')
  await p.selectOption('#botSpell','teleport')
  await press('#applyTeams')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const {deployWave}=await import('./waves.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
      this.time=300
      this.wave=Infinity
      this.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(this,u,dt)}
      deployWave(this,0,1)
      step(501)
      Object.assign(this.player,{x:50,y:50})
      window.tower=this.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
      window.helper=this.heroes.find(u=>!u.team&&u.common==='teleport')
      this.bot=(u,dt)=>{if(!u.hero||u===helper)Match.prototype.bot.call(this,u,dt)}
    }
  })
  await press('.confirm button')
  await p.waitForFunction(()=>window.helper)
  if(touch)await press('#expandMap')
  else await p.keyboard.press('m')
  const map=p.locator('#signalMap canvas')
  await map.waitFor()
  const box=await map.boundingBox()
  const position=await p.evaluate(({width,height})=>({x:tower.x*width/100,y:tower.y*height/100}),box)
  if(touch)await map.tap({position})
  else await map.click({position})
  await map.waitFor({state:'hidden'})
  assert.equal(await p.evaluate(()=>game.call?.objective===tower),true)
  const name=await p.evaluate(()=>{step(30);return helper.hero.name})
  const reply=async text=>{
    await p.waitForFunction(t=>document.querySelector('#scoreMessage b').textContent===t,name+' · '+text)
    assert.ok(await p.locator('#scoreMessage img').evaluate(img=>img.src.endsWith('common-teleport.png')&&img.naturalWidth>0))
    const r=await p.locator('#scoreMessage').boundingBox()
    assert.ok(r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1)
  }
  await reply('Teleporting')
  await capture('cast')
  assert.equal(await p.evaluate(()=>helper.teleport.v.teleportGuards),1)
  await p.evaluate(cancel=>{
    if(cancel)Object.assign(game.player,game.player.spawn)
    step(31)
  },cancel)
  if(cancel){
    await reply('Teleport canceled')
    assert.equal(await p.evaluate(()=>game.call.responders.has(helper)),false)
    await p.evaluate(()=>step(46))
  }else{
    assert.ok(await p.evaluate(()=>helper.teleportedAt===game.time&&helper.lane===tower.lane))
    await capture('arrival')
  }
  await p.locator('#scoreMessage').waitFor({state:'hidden'})
  assert.ok(await p.evaluate(()=>game.units.every(m=>!m.teleportGuards)))
  assert.deepEqual(errors,[])
  console.log(width,height,name,cancel?'canceled':'arrived')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const args of [[1280,720,false],[740,320,true],[320,568,true],[390,844,false]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
