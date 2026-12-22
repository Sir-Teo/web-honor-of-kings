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
      p.on("console",m=>{if(m.type()==="error"&&m.text().includes("Shader"))errors.push(m.text())})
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
          .replace('let t=(now-played)/1000','let t=skillSlot===2 ? 1.35 : skillSlot==null ? (now-played)/1000 : .47')
          .replace('(now-skillStart)/1000,opening','t,opening')
          .replace('renderer.render(scene,camera)','window.preview=model;renderer.render(scene,camera)')
          :source.replace('    poseActors(t,visible)','    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced}')
        await route.fulfill({response,body})
      })
      const press=s=>flat?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Liu Shan")')
      await press('.skills button[title="Take It for a Spin"]')
      await p.waitForFunction(()=>window.preview?.getObjectByName('ms_CPgt_zy_246')?.visible)
      const count=low?3:5
      const stage=await p.evaluate(()=>{
        const meshes=[]
        preview.traverseVisible(o=>{
          if(o.userData.rotor)meshes.push([o.userData.rotor.map.name,o.material.alphaMap?.offset.y])
        })
        return meshes
      })
      assert.equal(stage.length,count)
      assert.ok(Math.abs(stage.find(([k])=>k==='mech-band')[1]-.4)<.001)
      assert.equal(await p.evaluate(()=>preview.getObjectByName('ms_CPgt_zy_245')?.visible),true)
      const capture=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'mech-'+quality+(flat?'-flat':'')+name+'.jpg'})
      }
      await capture('stage')
      await press('.skills button[title="Overcharge!"]')
      await p.waitForFunction(()=>preview.getObjectByName('mech-halo')?.visible)
      assert.equal(await p.evaluate(()=>!!preview.getObjectByName('ms_CPgt_zy_228')?.visible),!low)
      await capture('shield-stage')
      await press('.skills button[title="Robo Smash"]')
      await p.waitForFunction(()=>preview.getObjectByName('ms_CPgt_zy_231')?.visible)
      assert.equal(await p.evaluate(()=>preview.children.filter(m=>m.visible&&m.userData.mechTrack).length),low?1:3)
      await capture('smash-stage')
      await press('.draft .back')
      await p.evaluate(async quality=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const g=new Match(heroes.find(h=>h.id===114),{quality},null,heroes)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4,spawnedAt:0})
        beginRecording(g)
        if(!g.cast(g.player,2,{x:1,y:0}))throw Error('cast failed')
        for(let i=0;i<120;i++){g.tick(1/30);captureFrame(g)}
        if(!g.cast(g.player,0,{x:1,y:0}))throw Error('Overcharge failed')
        for(let i=0;i<60;i++){g.tick(1/30);captureFrame(g)}
        const target=g.heroes[5]
        Object.assign(target,{x:53,y:50,spawnedAt:0})
        g.attack(g.player,target)
        if(!g.player.mechJump)throw Error('Slam failed')
        for(let i=0;i<60;i++){g.tick(1/30);captureFrame(g)}
        if(!g.cast(g.player,1,{x:1,y:0}))throw Error('Robo Smash failed')
        for(let i=0;i<60;i++){g.tick(1/30);captureFrame(g)}
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      },quality)
      await p.waitForFunction(()=>{
        stage.draw(31.35,0)
        return frame.fx.mech
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(t=>{
        stage.draw(t,0)
        return frame.skillScene.children.filter(m=>m.visible&&m.userData.rotor)
          .map(m=>[m.userData.rotor.map.name,...m.quaternion.toArray(),Math.abs(m.scale.x),
            m.material.map.offset.x,m.material.alphaMap?.offset.x,m.material.alphaMap?.offset.y])
      },t)
      assert.deepEqual(await sample(30.55),[])
      const a=await sample(31.35)
      assert.equal(a.length,count,JSON.stringify(a))
      assert.ok(Math.abs(a.find(m=>m[0]==='mech-band')[5]*.8033-4)<.03)
      assert.equal(a.filter(m=>m[0]==='mech-rim').length,2)
      await capture('battle')
      const b=await sample(31.5)
      for(const k of ['mech-rim','mech-band'])assert.notDeepEqual(a.find(m=>m[0]===k),b.find(m=>m[0]===k))
      const pulse=()=>p.evaluate(()=>frame.skillScene.children.filter(m=>m.visible&&
        (m.name==='ms_CPgt_zy_245'||m.name==='mech-flash')).map(m=>[m.name,m.scale.x,m.material.opacity,m.material.map.offset.y]))
      const first=await pulse()
      assert.equal(first.length,low?1:2)
      await sample(33.06)
      assert.deepEqual(await pulse(),[])
      assert.deepEqual((await sample(33.3)).map(m=>m[0]).sort(),low?['mech-rim','mech-rim']:['mech-rim','mech-rim','mech-wind'])
      const last=await pulse()
      assert.equal(last.length,low?1:2)
      assert.notDeepEqual(last,first)
      await capture('last')
      assert.deepEqual(await sample(33.66),[])
      assert.deepEqual(await pulse(),[])
      assert.deepEqual(await sample(31.35),a)
      const skills=t=>p.evaluate(t=>{
        stage.draw(t,0)
        return frame.skillScene.children.filter(m=>m.visible&&(m.userData.mechTrack||m.name==='mech-halo'))
          .map(m=>[m.name,m.material.map.offset.x,m.material.map.offset.y,m.material.opacity,...m.matrixWorld.elements])
      },t)
      const activation=await skills(34.47)
      assert.equal(activation.length,low?1:3,JSON.stringify(activation))
      await capture('shield')
      assert.deepEqual((await skills(35.5)).map(a=>a[0]),['mech-halo'])
      const warning=async t=>(await skills(t)).filter(m=>m[0]!=='mech-halo')
      const early=await warning(36.07)
      const landing=await warning(36.35)
      assert.equal(landing.length,low?1:2)
      const haloAt=async t=>(await skills(t)).find(m=>m[0]==='mech-halo')[17]
      assert.ok(await haloAt(36.35)-await haloAt(35.5)>2)
      await warning(36.35)
      // A full ring in each UV quadrant would paint four disconnected disks.
      assert.ok(await p.evaluate(()=>frame.skillScene.children.filter(m=>m.visible&&
        ['mech-landing','mech-wash'].includes(m.userData.mechTrack)).every(m=>{
          const {position,uv}=m.geometry.attributes,map=m.material.map
          for(let i=0;i<position.count;i++){
            if(Math.hypot(position.getX(i),position.getY(i))>.001)continue
            if(uv.getX(i)*map.repeat.x+map.offset.x!==.5||uv.getY(i)*map.repeat.y+map.offset.y!==.5)return false
          }
          return true
        })))
      assert.equal(landing[0][0],'mianpian_cpmj_xxx_001')
      assert.ok(early[0][4]<landing[0][4])
      assert.ok(Math.abs(landing[0][4]*1.28*52/64-3)<.1)
      await capture('warning')
      assert.deepEqual(await warning(36.7),[])
      assert.deepEqual(await warning(36.35),landing)
      const impact=t=>p.evaluate(t=>{
        stage.draw(t,0)
        const names=['zhaozi_a_0001','ms_CPmj_yl_007','ms_CPgt_zy_243','mech-slam-light']
        return frame.skillScene.children.filter(m=>m.visible&&names.includes(m.name))
          .map(m=>[m.name,m.scale.x,m.material.opacity,m.userData.dissolve?.x])
      },t)
      assert.deepEqual(await impact(36.45),[])
      const crash=await impact(36.65)
      assert.equal(crash.length,low?2:4,JSON.stringify(crash))
      if(!low)assert.ok(await p.evaluate(()=>Math.abs(frame.skillScene.getObjectByName('mech-slam-light').matrixWorld.elements[6])>14))
      await capture('impact')
      const tail=await impact(37.64)
      assert.deepEqual(tail.map(m=>m[0]),['ms_CPmj_yl_007'])
      assert.ok(tail[0][3]>crash.find(m=>m[0]===tail[0][0])[3])
      assert.deepEqual(await impact(38.1),[])
      assert.deepEqual(await impact(36.65),crash)
      assert.deepEqual(await skills(37.2),[])
      assert.deepEqual(await skills(38.21),[])
      const swing=await skills(38.28)
      assert.equal(swing.length,low?1:3)
      const hit=await skills(38.36)
      assert.equal(hit.length,low?1:3)
      assert.notEqual(hit[0][1],swing[0][1])
      await capture('smash')
      assert.equal((await skills(38.85)).length,low?0:1)
      assert.deepEqual(await skills(39.2),[])
      assert.deepEqual(await skills(38.36),hit)
      assert.deepEqual(await skills(34.47),activation)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual(await sample(31.3),await sample(32.1))
      assert.deepEqual(await pulse(),[])
      assert.deepEqual(await skills(38.28),[])
      assert.deepEqual(await skills(34.47),await skills(35.5))
      assert.deepEqual(await warning(36.1),await warning(36.4))
      assert.deepEqual(await impact(36.65),await impact(37.1))
      for(const k of ['inner','wind','veil','shell','gust','wash'])assert.equal(requests.has('mech-'+k+'.png'),!low)
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      console.log(quality,flat?'Canvas':'WebGL','all three abilities, replay and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
