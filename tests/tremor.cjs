const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [quality,flat] of [['standard',false],['high',true],['eco',false],['eco',true]]){
      const low=quality==='eco'
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:flat,reducedMotion:'no-preference'})
      const errors=[],requests=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url());requests.add(r.url().split('/').at(-1))})
      p.setDefaultTimeout(12000)
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
      },{quality,flat})
      for(const file of ['field','client'])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        const source=await response.text()
        const body=file==='client'?source
          .replace('let t=(now-played)/1000','let t=skillSlot===2 ? (window.age??.54) : (now-played)/1000')
          .replace('renderer.render(scene,camera)','window.heroModel=model;renderer.render(scene,camera)')
          :source.replace('    poseActors(t,visible)','    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced}')
        await route.fulfill({response,body})
      })
      const press=s=>flat?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lian Po")')
      await press('.skills button[title="Tremor Smash"]')
      await p.waitForFunction(()=>window.heroModel?.children.some(m=>m.visible&&m.userData.tremor==='ally'))
      const capture=async name=>{
        const tier=low&&!flat?'eco-desktop':quality
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'tremor-'+tier+name+'.jpg'})
      }
      await capture('stage')
      await p.evaluate(()=>window.age=1.36)
      await p.waitForFunction(()=>heroModel.children.some(m=>m.visible&&m.userData.tremor==='cracks'))
      await capture('stage2')
      await press('.draft .back')
      const enemy=low&&flat
      await p.evaluate(async enemy=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const po=heroes.find(h=>h.id===105)
        const g=new Match(enemy?heroes.find(h=>h.id===114):po,{},null,[po,...heroes.filter(h=>h!==po)])
        const u=g.heroes.find(u=>u.hero===po)
        window.focusIndex=g.heroes.indexOf(u)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4,spawnedAt:0})
        beginRecording(g)
        if(!g.cast(u,2,{x:1,y:0}))throw Error('cast failed')
        for(let i=0;i<142;i++){
          if(i===27)g.input.move={x:0,y:1}
          g.tick(1/30)
          captureFrame(g)
          window.contact??=g.fx.find(f=>f.slam==='first')?.start
        }
        if(!window.contact)throw Error('no impact recorded')
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      },enemy)
      await p.waitForFunction(()=>{
        stage.draw(30.39,window.focusIndex)
        return !!frame.fx.slam
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(t=>{
        stage.draw(window.contact+t,window.focusIndex)
        return frame.skillScene.children.filter(m=>m.visible&&m.userData.tremor).map(m=>
          [m.userData.tremor,...m.position.toArray(),m.scale.x,m.material.opacity,...m.material.color.toArray(),
            ...m.material.map.offset.toArray(),...m.material.alphaMap?.offset.toArray()||[]])
      },t)
      const has=(frame,key)=>frame.some(m=>m[0]===key)
      const warning=await sample(-.25)
      assert.ok(has(warning,enemy?'enemy':'ally'),JSON.stringify(warning))
      await capture('warning')
      const first=await sample(.14)
      assert.ok(has(first,'flash')&&has(first,low?'burst':'pull'),JSON.stringify(first))
      assert.equal(has(first,'crater'),!low)
      await capture('first')
      const second=await sample(.55)
      assert.ok(has(second,'cracks')&&has(second,low?'surge':'lava'),JSON.stringify(second))
      if(!low)assert.notEqual(second.find(m=>m[0]==='cracks')[3],second.find(m=>m[0]==='crater')[3])
      await capture('second')
      const last=await sample(2.02)
      assert.ok(has(last,'ray')&&has(last,'halo')&&has(last,'fracture'),JSON.stringify(last))
      assert.equal(has(last,'lava'),!low)
      await capture('last')
      assert.deepEqual(await sample(3.4),[])
      assert.deepEqual(await sample(.55),second)
      assert.deepEqual(await sample(-.25),warning)
      assert.deepEqual(await sample(2.02),last)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual((await sample(.15)).map(m=>m[0]),[low?'cracks':'crater'])
      assert.deepEqual((await sample(2.02)).map(m=>m[0]),['fracture'])
      assert.ok(requests.has('crystal-glow.png'))
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      console.log(quality,flat?'Canvas':'WebGL','Tremor Smash preview, replay, rewind and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
