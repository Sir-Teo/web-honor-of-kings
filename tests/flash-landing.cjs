const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height,mode=''){
  const charge=mode==='charge',vault=mode==='vault',intercept=mode==='tempest'||charge||vault
  const echoCharge=mode==='echocharge',echo=mode==='echo'||echoCharge
  const judgment=mode==='judgment'
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(webgl?45000:15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  if(echo&&!webgl){
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function clearBars(){','$& window.bars=targets')
      await route.fulfill({response,body})
    })
    await p.route('**/combat-text.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('ctx.save()\n    const size=Math.max(14',
        'window.numbers=[]; $&').replace('if(!box)continue','if(!box)continue; window.numbers.push(occupied.at(-1))')
      await route.fulfill({response,body})
    })
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  // Keep a dashing ally and an enemy Hou Yi or Devara in the draft.
  // Freeze the same in-flight shot while comparing different landings.
  await p.evaluate(seed=>{window.rand=Math.random;Math.random=()=>seed},judgment||charge||echoCharge||vault?.30:mode?.32:.24)
  await press('#play')
  if(mode)await press('.roster button:has-text("Consort Yu")')
  if(echo||judgment||vault){
    await press('.ally:nth-of-type(2)')
    await press(vault?'[data-side="0"][data-lane="Jungle"]':'[data-side="1"][data-lane="Clash Lane"]')
    await press(vault?'#botHeroes button:has-text("Wukong")':'#botHeroes button:has-text("Devara")')
    await press('#applyTeams')
  }
  await p.waitForSelector('.confirm button')
  await p.evaluate(async ({echo,judgment,echoCharge})=>{
    Math.random=window.rand
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      this.time=80
      this.bot=this.defend=this.playerActions=()=>{}
      this.wave=Infinity
      this.settings.holdSkillInfo=false
      window.me=this.player
      Object.assign(me,{x:50,y:50,common:'flash'})
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
      if(judgment){
        const devara=this.heroes.find(h=>h.team&&h.hero.id===537)
        const arthur=this.heroes.find(h=>!h.team&&h.hero.id===166)
        Object.assign(me,{x:51,y:50})
        Object.assign(arthur,{x:49.4,y:50,nextShop:Infinity})
        Object.assign(devara,{x:44,y:50,revealed:100,ranks:[1,1,1],nextShop:Infinity})
        if(!this.cast(devara,1,{x:1,y:0}))throw Error('Judgment cast failed')
        step(1)
        window.orb=this.judgments[0]
        arthur.charge=this.time+4
        this.attack(arthur,this.add(1,'minion',{x:49.4,y:54},5000,0,1))
        if(!arthur.chargeDash||orb.center||orb.drawing)throw Error('Missing charge or orb')
        window.hp=me.hp
        return
      }
      if(echo){
        window.blade=this.heroes.find(h=>!h.team&&h.hero.id===(echoCharge?166:193))
        const devara=this.heroes.find(h=>h.team&&h.hero.id===537)
        me.y=51.5
        Object.assign(blade,{x:49,y:50,nextShop:Infinity})
        Object.assign(devara,{x:43,y:50,revealed:100,baseSpeed:0,legacyUntil:100,nextShop:Infinity})
        this.attack(devara,blade)
        step(8)
        if(echoCharge){
          blade.charge=this.time+4
          this.attack(blade,this.add(1,'minion',{x:49,y:54},5000,0,1))
        }else{
          blade.empowered=this.time+4
          this.player=blade
          this.attack(blade,null,{x:0,y:1})
          this.player=me
        }
        if(!(blade.tempestDash||blade.chargeDash)||!this.shots[0]?.thunder)throw Error('Missing dash or bolt')
        window.hp=me.hp
        return
      }
      window.caster=this.heroes.find(h=>h.team===1&&h.hero.id===169)
      Object.assign(caster,{x:50,y:30,hiddenUntil:100,ranks:[1,1,1]})
      if(!this.cast(caster,2,{x:0,y:1}))throw Error('Cast failed')
      const shot=this.sunArrows[0]
      step(9)
      for(let i=0;i<25&&shot.y<40;i++)step(1)
      window.hp=me.hp
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,clearRect}=c
    window.labels=[]
    c.clearRect=function(...args){
      if(this.canvas.id==='overlay')labels.length=0
      return clearRect.apply(this,args)
    }
    c.fillText=function(text,x,y,...args){
      if(this.canvas.id==='overlay'&&/^Arrow splash · /.test(text))window.splash=text
      if(this.canvas.id==='overlay'&&/^(Clears arrow|In arrow path|Clears Judgment|In Judgment|In melee reach|Clears melee|Clears Echo|In Echo chain|In Echo landing)/.test(text))
        labels.push({text,x,y,half:this.measureText(text).width/2})
      return fillText.call(this,text,x,y,...args)
    }
  },{echo,judgment,echoCharge})
  await press('.confirm button')
  await p.waitForFunction(()=>window.hp&&(!window.caster||game.concealed(caster,0)))
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  const button=p.locator('#common')
  const {down,move,up}=await skillGesture(p,button,touch)
  const cleared=()=>p.waitForFunction(()=>{
    const b=document.querySelector('#common')
    return !b.dataset.landing&&!b.dataset.landingHint&&!/arrow|melee|echo|judgment/i.test(b.getAttribute('aria-description'))&&!labels.length
  })
  async function checkAim(state){
    await p.waitForFunction(state=>document.querySelector('#common').dataset.landing===state&&labels.length>0,state)
    const {text,x,y,half}=await p.evaluate(()=>labels.at(-1))
    if(judgment)assert.equal(text,state==='clear'?'Clears Judgment':'In Judgment · 0.3s')
    else if(echo)assert.equal(text,state==='clear'?'Clears Echo':mode==='rise'?'In Echo landing · 0.3s':
      echoCharge?'In Echo chain · 0.23s':'In Echo chain · 0.3s')
    else assert.match(text,state==='clear'?/^Clears arrow$/:/^In arrow path · \d\.\d{1,2}s$/)
    assert.ok(x>=half&&x<=width-half&&y>6&&y<=height-6)
    if(mode==='rise'&&!webgl)assert.ok(await p.evaluate(({x,y,half})=>{
      const enemy=bars.find(b=>b.u.hero?.id===537&&b.u.team!==me.team)
      const self=bars.find(b=>b.u===me)
      return enemy.right<self.left&&numbers.length>=3&&numbers.every(n=>
        Math.abs(n.x-x)>half+5+n.width/2||Math.abs(n.y-y)>9+n.height/2)
    },{x,y,half}),'Cast timer, player dial, incoming hits and Echo landing label stay separate')
    if(!echo&&!judgment&&state==='danger'){
      if(intercept)assert.equal(text,'In arrow path · 0.4s')
      else assert.ok(y<height*.36,'Keep the upward landing warning above the hero')
    }
    assert.ok((await button.getAttribute('aria-description')).includes(text))
    assert.equal(await button.evaluate(el=>getComputedStyle(el).borderTopColor),
      state==='clear'?'rgb(120, 255, 217)':'rgb(255, 137, 113)')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-landing-'+(mode?mode+'-':'')+state+'-'+width+(webgl?'-3d':'')+'.png'})
  }
  if(echo){
    // Flash away from the approaching primary, then back into the
    // chain. Its dash carries the incoming bolt past its old ETA.
    await down()
    await move(0,-42)
    await checkAim('clear')
    await move(0,42)
    await checkAim('danger')
    await up()
    await p.waitForSelector('#common.cool')
    await cleared()
    await p.evaluate(n=>step(n),echoCharge?6:7)
    assert.ok(await p.evaluate(()=>me.y>55&&me.hp===hp&&blade.hp===blade.max))
    await p.evaluate(()=>step(1))
    assert.ok(await p.evaluate(()=>me.hp<hp&&blade.hp<blade.max))
    if(echoCharge){
      assert.deepEqual(errors,[])
      console.log(width,height,'Flash and Echo through a charging ally')
      return p.close()
    }
    // After the final bolt only the landing disc remains. Drag out,
    // then Flash back in and compare the warning to the damage tick.
    mode='rise'
    await p.evaluate(()=>{
      const devara=game.heroes.find(h=>h.team&&h.hero.id===537)
      Object.assign(me,{x:50,y:50,commonReady:0})
      Object.assign(devara,{x:44,y:50,ranks:[1,1,1]})
      if(!game.cast(devara,2,{x:1,y:0}))throw Error('Missing Echo cast')
      step(37)
      window.hp=me.hp
    })
    await p.waitForSelector('#common:not(.cool)')
    await down()
    await move(42)
    await checkAim('clear')
    await move(-42)
    await checkAim('danger')
    await up()
    await p.waitForSelector('#common.cool')
    await cleared()
    await p.evaluate(()=>step(7))
    assert.ok(await p.evaluate(()=>me.x<47&&me.hp===hp))
    await p.evaluate(()=>step(1))
    assert.ok(await p.evaluate(()=>me.hp<hp))
    assert.deepEqual(errors,[])
    console.log(width,height,'Flash through Echo chain and landing passed')
    await p.close()
    return
  }
  if(judgment){
    // Arthur is still in the lane but his charged strike vacates it
    // before the expanded search reaches him. Flash can take the earlier hit.
    await down()
    await move(-42)
    await checkAim('danger')
    await move(0,42)
    await checkAim('clear')
    await up()
    await p.waitForSelector('#common.cool')
    await cleared()
    await p.evaluate(()=>step(14))
    assert.ok(await p.evaluate(()=>me.hp===hp&&me.y>53&&orb.detonate===80.5&&!game.judgments.length))
    assert.deepEqual(errors,[])
    console.log(width,height,'Flash clears Judgment after Arthur leaves the firing lane')
    return p.close()
  }
  if(intercept){
    // Neither teammate starts in the arrow path. The dash carries
    // the ally into the arrow, putting Consort Yu in splash range.
    assert.ok(await p.evaluate(({charge,vault})=>{
      window.blade=game.heroes.find(h=>!h.team&&h.hero.id===(vault?167:charge?166:193))
      Object.assign(me,{x:47,y:48})
      Object.assign(blade,{x:charge||vault?46.1:45.6,y:50,ranks:[1,1,1]})
      if(vault)game.add(1,'minion',{x:47.8,y:50},5000,0,1).skin='warrior1'
      if(!charge)return game.cast(blade,1,{x:1,y:0})
      blade.charge=game.time+4
      game.attack(blade,game.add(1,'minion',{x:50.1,y:50},5000,1,1))
      return !!blade.chargeDash
    },{charge,vault}))
    await p.waitForFunction(()=>window.splash==='Arrow splash · 0.5s')
    await down()
    await move(42)
    await checkAim('danger')
    await move(-42)
    await checkAim('clear')
    await up()
    await p.waitForSelector('#common.cool')
    await p.evaluate(()=>step(13))
    assert.ok(await p.evaluate(()=>me.hp===hp&&blade.hp===blade.max))
    if(vault)assert.ok(await p.evaluate(()=>!!blade.leap))
    await p.evaluate(()=>step(1))
    assert.ok(await p.evaluate(()=>me.hp===hp&&blade.hp<blade.max&&blade.stun>game.time&&!game.sunArrows.length))
    assert.deepEqual(errors,[])
    console.log(width,height,vault?'Furious Advance':charge?'Arthur charge':'Blade Tempest','intercept, splash warning and Flash escape passed')
    await p.close()
    return
  }
  await down()
  await move(42)
  await checkAim('clear')
  await move(0,-42)
  await checkAim('danger')
  await p.evaluate(()=>game.settings.shotWarnings=false)
  await cleared()
  await p.evaluate(()=>game.settings.shotWarnings=true)
  await checkAim('danger')
  await move(-42)
  await checkAim('clear')
  await up()
  await cleared()
  await p.waitForSelector('#common.cool')
  assert.ok(await p.evaluate(()=>me.x<48&&me.commonReady>game.time))
  await p.evaluate(()=>step(30))
  assert.ok(await p.evaluate(()=>me.hp===hp&&game.sunArrows.every(s=>s.y>me.y)))
  await p.evaluate(()=>{
    Object.assign(me,{x:50,y:50,commonReady:0})
    const foe=game.heroes.find(h=>h.team===1&&h.hero.range<=4)
    if(!foe)throw Error('Missing melee attacker')
    Object.assign(foe,{x:48,y:50,revealed:100})
    game.attack(foe,me)
  })
  await p.waitForSelector('#common:not(.cool)')
  await down()
  await move(-42)
  await p.waitForFunction(()=>labels.some(x=>/^In melee reach · [0-9.]+s$/.test(x.text)))
  assert.match(await button.getAttribute('aria-description'),/In melee reach/)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-melee-'+width+(webgl?'-3d':'')+'.png'})
  await move(42)
  await p.waitForFunction(()=>labels.some(x=>x.text==='Clears melee'))
  assert.equal(await button.getAttribute('data-landing'),'clear')
  await up()
  await cleared()
  await p.evaluate(()=>step(18))
  assert.ok(await p.evaluate(()=>me.hp===hp&&me.x>53&&me.commonReady>game.time))
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Flash aim, hazard, settings, release and dodge passed')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    await check(browser,740,320,'echo')
    await check(browser,740,320,'tempest')
    await check(browser,740,320,'charge')
    await check(browser,740,320,'vault')
    await check(browser,740,320,'judgment')
    await check(browser,740,320,'echocharge')
    for(const size of webgl?[[740,320]]:[[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
