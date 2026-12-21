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
          .replace('let t=(now-played)/1000','let t=skillSlot===1 ? .39 : skillSlot===2 ? .61 : (now-played)/1000')
          .replace('renderer.render(scene,camera)','window.preview=model.shields;window.heroModel=model;renderer.render(scene,camera)')
          :source.replace('    poseActors(t,visible)','    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced}')
        await route.fulfill({response,body})
      })
      const press=s=>flat?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.skills button[title="Whirling Strike"]')
      await p.waitForFunction(()=>window.preview?.visible)
      const mesh=low?'yasedun_van_CPhgz_lwg_01':'yasedun_van_01'
      const count=low?1:3
      assert.equal(await p.evaluate(mesh=>preview.children.filter(o=>o.visible&&o.name===mesh).length,mesh),count)
      const capture=async name=>{
        const tier=low&&!flat?'eco-desktop':quality
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'whirl-'+tier+name+'.jpg'})
      }
      await capture('stage')
      const floor='yuanxuanze_van_01'
      const wall=low?'yase_Cylinder_CPhgz_wzj_001_globle':'yuanzhu_van_01'
      await press('.skills button[title="Might of Excalibur"]')
      await p.waitForFunction(names=>names.every(n=>heroModel.getObjectByName(n)?.visible),[floor,wall])
      await capture('seal-stage')
      await press('.draft .back')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const g=new Match(heroes[0],{},null,heroes)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4,spawnedAt:0})
        beginRecording(g)
        if(!g.cast(g.player,1,{x:1,y:0}))throw Error('cast failed')
        for(let i=0;i<160;i++){g.tick(1/30);captureFrame(g)}
        Object.assign(g.heroes[5],{x:g.player.x+4,y:g.player.y,shield:0,spawnedAt:0})
        if(!g.cast(g.player,2,{x:1,y:0}))throw Error('leap failed')
        for(let i=0;i<175;i++){
          g.tick(1/30)
          captureFrame(g)
          window.contact??=g.fx.find(f=>f.arthur==='seal')?.start
        }
        if(!window.contact)throw Error('no seal recorded')
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      })
      await p.waitForFunction(()=>{
        stage.draw(30.39,0)
        return frame.fx.arthur
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(({t,mesh})=>{
        stage.draw(t,0)
        const group=frame.skillScene.getObjectByName(mesh).parent
        if(!group.visible)return []
        return group.children.filter(m=>m.visible).map(m=>[m.name,...m.position.toArray(),...m.quaternion.toArray(),m.scale.x,m.material.opacity])
      },{t,mesh})
      const a=await sample(30.39)
      assert.equal(a.length,count+1)
      await capture('battle')
      assert.notDeepEqual(await sample(31.1),a)
      assert.equal((await sample(34.95)).length,count)
      assert.deepEqual(await sample(35.1),[])
      assert.deepEqual(await sample(30.39),a)
      const seal=t=>p.evaluate(({t,names})=>{
        stage.draw(window.contact+t,0)
        return frame.skillScene.children.filter(m=>m.visible&&names.includes(m.name))
          .map(m=>[m.name,m.scale.x,m.scale.z,m.material.map.offset.y,m.material.opacity,
            ...m.position.toArray(),...m.material.map.repeat.toArray()])
      },{t,names:[floor,wall,'guang_van_01','liu_van_02','daoguang_van_11']})
      assert.deepEqual(await seal(-.05),[])
      const impact=await seal(.24)
      assert.equal(impact.length,3,JSON.stringify(impact))
      assert.ok(impact.some(([name,width])=>name===floor&&Math.abs(width-3.5)<.0001))
      assert.deepEqual(impact.find(m=>m[0]===floor).slice(-2),[.5,.5])
      await capture('seal-impact')
      const field=await seal(1.2)
      assert.equal(field.length,low?3:2)
      await capture('seal-field')
      if(low)assert.notEqual(impact.find(m=>m[0]===wall)[3],field.find(m=>m[0]===wall)[3])
      assert.deepEqual(await seal(5.1),[])
      assert.deepEqual(await seal(.24),impact)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual((await sample(31.3)).slice(0,count),(await sample(32.4)).slice(0,count))
      assert.deepEqual(await seal(.05),await seal(.24))
      assert.equal(requests.has('excalibur-low.json'),low)
      assert.equal(requests.has('excalibur.json'),!low)
      assert.equal(requests.has('arthur-whirl.json'),!low)
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      console.log(quality,flat?'Canvas':'WebGL','preview, replay timing, rewind and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
