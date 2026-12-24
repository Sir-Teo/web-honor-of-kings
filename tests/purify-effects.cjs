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
    if(/\/(purify.json|purify-\w+.png)$/.test(r.url()))requests.push(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/purify-'+name+width+'.jpg'}):null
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
    await press('.roster button:has-text("Hou Yi")')
    await press('#commonPick')
    await press('[data-common=cleanse]')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const tick=Match.prototype.tick
      const {Scene}=await import('./lib/three.module.min.js')
      const add=Scene.prototype.add
      window.layers=[]
      Scene.prototype.add=function(...parts){
        for(const m of parts)if(m.name?.startsWith('Purify ')||m.name==='jinghua_01_RM')layers.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        g.time=20
        window.me=Object.assign(g.player,{x:50,y:50,slow:23,imperil:23,wounded:23})
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        window.step=()=>tick.call(g,1/30)
        window.age=t=>{g.time=me.purifyUntil-1.5+t}
      }
    })
    await press('.confirm button')
    await p.waitForSelector('#common[data-damage="Remove slow · Imperil +1"]')
    await p.waitForFunction(n=>layers.length===n,eco?2:3)
    const button=p.locator('#common')
    assert.match(await button.getAttribute('aria-description'),/Remove slow · Imperil/)
    const hold=await gesture(p,button,touch)
    await hold.down()
    await p.waitForSelector((touch?'#skillTip':'#status span')+':visible:has-text("Remove slow")')
    await shot('preview')
    await hold.up()
    if(touch){
      await p.evaluate(()=>step())
      assert.ok(await p.evaluate(()=>!me.purifyUntil&&me.slow))
      await press('#common')
    }
    await p.evaluate(()=>step())
    const badge=p.locator('#buffs [data-effect=purifyUntil]')
    await badge.waitFor()
    await p.evaluate(()=>age(.1))
    await p.waitForFunction(n=>active().length===n,eco?4:5)
    assert.ok(await p.evaluate(()=>!me.slow&&!me.imperil&&!me.wounded))
    await shot('burst')
    await p.evaluate(()=>age(.38))
    await p.waitForFunction(()=>active().length>=6)
    await shot('arcs')
    if(touch&&process.env.WEBKIT==='1')await p.locator('#buffs').evaluate(bar=>bar.setPointerCapture=()=>{})
    const inspect=await gesture(p,badge,touch)
    if(touch)await inspect.down()
    else await badge.hover()
    await p.waitForSelector('#effectInfo[data-effect=purifyUntil]:visible')
    assert.match(await p.innerText('#effectInfo p'),/Cleared slow, Imperil, Wounded/)
    await shot('cleared')
    if(touch)await inspect.up()
    else await p.mouse.move(5,5)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForFunction(()=>active().length===2&&active().every(m=>m.name==='jinghua_01_RM'))
    await shot('still')
    await p.evaluate(()=>age(1.5))
    await badge.waitFor({state:'detached'})
    await p.waitForFunction(()=>!active().length)
    const maps=eco?['arc','glow','flash']:['arc','glow','flash','spark']
    assert.deepEqual(requests.sort(),['purify.json',...maps.map(k=>'purify-'+k+'.png')].sort())
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':eco?'Eco':'WebGL','Purify preview, cast, receipt, motion and expiry passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568,true],[844,390],[740,360,false,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
