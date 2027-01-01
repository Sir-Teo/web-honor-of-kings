const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[],requests=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    if(r.url().endsWith('mirror-domain.json'))requests.push(r.url())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/mirror-'+name+width+'.jpg'}):null
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{indexOf,purchase}=await import('./equipment.js')
      const {roamTick,activateRoam}=await import('./roaming.js'),{clearSlows}=await import('./traits.js')
      const {Scene}=await import('./lib/three.module.min.js')
      const add=Scene.prototype.add
      window.layers=[]
      window.sweeps=[]
      Scene.prototype.add=function(...parts){
        for(const m of parts)if(['ms_miyue_CPmj_zf_005','shangsheng','Glow_wenli'].includes(m.name))layers.push(m)
        for(const m of parts)if(['ms_CPmj_WF_gty_008','chuyingjingshi'].includes(m.name))sweeps.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      window.sweep=()=>sweeps.filter(m=>m.visible)
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        window.target=Object.assign(g.player,{x:50,y:50})
        window.caster=Object.assign(g.heroes[5],{x:55,y:50,gold:3000,level:8})
        window.equip=()=>purchase(caster,indexOf(1754))
        window.at=t=>{g.time=t;roamTick(g,0)}
        window.cast=()=>activateRoam(g,caster)
        window.cleanse=()=>clearSlows(target,g.time)
        at(20)
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.g)
    assert.equal(requests.length,0)
    assert.equal(await p.evaluate(()=>equip()),true)
    await p.waitForFunction(()=>layers.length>0)
    assert.equal(await p.evaluate(()=>active().length),0)
    assert.equal(await p.evaluate(()=>{const ok=cast();at(20.3);return ok}),true)
    await p.waitForFunction(()=>active().length===3&&sweep().length===3)
    assert.equal(await p.evaluate(()=>new Set(sweep().filter(m=>m.material.alphaMap).map(m=>m.material.alphaMap.offset.y)).size),2)
    const badge=p.locator('#buffs [data-effect=mirrorRevealedUntil]')
    await badge.waitFor()
    assert.match(await badge.getAttribute('aria-label'),/Guardian · Radiance .*Revealed 2s · Slow 38%/)
    await shot('hit')
    // WebKit's synthetic touch dispatch has no native pointer to capture.
    if(touch&&process.env.WEBKIT==='1')await p.locator('#buffs').evaluate(bar=>bar.setPointerCapture=()=>{})
    const hold=await gesture(p,badge,touch)
    if(touch)await hold.down()
    else await badge.hover()
    await p.waitForSelector('#effectInfo[data-effect=mirrorRevealedUntil]:visible')
    assert.match(await p.innerText('#effectInfo p'),/38% for 0.2s/)
    await p.evaluate(()=>{cleanse();at(20.4)})
    await p.waitForFunction(()=>!document.querySelector('#effectInfo p').textContent.includes('reduced'))
    assert.match(await badge.getAttribute('aria-label'),/Revealed 2s$/)
    await shot('cleanse')
    if(touch)await hold.up()
    else await p.mouse.move(5,5)
    // The target can see its own mark without revealing a hidden caster.
    await p.evaluate(()=>{caster.revealed=0;caster.hiddenUntil=22;at(20.45)})
    await p.waitForFunction(()=>g.concealed(caster,0)&&!sweep().length&&active().length===3)
    await p.evaluate(()=>{caster.hiddenUntil=0;caster.x=64;at(21.1)})
    await p.waitForFunction(el=>el.getAttribute('aria-label').endsWith('Revealed 1s'),await badge.elementHandle())
    assert.equal(await p.evaluate(()=>active().length),3)
    await shot('mark')
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForFunction(()=>active().length===2&&active().every(m=>!m.material.alphaMap.offset.x))
    await p.evaluate(()=>{caster.x=55;at(21.2)})
    await p.waitForFunction(()=>sweep().length===3&&sweep().every(m=>!m.material.alphaMap?.offset.y))
    assert.equal(await p.evaluate(()=>sweep().find(m=>m.name==='chuyingjingshi').geometry.drawRange.count),6)
    await shot('still')
    await p.evaluate(()=>at(22))
    await p.waitForFunction(()=>!active().length&&!sweep().length)
    await badge.waitFor({state:'detached'})
    assert.equal(requests.length,1)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Mirror Domain, cleanse, radius exit, reduced motion and expiry passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[390,844,true],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
