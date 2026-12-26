// Real secondary contacts can release without a compatibility click. Keep
// one physical touch down across successive actions and test actual targets.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  const cdp=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function point(selector,id=2,fx=.5,fy=.5){
    const box=await p.locator(selector).boundingBox()
    assert.ok(box,selector)
    return {x:box.x+box.width*fx,y:box.y+box.height*fy,id}
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#play')
  await p.tap('.roster button:has-text("Arthur")')
  await p.tap('#commonPick')
  await p.tap('[data-common=teleport]')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      if(!window.g){
        window.g=this
        this.time=365
        this.bot=this.defend=()=>{}
        this.settings.autoAttack=this.settings.autoBuy=false
        this.settings.holdSkillInfo=false
        this.wave=Infinity
        Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],gold:1000})
      }
      tick.call(this,dt)
    }
  })
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.g?.time>365.2)
  const stick=await point('#stick',1)
  let thumb={...stick,x:stick.x+26}
  const tap=async selector=>{
    const next=typeof selector==='string'?await point(selector):selector
    await send('touchStart',thumb,next)
    await send('touchEnd',next)
  }
  const dragAway=async selector=>{
    const start=await point(selector),end={...start,x:start.x+24}
    await send('touchStart',thumb,start)
    await send('touchMove',thumb,end)
    await send('touchMove',thumb,start)
    await send('touchEnd',start)
  }
  await send('touchStart',stick)
  await send('touchMove',thumb)
  await p.waitForFunction(()=>g.input.move.x>.9)
  // A summon is a single-use command. Sliding off and back must not
  // consume it, and revealing the lane choices must not move effect slots.
  await p.evaluate(()=>{
    const end=g.time+60
    Object.assign(g.player,{azure:end,crimson:end,dewUntil:end,sharedDewUntil:end,guardUntil:end})
  })
  await p.waitForSelector('#buffs .azure')
  const effects=()=>p.locator('#buffs [data-effect]').evaluateAll(all=>all.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return [el.dataset.effect,x,y,width,height]
  }))
  const row=await effects()
  await p.evaluate(()=>g.player.summonUntil=g.time+60)
  await p.waitForSelector('#summon')
  assert.deepEqual(await effects(),row)
  if(width<height)assert.ok(await p.evaluate(()=>{
    const r=document.querySelector('#summon').getBoundingClientRect()
    return r.top>document.querySelector('#buffs').getBoundingClientRect().bottom&&
      r.left>=document.querySelector('#purchaseArea').getBoundingClientRect().right&&
      [...document.querySelectorAll('#summon button')].every(b=>{
        const box=b.getBoundingClientRect()
        return box.width>=40&&box.height>=40&&b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
      })
  }))
  await dragAway('#summon [data-lane="0"]')
  assert.ok(await p.evaluate(()=>g.player.summonUntil>g.time&&!g.paths[0]))
  await tap('#summon [data-lane="2"]')
  await p.waitForFunction(()=>g.paths[0]?.lane===2&&g.input.move.x>.9)
  await p.waitForSelector('#summon',{state:'hidden'})
  assert.deepEqual(await effects(),row)
  await tap('#expandMap')
  await p.waitForSelector('#signalMap canvas')
  assert.ok(await p.evaluate(()=>g.input.move.x>.9))
  // Map drags adjust the signal. Lift outside the map to cancel it.
  const center=await point('#signalMap canvas'),outside=await point('#signalMap header')
  await send('touchStart',thumb,center)
  await send('touchMove',thumb,outside)
  await send('touchEnd',outside)
  assert.equal(await p.evaluate(()=>!!g.call),false)
  await tap('[data-map-tab=route]')
  await tap('#signalMap canvas')
  await p.waitForFunction(()=>document.querySelector('#signalMap small')?.textContent==='Release movement controls first')
  assert.ok(await p.evaluate(()=>!g.call&&!g.input.order&&g.input.move.x>.9))
  await tap('[data-map-tab=signals]')
  await tap('#signalMap header button')
  assert.ok(await p.isHidden('#signalMap'))
  await tap('#expandMap')
  await tap('[data-call=gather]')
  thumb={...stick,x:stick.x-26}
  await send('touchMove',thumb)
  await p.waitForFunction(()=>g.input.move.x<-.9&&g.player.moving)
  const rally=await point('#signalMap canvas',2,.68,.39)
  await send('touchStart',thumb,await point('#signalMap canvas'))
  await send('touchMove',thumb,rally)
  await send('touchEnd',rally)
  assert.ok(await p.evaluate(()=>g.call?.type==='gather'&&Math.abs(g.call.x-68)<1&&Math.abs(g.call.y-39)<1))
  assert.ok(await p.isHidden('#signalMap'))
  assert.ok(await p.evaluate(()=>g.input.move.x<-.9))
  await tap('#common')
  await p.waitForSelector('#portalMap canvas')
  await tap('#portalMap .travelCancel')
  assert.ok(await p.isHidden('#portalMap'))
  await tap('#common')
  const tower=await p.evaluate(()=>{
    window.tower=g.defenses.find(d=>!d.team&&d.lane===2&&d.tier===2)
    return {x:tower.x,y:tower.y}
  })
  const destination=()=>point('#portalMap canvas',2,tower.x/100,tower.y/100)
  await tap(await destination())
  assert.match(await p.innerText('#portalMap b'),/joystick/)
  assert.ok(await p.evaluate(()=>!g.player.teleport&&!g.player.commonReady))
  thumb=stick
  await send('touchMove',thumb)
  await p.waitForFunction(()=>!g.input.move.x&&!g.input.move.y)
  await tap(await destination())
  await p.waitForFunction(()=>g.player.teleport?.v===tower)
  await tap('#common')
  assert.ok(await p.evaluate(()=>!g.player.teleport&&g.player.commonDuration===50))
  await p.evaluate(async()=>{
    const {considerSurrender}=await import('./surrender.js')
    g.score=[0,17]
    considerSurrender(g,0)
  })
  await p.waitForSelector('#vote.question')
  await dragAway('[data-vote=yes]')
  // Bots can cast their own votes while a slower frame processes the
  // gestures. The player's answer need not be the second ballot.
  assert.ok(await p.evaluate(()=>g.vote.answeredAt==null&&g.vote.ballots[0]===true))
  await tap('[data-vote=more]')
  await tap('[data-vote=auto]')
  assert.ok(await p.evaluate(()=>g.autoRejectVote&&g.vote.declined&&g.vote.ballots.includes(false)))
  await send('touchEnd')
  // Start the attack after dragging a skill. The captured wheel and its
  // release still belong to the original finger.
  await p.evaluate(()=>{
    const u=g.player
    Object.assign(g.heroes[5],{x:u.x+1.5,y:u.y,hp:20000,max:20000,revealed:999})
    u.next=u.busy=0
  })
  const skill=await point('.spell.s1',1),aim={...skill,x:skill.x-28}
  const attack=await point('#attack',2)
  await send('touchStart',skill)
  await send('touchMove',aim)
  await send('touchStart',aim,attack)
  await p.waitForFunction(()=>g.input.aiming&&g.input.attack&&g.player.lastStrike?.target===g.heroes[5])
  await send('touchEnd',attack)
  await p.waitForFunction(()=>g.input.aiming&&!g.input.attack)
  assert.ok(await p.isVisible('#skillWheel'))
  await send('touchEnd')
  await p.waitForFunction(()=>g.player.whirlUntil>g.time&&!g.input.aiming)
  await send('touchStart',stick)
  await dragAway('#shop')
  assert.ok(await p.isHidden('.equipment'))
  await tap('#shop')
  await p.waitForSelector('.equipment')
  await tap('.equipment nav button:has-text("Boots")')
  const boot='.goods button[data-buy]:has(img[src$="/1411.png"])'
  await dragAway(boot)
  assert.equal(await p.evaluate(()=>g.player.bag.length),0)
  // Replace the catalog between down and up. The replacement row can
  // occupy exactly the same pixels but has never received this press.
  const stale=await point(boot)
  await send('touchStart',thumb,stale)
  await p.locator(boot).evaluate(el=>{
    window.beforeRefresh=el
    g.player.preorder=1426
  })
  await p.waitForFunction(()=>!beforeRefresh.isConnected)
  await send('touchEnd',stale)
  assert.equal(await p.evaluate(()=>g.player.bag.length),0)
  await tap(boot)
  assert.equal(await p.evaluate(()=>g.player.bag.length),1)
  await tap('#resume')
  await send('touchEnd')
  assert.ok(await p.isHidden('dialog[open]'))
  assert.deepEqual(errors,[])
  console.log(width,height,'steering, Vanguard, signals, teleport, vote, simultaneous aim and attack, shop and drag cancellation OK')
  await p.close()
}

async function run(){
  const browser=await launchChrome()
  try{
    for(const [w,h] of [[740,320],[390,844],[320,568]])await check(browser,w,h)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
