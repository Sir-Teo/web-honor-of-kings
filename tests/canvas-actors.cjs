const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Compare uncovered pixels and color against the actual textured, skinned
// models with the battle camera, without lights or overlay effects.
async function main(){
  const browser=await launchChrome()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadBody,animate,motion}=await import('./models.js')
      const {heroes,action}=await import('./heroes.js')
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
      const put=CanvasRenderingContext2D.prototype.putImageData
      let shared,capacity
      CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
        if(this.canvas.dataset.actor==='battle'){
          shared??=image.data.buffer
          if(shared!==image.data.buffer)throw Error('Duplicate pose color buffer')
          if(image.width<args[4]||image.height<args[5])throw Error('Clipped actor upload')
          capacity=image.width*image.height
        }
        return put.call(this,image,...args)
      }
      for(const [quality,s] of [['standard',26],['eco',16]]){
        shared=null
        const side=canvas.width=canvas.height=10*s
        renderer.setSize(side,side)
        const cpu=canvasActors(quality)
        const screen=(u,h)=>[side/2+(u.x-50)*s,side/2+((u.y-50)*aspect-h*tilt)*s]
        for(const hero of heroes){
          const {id}=hero
          const body=await loadBody(id)
          body.position.set(50,.08,50)
          body.scale.multiplyScalar(1.25)
          scene.add(body)
          const actors=new Map([[hero,body]])
          const clips=['Idle','Run',action(hero,0)]
          const tracks=await Promise.all(clips.map(key=>motion(id,key)))
          for(const [n,clip] of tracks.entries()){
            body.rotation.y=.72+n*1.9
            body.last=clips[n]
            animate(body,clip,.23)
            renderer.render(scene,camera)
            ctx.clearRect(0,0,side,side)
            ctx.drawImage(renderer.domElement,0,0)
            const ref=ctx.getImageData(0,0,side,side).data
            ctx.clearRect(0,0,side,side)
            cpu.paint(ctx,actors,screen,s,n)
            const test=ctx.getImageData(0,0,side,side).data
            let error=0,common=0,union=0
            for(let i=0;i<ref.length;i+=4){
              const a=ref[i+3]>127,b=test[i+3]>127
              if(a||b)union++
              if(!a||!b)continue
              common++
              for(let j=i;j<i+3;j++)error+=Math.abs(ref[j]-test[j])
            }
            rows.push({quality,id,clip:body.last,capacity,common,coverage:common/union,error:error/(common*3)})
          }
          scene.remove(body)
        }
      }
      renderer.dispose()
      return rows
    })
    assert.equal(results.length,126)
    for(const quality of ['standard','eco']){
      const rows=results.filter(r=>r.quality===quality)
      const buffers=new Map(rows.map(r=>[r.id,r.capacity]))
      const allocated=[...buffers.values()].reduce((sum,n)=>sum+n,0)
      const maximum=buffers.size*(quality==='eco'?144:208)**2
      assert.ok(allocated>0&&allocated<maximum/2,'Actor buffers should follow pose size')
      console.log(quality,allocated,'of',maximum,'depth samples')
      console.log(quality,rows.length,'poses',Math.min(...rows.map(r=>r.coverage)),'minimum coverage',
        Math.max(...rows.map(r=>r.error)),'max mean channel error')
      for(const row of rows)assert.ok(row.common>40&&row.coverage>.72&&row.error<40,JSON.stringify(row))
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
