// Assert work avoided, without assuming a particular device or frame rate.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    p.setDefaultTimeout(15000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        tick.call(this,dt)
      }
      const {Object3D}=await import('./lib/three.module.min.js')
      const {bodyFactory}=await import('./models.js')
      const {splitArrow}=await import('./archer.js')
      const make=await bodyFactory('archer0')
      const a=make(),b=make()
      const skin=actor=>actor.children.find(m=>m.isSkinnedMesh)
      const first=skin(a),second=skin(b)
      if(first.skeleton===second.skeleton||first.geometry===second.geometry)
        throw Error('Soldiers share mutable state')
      for(const [name,attr] of Object.entries(first.geometry.attributes)){
        if(attr.array!==second.geometry.attributes[name].array)throw Error('Duplicate vertex data for '+name)
      }
      splitArrow(a)(false,12)
      if(first.geometry.drawRange.count>=second.geometry.index.count||
        second.geometry.drawRange.count<second.geometry.index.count)throw Error('Shared arrow draw range')
      const update=Object3D.prototype.updateMatrixWorld
      window.draws=window.hiddenUpdates=window.visibleUpdates=0
      Object3D.prototype.updateMatrixWorld=function(force){
        if(this.parent?.isScene){
          if(this.visible)visibleUpdates++
          else hiddenUpdates++
        }
        return update.call(this,force)
      }
      const frame=requestAnimationFrame
      window.requestAnimationFrame=callback=>{
        if(callback.name==='frame')draws++
        return frame(callback)
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.game?.time>.6)
    const before=await p.evaluate(()=>{
      hiddenUpdates=visibleUpdates=draws=0
      window.labels=['#vitals strong','#vitals .health span','#common'].map(s=>document.querySelector(s).firstChild)
      return game.time
    })
    await p.waitForFunction(t=>game.time>t+.5,before)
    const stats=await p.evaluate(()=>({visibleUpdates,hiddenUpdates,draws,stable:labels.every(n=>n?.isConnected)}))
    assert.ok(stats.draws>0&&stats.stable,JSON.stringify(stats))
    assert.ok(stats.visibleUpdates>0&&stats.hiddenUpdates===0,JSON.stringify(stats))
    const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve([draws,game.time])))))
    for(let i=0;i<3;i++){
      await p.keyboard.press('Escape')
      await p.waitForSelector('#resume')
      const paused=await settle()
      assert.deepEqual(await settle(),paused)
      await p.click('#resume')
      await p.waitForFunction(([renders,t])=>draws>renders&&game.time>t,paused)
    }
    assert.deepEqual(errors,[])
    console.log('Stable HUD, hidden models and repeated pause/resume OK',stats)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
