const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas=false,eco=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[],requests=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    if(/\/(rally.json|rally-smoke.png)$/.test(r.url()))requests.push(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/rally-'+name+width+'.jpg'}):null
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
        for(const m of parts)if(['ms_CPgt_zw_0205','Rally glow'].includes(m.name))layers.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        window.caster=Object.assign(g.player,{x:48,y:50,gold:3000,level:8})
        window.ally=Object.assign(g.heroes[1],{x:52,y:50})
        window.equip=()=>purchase(caster,indexOf(1753))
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
    const roam=p.locator('#roam[aria-label=Rally]')
    const hold=await gesture(p,roam,touch)
    await hold.down()
    const covered=p.locator('#allies .teammate[data-coverage=Rally]')
    await covered.waitFor()
    assert.equal(await covered.locator('.allyGain').innerText(),'+150%')
    assert.match(await covered.getAttribute('aria-description'),/after 2s .* 5s total/)
    await shot('preview')
    // The same projected bonus should reach all four portraits when the team groups up.
    await p.evaluate(()=>{
      for(const [i,h] of g.heroes.slice(2,5).entries())Object.assign(h,{x:46+i,y:49+i})
    })
    await p.waitForFunction(()=>document.querySelectorAll('#allies [data-coverage=Rally]').length===4)
    assert.deepEqual(await covered.locator('.allyGain').allTextContents(),Array(4).fill('+150%'))
    await shot('group')
    await p.evaluate(()=>{for(const h of g.heroes.slice(2,5))h.x=20})
    await p.waitForFunction(()=>document.querySelectorAll('#allies [data-coverage=Rally]').length===1)
    await hold.up()
    const badge=p.locator('#buffs [data-effect=rallyUntil]')
    await badge.waitFor()
    assert.match(await badge.getAttribute('aria-label'),/Guardian · Howl .*Rally \+0% · 5s/)
    await p.evaluate(()=>{ally.x=57;at(21)})
    await p.waitForFunction(eco=>active().length>=(eco?1:3),eco)
    const check=async n=>p.waitForFunction(n=>document.querySelector('#buffs [data-effect=rallyUntil]')?.getAttribute('aria-label').includes('+'+n+'%'),n)
    await check(75)
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    assert.match(await p.innerText('.pauseMenu dl'),/Rally movement speed\s+\+75%/)
    await press('#resume')
    await p.evaluate(()=>{ally.x=52;at(22.35)})
    await check(150)
    await shot('peak')
    // WebKit's synthetic touch dispatch has no native pointer to capture.
    if(touch&&process.env.WEBKIT==='1')await p.locator('#buffs').evaluate(bar=>bar.setPointerCapture=()=>{})
    const inspect=await gesture(p,badge,touch)
    if(touch)await inspect.down()
    else await badge.hover()
    await p.waitForSelector('#effectInfo[data-effect=rallyUntil]:visible')
    assert.match(await p.innerText('#effectInfo p'),/At full speed/)
    await p.evaluate(()=>{at(23);g.hurt(g.heroes[5],caster,1,false,true)})
    await check(20)
    await p.waitForFunction(()=>document.querySelector('#effectInfo p').textContent.includes('until Rally ends'))
    await shot('combat')
    if(touch)await inspect.up()
    else await p.mouse.move(5,5)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForFunction(()=>active().length===1&&active()[0].geometry.drawRange.count===12)
    await p.evaluate(()=>at(25))
    await p.waitForFunction(()=>!active().length)
    await badge.waitFor({state:'detached'})
    assert.deepEqual(requests.sort(),eco?['rally.json']:['rally-smoke.png','rally.json'])
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':eco?'Eco':'WebGL','Rally preview, grant, Stats, combat, reduced motion and expiry passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[390,844,true],[844,390,false,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
