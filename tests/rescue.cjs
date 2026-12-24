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
    if(/\/(rescue.json|rescue-\w+.png)$/.test(r.url()))requests.push(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/rescue-'+name+width+'.jpg'}):null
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
        for(const m of parts)if(m.name?.startsWith('Rescue '))layers.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        g.time=20
        window.caster=Object.assign(g.player,{x:48,y:50,gold:3000,level:8})
        window.ally=Object.assign(g.heroes[1],{x:53,y:50,hp:400,shield:0,spirit:0,earth:30,combatUntil:30,vanguardAt:30})
        window.tower=g.defenses.find(d=>d.team&&d.kind==='tower')
        Object.assign(tower,{x:59,y:50,atk:600})
        g.attack(tower,ally)
        window.incoming=g.shots.at(-1)
        incoming.damage=600
        window.equip=()=>{
          if(!purchase(caster,indexOf(1724)))return false
          caster.max=caster.hp=5000
          return true
        }
        window.at=t=>{g.time=t;roamTick(g,0)}
        at(20)
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.g)
    assert.deepEqual(requests,[])
    assert.equal(await p.evaluate(()=>equip()),true)
    await p.waitForFunction(()=>layers.length>0)
    assert.equal(await p.evaluate(()=>active().length),0)
    const roam=p.locator('#roam[aria-label=Rescue]')
    const hold=await gesture(p,roam,touch)
    await hold.down()
    const covered=p.locator('#allies .teammate[data-coverage=Rescue]')
    await covered.waitFor()
    assert.equal(await covered.locator('.allyGain').innerText(),'+860')
    const expect=async text=>p.waitForFunction(text=>document.querySelector('#allies [data-coverage=Rescue]')?.getAttribute('aria-description').includes(text),text)
    await expect('Prevents KO')
    await shot('preview')
    await p.evaluate(()=>incoming.damage=1500)
    await expect('Still lethal')
    await shot('lethal')
    await p.evaluate(()=>incoming.damage=120)
    await expect('Blocks 120')
    await p.evaluate(()=>incoming.damage=600)
    await expect('Prevents KO')
    await hold.up()
    const badge=p.locator('#buffs [data-effect=rescue]')
    await badge.waitFor()
    assert.match(await badge.getAttribute('aria-label'),/Guardian · Redemption .*Rescue · 860 shield/)
    await p.evaluate(()=>at(20.15))
    await p.waitForFunction(eco=>active().length===(eco?2:5),eco)
    await shot('flash')
    const [hp,shield]=await p.evaluate(()=>{
      at(20.7)
      g.landShot(incoming)
      incoming.done=true
      return [ally.hp,ally.rescue]
    })
    assert.deepEqual([hp,shield],[400,260])
    await p.waitForFunction(eco=>active().length===(eco?0:2),eco)
    await shot('shield')
    await p.evaluate(()=>{at(21);g.hurt(g.heroes[5],caster,250,false,true)})
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    assert.match(await p.innerText('.pauseMenu dl'),/Rescue shield\s+610 \/ 860/)
    await press('#resume')
    if(touch&&process.env.WEBKIT==='1')await p.locator('#buffs').evaluate(bar=>bar.setPointerCapture=()=>{})
    const inspect=await gesture(p,badge,touch)
    if(touch)await inspect.down()
    else await badge.hover()
    await p.waitForSelector('#effectInfo[data-effect=rescue]:visible')
    assert.match(await p.innerText('#effectInfo p'),/860-point shield has absorbed 250 damage/)
    await p.evaluate(()=>{at(22);g.hurt(g.heroes[5],caster,30,false,true)})
    await p.waitForFunction(()=>document.querySelector('#effectInfo p').textContent.includes('absorbed 280 damage'))
    await shot('combat')
    if(touch)await inspect.up()
    else await p.mouse.move(5,5)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.evaluate(()=>{at(23.3);g.hurt(g.heroes[5],ally,260,false,true)})
    await p.waitForFunction(()=>active().every(m=>m.geometry.drawRange.count===6))
    await p.evaluate(()=>at(24))
    await p.waitForFunction(()=>!active().length)
    await badge.waitFor({state:'detached'})
    const maps=eco?['core','pulse','noise','mask']:['core','pulse','halo','circle','light','noise','mask']
    assert.deepEqual(requests.sort(),['rescue.json',...maps.map(k=>'rescue-'+k+'.png')].sort())
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':eco?'Eco':'WebGL','Rescue forecast, absorption, Stats, reduced motion and expiry passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[390,844,true],[844,390,false,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
