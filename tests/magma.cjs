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
          .replace('let t=(now-played)/1000','let t=skillSlot===1 ? .39 : (now-played)/1000')
          .replace('renderer.render(scene,camera)','window.heroModel=model;renderer.render(scene,camera)')
          :source.replace('    poseActors(t,visible)','    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced}')
        await route.fulfill({response,body})
      })
      const press=s=>flat?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lian Po")')
      await press('.skills button[title="Magma Slam"]')
      const tide='zeze_van_Plane001b',wave='zeze_van_Plane001',ring='xuanzeyuanhuan_van_01'
      await p.waitForFunction(tide=>window.heroModel?.getObjectByName(tide)?.visible,tide)
      assert.equal(await p.evaluate(ring=>!!heroModel.getObjectByName(ring)?.visible,ring),!low)
      const capture=async name=>{
        const tier=low&&!flat?'eco-desktop':quality
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'magma-'+tier+name+'.jpg'})
      }
      await capture('stage')
      await press('.draft .back')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const g=new Match(heroes.find(h=>h.id===105),{},null,heroes)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4,spawnedAt:0})
        beginRecording(g)
        if(!g.cast(g.player,1,{x:1,y:0}))throw Error('cast failed')
        for(let i=0;i<90;i++){
          g.tick(1/30)
          captureFrame(g)
          window.contact??=g.fx.find(f=>f.slam==='magma')?.start
        }
        if(!window.contact)throw Error('no impact recorded')
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      })
      await p.waitForFunction(()=>{
        stage.draw(30.39,0)
        return frame.fx.slam
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(({t,names})=>{
        stage.draw(window.contact+t,0)
        return frame.skillScene.children.filter(m=>m.visible&&names.includes(m.name)).map(m=>
          [m.name,...m.position.toArray(),m.scale.x,m.material.opacity,...m.material.color.toArray(),
            ...m.material.map.offset.toArray(),...m.material.alphaMap?.offset.toArray()||[]])
      },{t,names:[tide,ring,wave,'glow1','glow1_1','dimian_CPxs_rmx_003','baodian','fangpian_van_01','shitou']})
      const charge=await sample(-.6)
      const has=(frame,name)=>frame.some(m=>m[0]===name)
      assert.ok(has(charge,tide)&&has(charge,'glow1')&&!has(charge,wave),JSON.stringify(charge))
      assert.equal(has(charge,ring),!low)
      assert.equal(charge.filter(m=>m[0]==='shitou').length,low?0:4)
      await capture('charge')
      const impact=await sample(.16)
      assert.ok(has(impact,wave)&&has(impact,'baodian'),JSON.stringify(impact))
      assert.equal(has(impact,'dimian_CPxs_rmx_003'),!low)
      await capture('impact')
      assert.deepEqual((await sample(.8)).map(m=>m[0]),['glow1'])
      assert.deepEqual(await sample(1.2),[])
      assert.deepEqual(await sample(-.6),charge)
      assert.deepEqual(await sample(.16),impact)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual((await sample(-.55)).map(m=>m[0]),[tide])
      assert.deepEqual(await sample(-.55),await sample(-.25))
      assert.deepEqual((await sample(.18)).map(m=>m[0]),['baodian'])
      assert.ok(requests.has('magma-tide.png'))
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      console.log(quality,flat?'Canvas':'WebGL','preview, replay timing, rewind and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
