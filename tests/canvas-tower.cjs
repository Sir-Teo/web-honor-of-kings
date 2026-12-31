const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function observe(p){
  await p.route('**/field.js',async r=>{
    const response=await r.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`$&
      window.scene={game,models,t,loading,armor,drawn:flat.actors.drawn}`)
    await r.fulfill({response,body})
  })
}

async function check(browser,width,height,quality,team){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[],files=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{const f=r.url().split('/').at(-1);if(/^(tower[01]|ruin)/.test(f))files.push(f)})
  let release,attempts=0
  const stalled=new Promise(done=>release=done)
  try{
    // Hold the map until home structures have started streaming. The
    // entry queue runs before field() has its final Canvas surface.
    let unblock
    const terrain=new Promise(done=>unblock=done)
    await p.route('**/terrain/heights.bin',async r=>{await terrain;await r.continue()})
    p.on('request',r=>{if(r.url().endsWith('/ruin0.json'))unblock()})
    await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality,shadows:true})),quality)
    const file=quality==='high'?'ruin-hd.png':'ruin1.json'
    await p.route('**/assets/'+file,async r=>{
      await stalled
      return ++attempts===1?r.abort():r.continue()
    })
    await observe(p)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.evaluate(async team=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.targetTower)return
        this.time=35
        this.wave=Infinity
        const tower=window.targetTower=this.defenses.find(d=>d.kind==='tower'&&d.team===team&&d.tier===3&&d.lane===1)
        this.input.camera={x:tower.x,y:tower.y}
        Object.assign(this.player,{x:tower.x-3,y:tower.y+3})
        Object.assign(tower,{shield:500,shieldAt:34})
      }
    },team)
    const waiting=p.waitForRequest('**/assets/'+file)
    await p.tap('.confirm button')
    await waiting
    await p.waitForFunction(()=>window.targetTower&&window.scene?.armor[targetTower.team]&&scene.drawn.has(scene.game.player))
    await p.waitForFunction(()=>scene.drawn.has(targetTower)&&!scene.loading)
    if(quality!=='high')await p.waitForFunction(()=>scene.models.get(targetTower).armor?.visible)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-'+process.env.CAPTURE+'-'+width+'.png'})
    console.log(width,'tower visible with',file,'pending and both loading slots free')
    const live=await p.evaluateHandle(()=>scene.models.get(targetTower))
    const intact=await p.evaluateHandle(m=>m.children[0].geometry,live)
    assert.equal(await p.evaluate(m=>m.children.length,live),1)
    await p.evaluate(()=>{
      targetTower.hp=0
      targetTower.destroyedAt=35
      scene.game.time=35.2
    })
    await p.waitForFunction(()=>scene.t===35.2)
    assert.ok(await p.evaluate(([m,rest])=>{
      const tower=m.children[0]
      return tower.visible&&tower.geometry!==rest&&tower.geometry.attributes.position.array.some(
        (value,i)=>Math.abs(value-rest.attributes.position.array[i])>.1)
    },[live,intact]))
    await p.evaluate(()=>scene.game.time=36)
    await p.waitForFunction(()=>scene.t===36)
    assert.ok(await p.evaluate(m=>!m.children[0].visible&&!scene.drawn.has(targetTower),live))
    release()
    await p.waitForFunction(()=>scene.drawn.has(targetTower))
    assert.ok(await p.evaluate(m=>scene.models.get(targetTower)===m&&m.children[1].visible&&!m.children[0].visible,live))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-ruin-'+width+'.png'})
    await p.evaluate(()=>{targetTower.hp=targetTower.max;scene.game.time=34.6})
    await p.waitForFunction(()=>scene.t===34.6)
    assert.ok(await p.evaluate(([m,rest])=>scene.drawn.has(targetTower)&&m.children[0].visible&&m.children[0].geometry===rest&&
      !m.children[1].visible&&m.armor?.visible&&m.armor.children.length===3,[live,intact]))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-rewind-'+width+'.png'})
    // A different lane entering view after the retry clones the same
    // geometry from the template without reusing the first tower's pose.
    await p.evaluate(()=>{
      window.other=scene.game.defenses.find(d=>d.kind==='tower'&&d.team===targetTower.team&&d.tier===3&&d.lane===0)
      scene.game.input.camera={x:other.x,y:other.y}
      other.hp=0
      other.destroyedAt=33
    })
    await p.waitForFunction(()=>scene.drawn.has(other))
    assert.ok(await p.evaluate(m=>{
      const rubble=scene.models.get(other).children[1]
      return rubble.visible&&rubble!==m.children[1]&&rubble.geometry===m.children[1].geometry
    },live))
    assert.equal(files.filter(f=>f==='tower'+team+'.bin').length,1)
    assert.equal(files.filter(f=>f==='tower'+team+'.png').length,1)
    assert.equal(attempts,quality==='high'?1:2)
    if(quality==='high')assert.equal(files.filter(f=>f==='ruin.png').length,1)
    assert.deepEqual(errors,[])
    console.log(width,quality,'collapse, late rubble and armor rewind OK')
  }finally{release();await p.close()}
}
async function paused(browser){
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  let release
  const gate=new Promise(done=>release=done)
  try{
    await p.route('**/assets/ruin0.json',async route=>{await gate;await route.continue()})
    await observe(p)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
      const {heroes}=await import('./heroes.js')
      const {replayStage}=await import('./replay-stage.js')
      const g=new Match(heroes.find(h=>h.id===166))
      const tower=g.defenses.find(d=>d.team===0&&d.kind==='tower'&&d.tier===3&&d.lane===1)
      const index=g.defenses.indexOf(tower)
      Object.assign(g.player,{x:tower.x-3,y:tower.y+3})
      beginRecording(g)
      Object.assign(tower,{shield:500,shieldAt:.1})
      g.time=.5;captureFrame(g)
      Object.assign(tower,{hp:0,destroyedAt:1})
      g.time=1;captureFrame(g)
      g.time=2;captureFrame(g)
      const root=document.createElement('div')
      root.className='trackField'
      root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
      document.body.append(root)
      window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      stage.draw(2,0)
      window.targetTower=scene.game.defenses[index]
    })
    await p.waitForFunction(()=>scene.t===2&&scene.models.has(targetTower)&&!scene.loading)
    assert.ok(await p.evaluate(()=>!scene.drawn.has(targetTower)))
    release()
    // No seek or manual redraw while waiting for the rubble.
    await p.waitForFunction(()=>scene.drawn.has(targetTower)&&scene.models.get(targetTower).children[1]?.visible)
    assert.equal(await p.evaluate(()=>scene.t),2)
    await p.evaluate(()=>{stage.draw(.5,0)})
    await p.waitForFunction(()=>scene.models.get(targetTower).armor?.visible)
    assert.ok(await p.evaluate(()=>scene.drawn.has(targetTower)&&!scene.models.get(targetTower).children[1].visible))
    await p.evaluate(()=>stage.dispose())
    assert.deepEqual(errors,[])
    console.log('Paused replay redrew rubble at 2s and recovered armor at 0.5s')
  }finally{release();await p.close()}
}
;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[740,320,'standard',1],[390,844,'high',0]])await check(browser,...size)
    await paused(browser)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
