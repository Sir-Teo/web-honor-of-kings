// Keep the same marked hero under the thumb while a committed dash
// changes the predicted landing and the first playable tick.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,hero,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  // Wait for both streamed rigs when capturing the projected landing.
  if(process.env.CAPTURE&&process.env.WEBGL!=='1')await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[193,109,123,167,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{
          while(n>6){frame(last+200);n-=6}
          nextHud=0
          frame(last+n*1000/tickRate)
        }
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoAttack:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1]})
        window.foe=Object.assign(g.heroes[5],{x:52,y:44,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(!g.cast(foe,1,{x:0,y:1}))throw Error('Blade Tempest unavailable')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+hero+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>{
    step(3)
    game.player.shotReady=game.time+4/30
  })
  if(process.env.CAPTURE&&process.env.WEBGL!=='1')await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const ultimate=page.locator('.spell.s2')
  const {down,move,up}=await skillGesture(page,ultimate,true)
  const hint=async (label,expected)=>{
    assert.ok(await page.evaluate(()=>{step();return game.input.castTarget===foe}))
    const text=await ultimate.getAttribute('data-landing-hint')
    assert.match(text,expected)
    assert.ok((await ultimate.getAttribute('aria-description')).includes(text))
    const caption=page.locator('#status span').first()
    assert.ok((await caption.textContent()).includes(text))
    assert.ok(await caption.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0
    }))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/leap-tempest-'+label+'-'+width+'.png'})
    return text
  }
  await down()
  await move(32)
  const sword=hero==='Arthur'
  await hint(sword?'interrupt':'miss',sword?/^Kaizer interrupts Excalibur$/:/^Likely miss/)
  await page.evaluate(sword=>{
    if(sword)game.player.indomitable=game.time+1
    else game.player.shotReady=game.time+12/30
  },sword)
  const hit=await hint('hit',/^Hit in .* · \d+ HP$/)
  await up()
  assert.ok(await page.evaluate(()=>!!game.input.bufferedSkill))
  const remaining=await page.evaluate(n=>{step(n);return Math.ceil(foe.hp)},sword?15:30)
  assert.ok(hit.endsWith(' · '+remaining+' HP'),hit+' vs '+remaining)
  assert.equal(await ultimate.getAttribute('data-landing-hint'),null)
  assert.deepEqual(errors,[])
  console.log(width,height,hero,'Blade Tempest preview and queued damage passed',hit)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:process.env.WEBGL!=='1'})
  try{
    await check(browser,'Arthur',844,390)
    await check(browser,'Dian Wei',320,568)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
