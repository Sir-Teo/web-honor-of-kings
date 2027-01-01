// Keep the same marked hero under the thumb while a committed dash
// changes the predicted landing and the first playable tick.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,hero,width,height,staff=false){
  const sword=hero==='Arthur'
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  // Wait for both streamed rigs when capturing the projected landing.
  if(staff||process.env.CAPTURE&&process.env.WEBGL!=='1')await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn')
      .replace(/const crosshair=!impact&&precisionPose.*$/m,
        '$&;window.leapRead=leap;window.footprint=areas?.[0]?.point')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,117,105,169,184],[${staff?'167,109,123,193':'193,109,123,167'},142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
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
        Object.assign(p,{x:${staff?46:sword?47:49},y:44,level:4,ranks:[1,1,1]})
        window.foe=Object.assign(g.heroes[5],{x:52,y:44,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(${staff}){
          Object.assign(foe,{x:51,empowered:g.time+4})
          g.attack(foe,g.add(0,'minion',{x:foe.x,y:foe.y+5.5},5000,1,1))
          if(!foe.staffDash||!g.lockHero(foe))throw Error('Missing marked staff lunge')
        }else if(!g.cast(foe,1,{x:0,y:1}))throw Error('Blade Tempest unavailable')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+hero+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(staff=>{
    step(staff?0:3)
    game.player.shotReady=game.time+4/30
  },staff)
  if(process.env.CAPTURE&&process.env.WEBGL!=='1')await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const ultimate=page.locator('.spell.s2')
  const {down,move,up}=await skillGesture(page,ultimate,true)
  const hint=async (label,expected,queued=false)=>{
    assert.ok(await page.evaluate(queued=>{
      step()
      return queued?leapRead?.target===foe:game.input.castTarget===foe
    },queued))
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
  if(staff){
    const label='staff-'+(sword?'seal':'fury'),expected=sword?/^Hit in .* · \d+ HP$/:/^Likely miss/
    const held=await hint(label,expected)
    const read=()=>page.evaluate(()=>({zone:footprint,feet:leapRead.end,center:leapRead.center}))
    const preview=await read()
    assert.deepEqual(preview.zone,preview.center)
    assert.ok(preview.center.y>44)
    await up()
    assert.equal(await hint(label+'-queued',expected,true),held)
    assert.deepEqual(await read(),preview)
    if(!sword&&width===320){
      const button=page.getByRole('button',{name:/^Cancel queued /}).and(page.locator('#cancelQueued'))
      assert.ok(await button.evaluate(el=>{
        const wheel=el.parentElement,icon=getComputedStyle(el,'::before')
        const r=el.getBoundingClientRect(),bounds=wheel.getBoundingClientRect()
        const cx=r.left+el.clientLeft+parseFloat(icon.left)+parseFloat(icon.width)/2
        const cy=r.top+el.clientTop+parseFloat(icon.top)+parseFloat(icon.height)/2
        return [-.4,0,.4].every(k=>document.elementFromPoint(cx+k*parseFloat(icon.width),cy)===el)&&
          wheel.classList.contains('rimIcon')&&parseFloat(icon.fontSize)>=20&&
          r.width===bounds.width&&r.height===bounds.height&&r.width>=48&&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
      }),'Keep the full accessible Cancel target while both poses cross it')
    }
    const result=await page.evaluate(n=>{
      step(n)
      const {x,y}=game.player
      return {feet:{x,y},hp:Math.ceil(foe.hp)}
    },sword?15:27)
    assert.deepEqual(result.feet,preview.feet)
    if(sword)assert.ok(held.endsWith(' · '+result.hp+' HP'))
    else assert.equal(result.hp,5000)
    assert.equal(await ultimate.getAttribute('data-landing-hint'),null)
    assert.deepEqual(errors,[])
    console.log(width,height,hero,'Staff lunge held and queued',held)
    await page.close()
    return
  }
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
    if(!process.argv[3]||process.argv[3]==='staff'){
      await check(browser,'Arthur',844,390,true)
      await check(browser,'Dian Wei',320,568,true)
      if(process.argv[3]==='staff')return
    }
    await check(browser,'Arthur',844,390)
    await check(browser,'Dian Wei',320,568)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
