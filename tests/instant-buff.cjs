const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const {observeBars}=require('./bar-anchors.cjs')
const gesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height,hero,slot){
  const touch=width<1000,checkDial=width===320&&hero==='Consort Yu'
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  if(checkDial)await observeBars(p)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(webgl?45000:18000)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.stepBuff){
        ${require('./virtual-input.cjs')}
        // Bar contacts expire against performance.now(). Keep the paint
        // and pointer clocks together even on a slow WebGL first frame.
        if(${checkDial})performance.now=()=>last
        window.game=g
        g.bot=g.defend=()=>{}
        g.sample=()=>false
        g.wave=Infinity
        g.time=60
        Object.assign(g.settings,{autoAttack:false,autoBuy:false,quickCast:false,clickCast:false,touchCast:'release',holdSkillInfo:false})
        Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4,points:0})
        window.foe=Object.assign(g.heroes[5],{x:56,y:50,revealed:300,hp:30000,max:30000})
        window.stepBuff=n=>{
          while(n>6){frame(last+200);n-=6}
          frame(last+n*1000/tickRate)
        }
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const attack=()=>touch?press('#attack'):p.keyboard.press('Space')
  const step=n=>p.evaluate(n=>{
    stepBuff(n)
    const u=game.player,b=document.querySelector('#attack')
    return {name:b.getAttribute('aria-label'),phase:b.dataset.attackTiming,
      due:Math.ceil((u.next-game.time-1e-8)*30),armed:b.classList.contains('empowered'),
      shots:game.shots.filter(s=>s.u===u).map(s=>[s.v===foe,!!s.dryad,!!s.volley]),
      queued:game.input.bufferedAttack?.target===foe,start:u.attackAt,now:game.time,
      buff:u.multi>game.time||u.winds>game.time||u.flux?.until>game.time}
  },n)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4296/')
    if(checkDial){
      await press('#settings')
      await press('[aria-controls=optionsAttack]')
      await press('[name=tapHealthBars]')
      await press('.settings .gold')
    }
    await press('#play')
    await press('.roster button:has-text("'+hero+'")')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.stepBuff)
    assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await step(2)
    const skill=touch?await gesture(p,p.locator('.spell.s'+slot),true):
      {down:()=>p.keyboard.down(slot?'e':'q'),up:()=>p.keyboard.up(slot?'e':'q')}
    await attack()
    const first=await step(1)
    assert.equal(first.phase,'windup')
    assert.deepEqual(first.shots,[[true,false,false]])
    await skill.down()
    await step(0)
    await skill.up()
    const active=await step(1)
    assert.ok(active.buff,JSON.stringify(active))
    assert.equal(active.start,first.start)
    assert.deepEqual(active.shots,first.shots)
    assert.equal(active.due,first.due-1)
    assert.equal(active.phase,'windup')
    if(hero==='Consort Yu'){
      assert.equal(active.name,'Attack · Extra bolt')
      assert.ok(active.armed)
      assert.equal(await p.locator('[data-effect="nextBolt"] img').getAttribute('src'),'assets/skills/174-passive.png')
      assert.equal(await p.locator('[data-effect="winds"] img').getAttribute('src'),'assets/skills/174-1.png')
    }
    if(hero==='Hou Yi')assert.equal(active.name,'Attack · Arrow Volley')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/instant-'+width+'-'+hero.replaceAll(' ','')+'.png'})
    if(checkDial){
      // A nearby enemy's dial must clear the stat icon and stay tappable
      // when the first tap opens the selected HP readout.
      const {x,y,width:w}=await p.evaluate(()=>bars.get(foe))
      assert.ok(w<69)
      for(const locked of [true,false]){
        await p.touchscreen.tap(x-w*.64,y)
        await step(0)
        assert.equal(await p.evaluate(()=>game.input.lock?.source==='bar'&&game.input.lock.target===foe),locked)
      }
    }
    // Re-arm the skill and use it on a reserved tap during the same cooldown.
    await p.evaluate(i=>{
      const u=game.player
      u.cd[i]=0
      u.multi=u.nextBolt=u.winds=0
      u.flux=null
    },slot)
    await step(active.due-5)
    await attack()
    const tap=await step(1)
    assert.ok(tap.queued,JSON.stringify(tap))
    await skill.down()
    const held=await step(1)
    assert.equal(held.phase,'queued',JSON.stringify(held))
    await skill.up()
    const ready=await step(1)
    assert.ok(ready.buff&&ready.queued,JSON.stringify(ready))
    await p.evaluate(()=>game.settings.autoAttack=true)
    const fired=await step(ready.due)
    assert.equal(fired.start,fired.now)
    assert.equal(fired.queued,false)
    assert.equal(fired.shots.length,hero==='Consort Yu'?2:1)
    assert.ok(fired.shots.every(([same])=>same))
    if(hero==='Consort Yu'){
      assert.ok(fired.shots.some(([,extra])=>extra))
      assert.equal(fired.name,'Attack')
      assert.equal(fired.armed,false)
    }
    if(hero==='Hou Yi')assert.ok(fired.shots[0][2])
    await p.evaluate(i=>game.player.cd[i]=0,slot)
    await step(fired.due-4)
    await skill.down()
    const follow=await step(4)
    assert.ok(await p.evaluate(()=>!!(game.input.aiming||game.input.preview)))
    assert.equal(follow.start,follow.now)
    assert.ok(follow.shots.some(([same])=>same))
    await skill.up()
    assert.deepEqual(errors,[])
    console.log(hero,width,height,webgl?'WebGL':'Canvas',active.name,'windup, held buff, queued attack and auto follow-up passed')
  }finally{await p.close()}
}

async function main(){
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [w,h] of [[320,568],[844,390],[1280,720]])
      for(const [hero,slot] of [['Consort Yu',1],['Hou Yi',0],['Sun Bin',1]])
        await check(browser,w,h,hero,slot)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
