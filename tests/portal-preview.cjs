const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,spell){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(13000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name.startsWith('webgl')?null:get.call(this,name,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const map=p.locator('#portalMap canvas')
  const expect=async(lane,name)=>{
    await p.waitForFunction(([lane,name])=>document.querySelector('.travelLane').textContent===lane&&
      document.querySelector('.travelTarget strong').textContent===name,[lane,name])
  }
  await p.goto(url)
  await press('#play')
  await press('.roster button:has-text("Arthur")')
  await press('#commonPick')
  await press('[data-common=teleport]')
  // Stage the same mid wave outside tower range in both render paths.
  // Advance full simulation ticks between input events to inspect the
  // moving estimate, including the final frame before arrival.
  await p.evaluate(async spell=>{
    const {Match}=await import('./game.js')
    const {deployWave}=await import('./waves.js')
    const tick=Match.prototype.tick
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.arrivals=[]
    c.fillText=function(label,...args){
      if(label.startsWith?.('Arrival · '))arrivals.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(image,...args){
      if(image.src?.endsWith('map-exit-lit.png')){
        if(this.canvas.closest('#portalMap'))window.pin=args
        if(this.canvas.id==='mini'&&args[2]<20)window.trail=true
      }
      return drawImage.call(this,image,...args)
    }
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
      this.time=300
      this.wave=Infinity
      this.defend=()=>{}
      this.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(this,u,dt)}
      deployWave(this,0,1)
      window.troop=this.units.find(m=>m.kind==='minion')
      step(400)
      if(!spell){
        Object.assign(this.player,this.sprite.spawn)
        this.sprite.hp=0
        this.sprite.deadUntil=this.time+50
        this.portal.open=true
        this.portal.owner=this.player
      }
    }
  },spell)
  await press('.confirm button')
  await p.waitForSelector('#score time')
  await press(spell?'#common':'#portal')
  await map.waitFor()
  await press('.travelNav [data-dir="1"]')
  await expect('Mid Lane','High ground tower')
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/portal-'+state+'-'+width+'.jpg'})
  }
  // The ring stays selectable even if a cannon could destroy the
  // tower. Teleport itself protects the same destination.
  await p.evaluate(()=>{
    const d=game.defenses.find(d=>!d.team&&d.lane===1&&d.tier===3)
    window.gunner=game.add(1,'minion',{x:d.x+4,y:d.y},2000,9999,6)
    Object.assign(gunner,{skin:'cannon1',lane:1,speed:3.5})
    game.attack(gunner,d)
  })
  for(let n=0;n<2;n++)await press('.travelNav [data-dir="1"]')
  await expect('Mid Lane','Outer tower')
  if(spell){
    assert.equal(await p.locator('.travelHp[data-damage]').count(),0)
    assert.equal(await p.locator('#portalMap b[data-loss]').count(),0)
  }else{
    // 9,999 attack leaves 0.75 HP after armor. One more point
    // changes the same visible cannon shot into a lethal hit.
    await p.waitForFunction(()=>document.querySelector('.travelHp')?.textContent==='7500 → 1 HP')
    assert.equal(await p.locator('#portalMap b[data-loss]').count(),0)
    await p.evaluate(()=>{gunner.windup.damage=10000;step(1)})
    await p.waitForSelector('#portalMap b[data-loss]')
    assert.equal(await p.innerText('.travelRisk'),'Tower may fall before arrival')
    assert.match(await p.innerText('.travelHp'),/→ 0 HP$/)
    assert.ok(await p.isEnabled('.travelGo'))
    await capture('siege')
  }
  await p.evaluate(()=>{
    game.shots.splice(game.shots.indexOf(gunner.windup),1)
    game.units.splice(game.units.indexOf(gunner),1)
  })
  await press('.travelNav [data-dir="1"]')
  await expect('Mid Lane','Melee minion')
  await p.waitForFunction(()=>window.pin)
  await capture('march')
  if(width===390&&!spell){
    // A fresh arrow should select the next Mid minion, never send a
    // held confirmation to a different lane after its target falls.
    const go=await gesture(p,p.locator('.travelGo'),touch)
    await go.down()
    await p.evaluate(()=>{window.oldHp=troop.hp;troop.hp=0})
    await expect('Mid Lane','Target lost')
    assert.ok(await p.isDisabled('.travelGo'))
    await go.up()
    await capture('lost')
    await press('.travelNav [data-dir="1"]')
    await p.waitForSelector('.travelGo:enabled')
    assert.equal(await p.innerText('.travelLane'),'Mid Lane')
    assert.match(await p.innerText('.travelTarget strong'),/minion/i)
    assert.ok(await p.evaluate(()=>!game.portal.channel))
    // Restore the original wave for the flight and landing checks.
    await p.evaluate(()=>{troop.hp=oldHp})
    await press('.travelNav [data-dir="-1"]')
    await expect('Mid Lane','Melee minion')
  }
  if(spell)assert.doesNotMatch(await p.innerText('.travelRisk'),/Tower range/)
  // The shared portal cannot guard a minion against a committed shot.
  // The spell can, even before the player confirms the selection.
  const fire=lane=>p.evaluate(lane=>{
    window.pin=null
    window.trail=false
    window.arrivals=[]
    if(lane){
      const archer=game.add(1,'minion',{x:troop.x+4,y:troop.y},2000,9999,6)
      Object.assign(archer,{lane:1,skin:'archer1',speed:3.5})
      game.attack(archer,troop)
      window.bolt=archer.windup
    }else{
      const u=game.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
      window.bolt={u,v:troop,x:troop.x+3,y:troop.y,life:troop.life,damage:9999,speed:15,flyAt:game.time+.3}
      game.shots.push(bolt)
    }
    step(1)
  },lane)
  // Two ticks to contact. A visible released basic can break a shared
  // portal, while a Teleport cast now would still guard this minion.
  await p.evaluate(()=>{
    window.pin=null
    const u=game.heroes.find(h=>h.team&&h.hero.ranged)
    window.arrow={u,v:troop,x:troop.x+2.5,y:troop.y,life:troop.life,damage:troop.hp*.8,
      speed:18,hitRadius:1,handX:0,handY:0,travel:0}
    game.shots.push(arrow)
    step(1)
  })
  if(!spell){
    await p.waitForSelector('.travelHp[data-damage]')
    assert.ok(await p.evaluate(()=>{
      const hp=document.querySelector('.travelHp')
      const bar=document.querySelector('.travelBar'),rect=el=>el.getBoundingClientRect()
      const cyan=rect(bar.querySelector('i')),loss=rect(bar.querySelector('em'))
      return hp.textContent.includes(' → ')&&hp.title.includes('expected at arrival')&&
        Number.parseInt(hp.textContent)===Math.ceil(troop.hp)&&
        cyan.width>0&&loss.width>0&&Math.abs(cyan.right-loss.left)<1&&
        Math.abs(cyan.width+loss.width-rect(bar).width*troop.hp/troop.max)<1&&
        rect(hp).right<=rect(document.querySelector('.travelTarget')).right
    }),'Projected loss is adjacent to the surviving HP and inside the target card')
    assert.equal(await p.innerText('.travelState'),'Under attack')
    await capture('health')
    await p.evaluate(()=>{game.settings.shotWarnings=false})
    await p.waitForFunction(()=>!document.querySelector('.travelHp[data-damage]')&&
      document.querySelector('.travelBar em').getBoundingClientRect().width===0)
    await p.evaluate(()=>{arrow.damage=9999;game.settings.shotWarnings=true;window.pin=null})
    await p.waitForFunction(()=>document.querySelector('#portalMap b')?.textContent==='Lethal hit in 0.07s')
    assert.match(await p.innerText('.travelHp'),/→ 0 HP$/)
    assert.equal(await p.innerText('.travelRisk'),'Minion may fall before arrival')
    assert.ok(await p.evaluate(()=>!window.pin))
    assert.equal(await p.innerText('.travelState'),'Under attack')
    await capture('arrow')
    // The arrow alone now leaves the minion alive. Its equipment
    // damage belongs to the following tick, extending the countdown.
    await p.evaluate(async()=>{
      const {defenseMultiplier}=await import('./mitigation.js')
      const {adjustedDamage}=await import('./strikes.js')
      window.loadout={weapons:arrow.u.weapons,jungle:arrow.u.jungle}
      arrow.u.weapons=new Set([1128])
      arrow.u.jungle=false
      const factor=defenseMultiplier(arrow.u,troop,game.time,false,false)
      arrow.damage=(troop.hp-10)/(factor*adjustedDamage(game,arrow.u,troop,1))
      game.settings.shotWarnings=false
    })
    await p.waitForFunction(()=>!document.querySelector('.travelHp[data-damage]'))
    await p.evaluate(()=>{game.settings.shotWarnings=true})
    await p.waitForFunction(()=>document.querySelector('#portalMap b')?.textContent==='Lethal hit in 0.10s')
    assert.match(await p.innerText('.travelHp'),/→ 0 HP$/)
    assert.equal(await p.innerText('.travelRisk'),'Minion may fall before arrival')
    assert.equal(await p.innerText('.travelState'),'Under attack')
    await capture('frostbite')
    await p.evaluate(()=>{Object.assign(arrow.u,loadout)})
  }else{
    await p.waitForFunction(()=>window.pin)
    assert.equal(await p.locator('.travelHp[data-damage]').count(),0)
    assert.equal(await p.locator('#portalMap b[data-loss]').count(),0)
  }
  await p.evaluate(()=>game.shots.splice(game.shots.indexOf(arrow),1))
  if(!spell){
    await p.evaluate(()=>{
      window.savedHP=troop.hp
      troop.hp=20
      troop.burn={owner:arrow.u,next:game.time+16/30,left:1}
      step(1)
    })
    await p.waitForFunction(()=>document.querySelector('#portalMap b')?.textContent==='Lethal burn in 0.5s')
    assert.equal(await p.innerText('.travelHp'),'20 → 0 HP')
    assert.equal(await p.innerText('.travelState'),'Under attack')
    await capture('burn')
    await p.evaluate(()=>{troop.burn=null;troop.hp=savedHP})
  }
  await fire(true)
  if(!spell){
    await p.waitForFunction(()=>document.querySelector('#portalMap b[data-loss]')?.textContent.startsWith('Lethal hit in '))
    assert.equal(await p.innerText('.travelRisk'),'Minion may fall before arrival')
    assert.ok(await p.evaluate(()=>!window.pin&&!document.querySelector('.travelGo').disabled))
    await capture('loss')
  }else{
    // Teleport protects the target. It stops to fight the archer so
    // close to its current position that a second pin would overlap.
    await p.waitForFunction(()=>document.querySelector('#portalMap b')?.textContent==='Estimated landing in 2s')
    assert.equal(await p.locator('#portalMap b[data-loss]').count(),0)
    assert.ok(!await p.evaluate(()=>window.pin))
  }
  // The same minion keeps its confirmation while its landing point and
  // risk estimate change under a stationary finger.
  const confirm=await gesture(p,p.locator('.travelGo'),touch)
  await confirm.down()
  await p.evaluate(()=>{window.pin=null;bolt.u.hp=0;step(48)})
  await p.waitForFunction(()=>window.pin&&document.querySelector('.travelRisk').textContent.includes('Tower range'))
  await capture('tower')
  assert.ok(await p.evaluate(()=>game.defenses.every(d=>!d.team||Math.hypot(d.x-troop.x,d.y-troop.y)>d.range)))
  const [x,y,w,h]=await p.evaluate(()=>window.pin)
  const panel=await p.locator('.travelPanel').boundingBox()
  assert.ok(panel.y>=-1&&panel.y+panel.height<=height+1)
  await confirm.up()
  await map.waitFor({state:'hidden'})
  assert.ok(await p.evaluate(()=>game.player.teleport?.v===troop||game.portal.channel?.v===troop))
  await fire(false)
  if(!spell){
    const status=p.locator('#status > span[data-travel="danger"]')
    await status.waitFor()
    assert.match(await status.innerText(),/Minion falls in /)
    assert.ok(await p.evaluate(()=>!window.trail&&!arrivals.length))
    const box=await status.boundingBox()
    assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height)
    await capture('danger')
  }
  await p.evaluate(()=>{game.shots.splice(game.shots.indexOf(bolt),1);step(5)})
  await p.waitForFunction(()=>window.trail&&arrivals.includes('Arrival · Tower range'))
  await capture('channel')
  await p.evaluate(spell=>step(spell?54:84),spell)
  const position=await p.evaluate(()=>[game.player.x,game.player.y,game.player.teleportedAt])
  assert.ok(position[2]>0)
  assert.ok(Math.hypot(position[0]-(x+w/2)/4.8,position[1]-(y+h/2)/4.8)<1e-6,JSON.stringify({position,x,y}))
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',spell?'Teleport':'Lane portal','projected march, tower risk, channel and landing passed')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const args of [[1280,720,true],[390,844,false],[740,320,false],[320,568,true]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
