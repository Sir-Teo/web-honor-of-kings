const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:flat,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.addInitScript(flat=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality:'standard'}))
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
      },flat)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)',
          '    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced,ready:[0,5,6,7].every(i=>models.has(game.heroes[i]))}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const cai=heroes.find(h=>h.id===184)
        const g=new Match(cai)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        for(const [i,x,y] of [[0,40,50],[5,47,50],[6,47,54],[7,50,53]])
          Object.assign(g.heroes[i],{x,y,hp:10000,max:10000,ranks:[1,1,1],spawnedAt:0})
        beginRecording(g)
        if(!g.cast(g.player,1,{x:1,y:0}))throw Error('cast failed')
        for(let i=0;i<70;i++){g.tick(1/30);captureFrame(g)}
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
        window.trailName='caiwenji_attack01_spell02 trail'
      })
      await p.waitForFunction(()=>{
        stage.draw(32.2,0)
        return frame.fx.song&&frame.ready
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(t=>{
        stage.draw(30+t,0)
        const strip=frame.skillScene.getObjectByName(trailName)
        const head=!!frame.skillScene.getObjectByName('caiwenji_attack01_spell02')?.visible
        return {head,points:strip?.visible?Array.from(strip.geometry.attributes.position.array):[]}
      },t)
      const a=await sample(.62)
      assert.ok(a.head&&a.points.length===102&&a.points.every(Number.isFinite))
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'earworm-'+(flat?'canvas':'webgl')+'.jpg'})
      const b=await sample(1.79)
      assert.ok(!b.head&&b.points.length===102)
      assert.deepEqual(await sample(2.25),{head:false,points:[]})
      assert.deepEqual(await sample(1.79),b)
      assert.deepEqual(await sample(.62),a)
      await sample(.1)
      await sample(.47)
      await sample(.59)
      assert.deepEqual(await sample(.62),a)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual(await sample(.62),{head:true,points:[]})
      await p.evaluate(()=>stage.dispose())
      const pair=await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {songEffects}=await import('./song-effects.js')
        const {frameMotion}=await import('./frame-motion.js')
        const {Scene,OrthographicCamera}=await import('./lib/three.module.min.js')
        const h=heroes.find(u=>u.id===184)
        const g=new Match(h,{quality:'standard'},null,heroes,null,undefined,undefined,h)
        const scene=new Scene(),camera=new OrthographicCamera()
        const draw=await songEffects(scene,g,camera)
        for(const u of g.heroes){
          u.ranks=[1,1,1]
          if(!g.cast(u,1,{x:u.team?-1:1,y:0}))throw Error('practice cast failed')
        }
        for(let i=0;i<10;i++)g.tick(1/30)
        const show=()=>true,hidden=new Set(),view=frameMotion(g,hidden)
        view.project(show)
        draw(hidden,show,u=>u,false,view.flight)
        const strips=()=>scene.children.filter(m=>m.name===trailName&&m.visible)
        const [left,right]=strips()
        const independent=left.geometry!==right.geometry&&left.geometry.attributes.position.array[0]!==right.geometry.attributes.position.array[0]
        view.flight.notes.pop()
        draw(hidden,show,u=>u,false,view.flight)
        return [independent,strips().length]
      })
      assert.deepEqual(pair,[true,1])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(flat?'Canvas':'WebGL','Earworm seeking, last-hit fade and reduced motion passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
