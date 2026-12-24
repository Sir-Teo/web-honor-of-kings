const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas=false,eco=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[],requests=[]
  p.on('console',m=>{
    if(m.type()==='error'&&!(canvas&&m.text().includes('Error creating WebGL context')))errors.push(m.text())
  })
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    if(/\/(starburst.json|starburst-\w+.png)$/.test(r.url()))requests.push(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/starburst-'+name+width+'.jpg'}):null
  await p.addInitScript(eco=>localStorage.setItem('hok.preferences',JSON.stringify({quality:eco?'eco':'high'})),eco)
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Cai Yan")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{indexOf,purchase}=await import('./equipment.js')
      const {roamTick}=await import('./roaming.js')
      const {Scene}=await import('./lib/three.module.min.js')
      const add=Scene.prototype.add
      window.layers=[]
      Scene.prototype.add=function(...parts){
        for(const m of parts)if(m.name?.startsWith('Starburst ')||m.name==='ms_CPmj_WF_dxl_062')layers.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        g.time=20
        window.caster=Object.assign(g.player,{x:48,y:50,gold:3000,level:1})
        window.ally=Object.assign(g.heroes[1],{x:53,y:50,hp:400,shield:0,spirit:0,earth:30,combatUntil:30,vanguardAt:30})
        window.at=t=>{g.time=t;roamTick(g,0)}
        window.equip=()=>{
          if(!purchase(caster,indexOf(1747)))throw Error('Starspring purchase')
          for(const h of [caster,ally])Object.assign(h,{hp:5000,max:5000,mana:50,maxMana:1000,heroCombat:0})
          at(20)
        }
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.g)
    assert.deepEqual(requests,[])
    await p.evaluate(()=>equip())
    await p.waitForFunction(()=>layers.length>0)
    const roam=p.locator('#roam[aria-label=Starburst]')
    const hold=await gesture(p,roam,touch)
    await hold.down()
    const covered=p.locator('#allies .teammate[data-coverage=Starburst]')
    await covered.waitFor()
    assert.equal(await covered.locator('.allyGain').innerText(),'+250 MP')
    assert.match(await covered.getAttribute('aria-description'),/250 MP over 10 pulses/)
    await shot('preview')
    await hold.up()
    const linked=p.locator('#allies .teammate[data-tether=linked]')
    await linked.waitFor()
    const badge=p.locator('#buffs [data-effect=starburst]')
    await badge.waitFor()
    const rays=async n=>{
      await p.waitForFunction(n=>active().filter(m=>m.name==='ms_CPmj_WF_dxl_062').length===n,n)
    }
    await p.evaluate(()=>at(20.6))
    await p.waitForSelector('#buffs [data-effect=starburst][data-timer="×9"]')
    await rays(2)
    assert.match(await linked.getAttribute('aria-label'),/Starburst ×9/)
    await shot('pulse')
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    const stats=await p.innerText('.pauseMenu dl')
    assert.match(stats,/Starburst partner\s+\S/)
    assert.match(stats,/Link distance\s+5.0 \/ 12/)
    assert.match(stats,/Last pulse\s+25 MP/)
    assert.match(stats,/Starburst charges\s+1 \/ 2/)
    assert.match(stats,/Next charge\s+50s/)
    await press('#resume')
    await p.evaluate(()=>{ally.x=58;at(20.72)})
    const stretched=p.locator('#allies [data-tether=stretch]')
    await stretched.waitFor()
    assert.match(await stretched.getAttribute('aria-label'),/Move closer/)
    if(touch&&process.env.WEBKIT==='1')await p.locator('#buffs').evaluate(bar=>bar.setPointerCapture=()=>{})
    const inspect=await gesture(p,badge,touch)
    if(touch)await inspect.down()
    else await badge.hover()
    await p.waitForSelector('#effectInfo[data-effect=starburst]:visible')
    assert.match(await p.innerText('#effectInfo'),/Move closer/)
    assert.match(await p.innerText('#effectInfo p'),/10\.0 \/ 12 units/)
    await shot('warning')
    if(touch)await inspect.up()
    else await p.mouse.move(5,5)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.evaluate(()=>{ally.x=60;at(20.8)})
    await p.waitForFunction(()=>active().length===1&&active()[0].name==='Starburst link')
    await p.evaluate(()=>{ally.x=60.01;at(20.9)})
    await stretched.waitFor({state:'detached'})
    await badge.waitFor({state:'detached'})
    await p.emulateMedia({reducedMotion:'no-preference'})
    await p.evaluate(()=>{ally.x=53;ally.hp=500;at(25)})
    await press('#roam')
    await linked.waitFor()
    await p.evaluate(()=>at(30.1))
    await linked.waitFor({state:'detached'})
    assert.equal(await badge.count(),0)
    await rays(2)
    assert.equal(await p.evaluate(()=>caster.starPulse.at),30)
    await shot('final')
    await p.evaluate(()=>at(31.2))
    await p.waitForFunction(()=>!active().length)
    await p.evaluate(()=>at(120))
    await p.waitForSelector('#roam[data-charges="2"]')
    const maps=eco?['line','ray']:['line','ray','glow']
    assert.deepEqual(requests.sort(),['starburst.json',...maps.map(k=>'starburst-'+k+'.png')].sort())
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':eco?'Eco':'WebGL','Starburst mana, distance, break, last pulse and recharge passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568,true],[844,390],[740,360,false,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
