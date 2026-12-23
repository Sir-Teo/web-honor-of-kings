// A browser can deliver a combat gesture to the field after a control
// moves or an expanded hit region takes a press from the field.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.addInitScript(()=>{
    window.addEventListener('pointerdown',e=>{
      if(e.target.closest('#attack'))window.attackId=e.pointerId
    },true)
  })
  await sendTouch.redirect(p,'#attack,.aux,.spell')
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.settings,{autoAttack:false,slideAttack:true,holdSkillInfo:false,touchCast:'release'})
        const hero=g.heroes[5]
        Object.assign(hero,{x:55,y:50,revealed:100})
        const creep=g.add(1,'minion',{x:51,y:49},4000,10,2)
        Object.assign(creep,{skin:'warrior1',stun:100})
        window.prepare=([preciseAttack,precisionCast])=>{
          Object.assign(g.settings,{preciseAttack,precisionCast})
          syncButtons()
          Object.assign(p,{x:50,y:50,next:g.time+.18,busy:0,lastStrike:null,ranks:[1,1,1]})
          g.lockHero(hero)
        }
        window.advance=n=>{
          frame(last+n*1000/tickRate)
          return {mode:g.input.attackMode,held:attackPointers.size,precise:precision.active,
            moving:g.input.move.x<0,wheel:!document.querySelector('#skillWheel').hidden,
            aiming:aimOwner!=null,cast:p.cd[1]>g.time,hit:p.lastStrike?.target.kind,
            reserved:g.input.bufferedAttack?.target.kind}
        }
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#play')
  await p.tap('.roster button:has-text("Hou Yi")')
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.advance)
  const send=await sendTouch(p)
  const prepare=(mode='off',cast='tap')=>p.evaluate(args=>prepare(args),[mode,cast])
  const step=n=>p.evaluate(n=>advance(n),n)
  async function point(sel,id=2){
    const b=await p.locator(sel).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await point('#stick',1),left={...stick,x:stick.x-32}
  const basic=await point('#attack'),minion=await point('#lastHit')
  async function drag(thumb){
    await p.evaluate(()=>window.forwarded=null)
    await send('touchMove',left,thumb)
    await p.waitForFunction(()=>window.forwarded==='pointermove')
  }
  await prepare()
  await send('touchStart',stick)
  await send('touchMove',left)
  await send('touchStart',left,basic)
  assert.equal((await step(1)).reserved,'hero')
  await drag(minion)
  assert.equal((await step(1)).reserved,'minion')
  await send('touchEnd',minion)
  const swing=await step(6)
  assert.ok(swing.moving&&!swing.mode&&!swing.held)
  assert.equal(swing.hit,'minion')
  await step(8)
  await step(8)

  // A completed precision tap must fire exactly once. A canceled
  // precision hold must discard the reserved shot and its aim wheel.
  await prepare('precise','lift')
  await send('touchStart',left,basic)
  await send('touchEnd',basic)
  const tapped=await step(1)
  assert.ok(!tapped.precise&&tapped.moving)
  assert.equal(tapped.reserved,'hero')
  assert.equal((await step(6)).hit,'hero')
  await step(8)
  await step(8)
  await prepare('fan','tap')
  await send('touchStart',left,basic)
  assert.equal((await step(1)).reserved,'hero')
  await drag({...basic,x:basic.x-36})
  assert.ok((await step(1)).wheel)
  await send('touchCancel')
  const canceled=await step(6)
  assert.ok(!canceled.wheel&&!canceled.precise&&!canceled.hit&&!canceled.moving&&!canceled.mode)
  await prepare()
  const skill=await point('.spell.s1')
  await send('touchStart',skill)
  assert.ok((await step(1)).aiming)
  await send('touchCancel')
  const stopped=await step(1)
  assert.ok(!stopped.aiming&&!stopped.wheel&&!stopped.cast)

  // Lose capture on just the attack finger. Steering and skill aiming
  // must continue, and the later physical lift cannot restart Attack.
  const third={...basic,id:3},aim={...skill,x:skill.x-36}
  await send('touchStart',stick)
  await send('touchMove',left)
  await send('touchStart',left,skill)
  await drag(aim)
  const aiming=await step(1)
  assert.ok(aiming.wheel&&aiming.aiming&&aiming.moving)
  await send('touchStart',left,aim,third)
  assert.equal((await step(1)).held,1)
  await p.evaluate(()=>document.querySelector('#overlay').dispatchEvent(new PointerEvent('lostpointercapture',{
    pointerId:window.attackId,pointerType:'touch',bubbles:true
  })))
  const lost=await step(1)
  assert.ok(!lost.held&&!lost.mode&&!lost.reserved&&lost.wheel&&lost.aiming&&lost.moving)
  await send('touchEnd',third)
  await send('touchEnd',aim)
  const released=await step(5)
  assert.ok(!released.wheel&&!released.aiming&&released.cast&&released.moving&&!released.hit)
  await send('touchEnd')
  assert.ok(!(await step(1)).moving)
  assert.deepEqual(errors,[])
  console.log(width,height,'field delivery preserves steering, attack slides, precision taps and cancellation')
  await p.close()
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,844,390)
    await check(browser,390,844)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
