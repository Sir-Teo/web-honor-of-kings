const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Hold the pose and camera still. Compare the pixels before, during and
// immediately after a real damage event, including a recycled Canvas pose.
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadBody,animate,motion}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {heroes}=await import('./heroes.js')
      const {Match}=await import('./game.js')
      const {bindHurt,updateHurt}=await import('./hurt.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {groundAspect:aspect}=await import('./terrain.js')
      const tilt=Math.sqrt(1-aspect*aspect)
      const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const camera=new T.OrthographicCamera(-5,5,5,-5,.1,220)
      camera.position.set(50,80*aspect,50+80*tilt)
      camera.lookAt(50,0,50)
      const canvas=document.createElement('canvas')
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const scene=new T.Scene()
      const rows=[]
      for(const [quality,s] of [['standard',26],['eco',16]]){
        const side=canvas.width=canvas.height=10*s
        renderer.setSize(side,side)
        const cpu=canvasActors(quality)
        const screen=(u,h)=>[side/2+(u.x-50)*s,side/2+((u.y-50)*aspect-h*tilt)*s]
        for(const hero of heroes){
          const {id}=hero
          const game=new Match(hero),unit=game.player
          unit.shield=0
          const body=await loadBody(id,false,quality!=='eco')
          body.position.set(50,.08,50)
          body.scale.multiplyScalar(1.25)
          body.rotation.y=.72
          body.last='Idle'
          lightBody(body,quality)
          bindHurt(body)
          animate(body,await motion(id,'Idle'),.23)
          scene.add(body)
          const actors=new Map([[unit,body]])
          function sample(t,reduced=false){
            updateHurt(body,unit,t,reduced)
            renderer.render(scene,camera)
            ctx.clearRect(0,0,side,side)
            ctx.drawImage(renderer.domElement,0,0)
            const gpu=ctx.getImageData(0,0,side,side).data
            ctx.clearRect(0,0,side,side)
            cpu.paint(ctx,actors,screen,s,t)
            return [gpu,ctx.getImageData(0,0,side,side).data]
          }
          const before=sample(1)
          game.time=1.1
          game.hurt(game.heroes[5],unit,20,false,true)
          const red=sample(1.14)
          const still=sample(1.15,true)
          const after=sample(1.3)
          for(const [i,base] of before.entries()){
            let changed=0,green=0,residue=0,visible=0
            for(let j=0;j<base.length;j+=4){
              if(base[j+3]<100)continue
              visible++
              if(red[i][j]-base[j]>12)changed++
              if(red[i][j+1]-base[j+1]>12)green++
              if(still[i][j]!==base[j]||after[i][j]!==base[j])residue++
            }
            rows.push({id,quality,renderer:i?'Canvas':'WebGL',visible,changed,green,residue})
          }
          scene.remove(body)
        }
      }
      renderer.dispose()
      return rows
    })
    assert.deepEqual(errors,[])
    assert.equal(results.length,84)
    for(const row of results){
      assert.ok(row.visible>40&&row.changed>5&&row.changed>row.green&&!row.residue,JSON.stringify(row))
    }
    console.log('All 21 heroes · Canvas and WebGL · Standard and Eco · impact, reduced motion and cleanup passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
