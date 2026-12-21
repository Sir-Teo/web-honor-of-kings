const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const {judgment}=require('../web/assets/echo.json')
const {fan}=require('../web/assets/xiao-qiao.json')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')errors.push(m.text().slice(0,160))})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {groundAspect}=await import('./terrain.js')
      const {Match}=await import('./game.js')
      const {heroes}=await import('./heroes.js')
      const {loadBody}=await import('./models.js')
      const {vortexBlade}=await import('./fan.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {battleSkills}=await import('./battle-skills.js')
      const {frameMotion}=await import('./frame-motion.js')
      const stage=canvasStage('eco')
      stage.setSize(320,200)
      const camera=new T.OrthographicCamera(-17,17,11,-11,.1,200)
      camera.position.set(52,100*groundAspect,50+100*Math.sqrt(1-groundAspect**2))
      camera.lookAt(52,0,50)
      const frame=document.createElement('canvas')
      frame.width=320;frame.height=200
      const ctx=frame.getContext('2d',{willReadFrequently:true})
      const rows=[]
      for(const h of heroes){
        for(let slot=0;slot<3;slot++){
          // Render only the effect scene. No actor or background can
          // contribute to the non-transparent pixel count.
          const scene=new T.Scene(),models=new Map()
          const g=new Match(h,{},null,heroes,null,undefined,null,h)
          const hidden=new Set(),visiblePoint=()=>true
          const frames=frameMotion(g,hidden)
          const effects=battleSkills(scene,g,camera,true,frames)
          await effects.stream(()=>false)
          const [u,v]=g.heroes
          g.bot=g.defend=()=>{}
          g.time=10;g.wave=Infinity
          Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3]})
          Object.assign(v,{x:53,y:50,max:1e5,hp:1e5,exposed:50})
          const cast=g.cast(u,slot,{x:1,y:0,distance:3})
          // The Kaizer projectile is a detachable part of his hero model.
          let blade
          if(!slot&&h.id===193){
            const actor=await loadBody(193)
            blade=vortexBlade(actor.normal)
            scene.add(blade)
          }
          let peak=0,names=new Set()
          for(let n=1;n<=72;n++){
            // These skills empower the next basic attack.
            if(!slot&&n===18&&[166,169].includes(h.id))g.attack(u,v)
            g.tick(1/30)
            if(blade)blade.updateFlight(u.blade,g.time,true)
            if(n%3)continue
            frames.prepare(0,false)
            frames.project(visiblePoint)
            effects.draw(hidden,visiblePoint,models,false,groundAspect)
            const visible=[]
            scene.traverseVisible(m=>{if((m.isMesh||m.isSprite)&&m.material.opacity)visible.push(m.name)})
            if(!visible.length)continue
            ctx.clearRect(0,0,320,200)
            stage.render(scene,camera,(source,light,x,y,w,h)=>{
              ctx.globalCompositeOperation=light?'lighter':'source-over'
              ctx.drawImage(source,x,y,w,h,x,y,w,h)
            },true)
            const pixels=ctx.getImageData(0,0,320,200).data
            let count=0
            for(let j=3;j<pixels.length;j+=4)if(pixels[j]>2)count++
            if(count>peak)peak=count
            if(count)for(const name of visible)names.add(name)
          }
          rows.push({hero:h.name,skill:slot+1,cast,peak,names:[...names]})
        }
      }
      stage.dispose()
      return rows
    })
    assert.ok(rows.length>=63)
    for(const r of rows){
      assert.equal(r.cast,true,JSON.stringify(r))
      assert.ok(r.peak>5,JSON.stringify(r))
      if(r.hero==='Xiao Qiao'&&r.skill===1)assert.ok(r.names.includes(fan.name),JSON.stringify(r))
      if(r.hero==='Gao Changgong'&&r.skill===3)
        assert.ok(r.names.includes('LanLingWang_CPmj_QX_pmq_05'),JSON.stringify(r))
      if(r.hero==='Devara'&&r.skill===2){
        assert.ok(r.names.includes('tuan'))
        assert.ok(r.names.includes(judgment.ring.name))
      }
    }
    assert.deepEqual(errors,[])
    console.log(rows.length,'casts across',rows.length/3,'heroes painted visible Canvas effects')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
