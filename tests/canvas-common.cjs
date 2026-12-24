const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const result=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {groundAspect}=await import('./terrain.js')
      const {battleSkills}=await import('./battle-skills.js')
      const {frameMotion}=await import('./frame-motion.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {heroes}=await import('./heroes.js')
      const {Match}=await import('./game.js')
      const g=new Match(heroes[0],{},null,heroes)
      const p=g.player
      p.common='smite'
      // The field streams only the effects equipped by this draft.
      g.heroes[1].common='execute'
      g.heroes[2].common='cleanse'
      g.heroes[3].common='intimidate'
      g.time=45
      Object.assign(p,{x:50,y:50,spawn:{x:50,y:50},face:{x:1,y:0}})
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,200)
      camera.position.set(50,100*groundAspect,50+100*Math.sqrt(1-groundAspect**2))
      camera.lookAt(50,0,50)
      const hidden=new Set(),frames=frameMotion(g,hidden)
      const skills=battleSkills(scene,g,camera,true,frames)
      await skills.stream(()=>false)
      const stage=canvasStage('standard')
      stage.setSize(240,168)
      const w=stage.domElement.width,h=stage.domElement.height
      const surface=document.createElement('canvas')
      surface.width=w;surface.height=h
      const ctx=surface.getContext('2d',{willReadFrequently:true})
      const seen=u=>Math.abs(u.x-50)<9&&Math.abs(u.y-50)<9
      function pixels(only){
        ctx.clearRect(0,0,w,h)
        stage.render(only||scene,camera,(layer,light,x,y,width,height)=>{
          ctx.globalCompositeOperation=light?'lighter':'source-over'
          ctx.drawImage(layer,x,y,width,height,x,y,width,height)
        },true)
        return ctx.getImageData(0,0,w,h).data
      }
      const count=data=>{
        let lit=0
        for(let i=0;i<data.length;i+=4)if(data[i+3]>4&&data[i]+data[i+1]+data[i+2]>12)lit++
        return lit
      }
      const rows={}
      function draw(reduced=false,concealed=[]){
        hidden.clear()
        for(const u of concealed)hidden.add(u)
        frames.prepare(0,false)
        frames.project(seen)
        skills.draw(hidden,seen,new Map(),reduced,groundAspect)
      }
      function check(label,reduced,concealed){
        draw(reduced,concealed)
        rows[label]=count(pixels())
      }
      const clear=()=>{
        g.fx=[]
        draw()
        if(count(pixels()))throw Error('Stale effect after '+Object.keys(rows).at(-1))
      }
      check('empty')
      g.time=.44
      check('birth')
      check('reduced birth',true)
      g.time=45
      p.spawnedAt=44.7
      check('fountain revival')
      check('reduced fountain revival',true)
      p.spawnedAt=0
      clear()
      p.recall=51
      check('recall')
      const group=scene.getObjectByName('Recall channel')
      const column=group.children.find(m=>m.material.alphaMap)
      rows.column=count(pixels(column))
      p.recall=45.1
      check('lift')
      const ring=group.getObjectByName('Recall ring')
      const rotation=ring.rotation.y
      check('steady recall',true)
      if(!rotation||ring.rotation.y)throw Error('Unexpected recall rotation')
      p.recall=0
      clear()
      p.returnedAt=44.9
      check('arrival')
      p.returnedAt=null
      clear()
      p.azure=110
      check('azure')
      const crystal=scene.children.find(o=>o.visible&&o.userData.crystalFade)
      const highlight=pixels(crystal)
      rows.highlight=count(highlight)
      crystal.userData.crystalFade.threshold=1
      if(count(pixels(crystal)))throw Error('Crystal threshold ignored')
      p.azure=0
      p.crimson=110
      check('crimson')
      check('concealed',false,new Set([p]))
      p.crimson=0
      clear()
      p.roam={aura:true,tier:3}
      g.roaming[0].drops.push({x:50,y:50,start:44})
      check('coin')
      g.roaming[0].drops=[]
      clear()
      p.teleport={u:p,v:{x:53,y:50,hp:1},end:46,duration:3}
      check('teleport')
      p.teleport=null
      clear()
      p.sanctuary={x:50,y:50}
      p.deadUntil=46
      check('sanctuary')
      p.sanctuary=null
      p.revivedAt={time:44.8,x:50,y:50}
      check('revived')
      p.revivedAt=null
      clear()
      for(const [common,timer] of [['cleanse','purifyUntil'],['frenzy','rageUntil'],['sprint','sprintUntil']]){
        p.common=common
        p[timer]=46
        p.moving=common==='sprint'
        check(common)
        check('reduced '+common,true)
        p[timer]=0
        clear()
      }
      p.common='intimidate'
      p.moving=false
      p.guardUntil=48
      check('guard')
      check('steady guard',true)
      check('hidden guard',false,[p])
      p.guardUntil=0
      clear()
      for(const spell of ['execute','stun','intimidate','smite','healing']){
        const effect=g.effect(['smite','healing'].includes(spell)?spell:'ring',p,p,'#ff8877',.46,4)
        effect.start=g.time-.16
        if(spell==='healing')Object.assign(effect,{target:p,life:p.life,source:'heal'})
        else if(spell!=='smite')effect.areaSpell=spell
        check(spell)
        check('reduced '+spell,true)
        clear()
      }
      stage.dispose()
      return rows
    })
    console.log(result)
    for(const [label,n] of Object.entries(result)){
      if(['empty','concealed','hidden guard'].includes(label))assert.equal(n,0,label)
      else assert.ok(n>8,label+' painted '+n+' pixels')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
