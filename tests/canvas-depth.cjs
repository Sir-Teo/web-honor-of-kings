const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {loadBody,motion,animate}=await import('./models.js')
      const {groundAspect:aspect}=await import('./terrain.js')
      const tilt=Math.sqrt(1-aspect*aspect)
      const axis=new T.Vector3(0,aspect,tilt)
      const image=await new T.TextureLoader().loadAsync('./assets/heads/166.png')
      const badge=new T.Sprite(new T.SpriteMaterial({map:image,depthWrite:false}))
      badge.scale.setScalar(12)
      const scene=new T.Scene()
      scene.add(badge)
      const rows=[]
      for(const [w,h,s,quality,resolution=1] of [
        [740,320,17,'eco'],[390,844,25,'standard'],[1240,735,43,'high'],
        [844,390,21,'standard',2/3]
      ]){
        const camera=new T.OrthographicCamera(-w/(2*s),w/(2*s),h/(2*s),-h/(2*s),.1,220)
        const focus=new T.Vector3(56,0,47)
        camera.position.copy(focus).addScaledVector(axis,80)
        camera.lookAt(focus)
        const stage=canvasStage(quality),actors=canvasActors(quality,camera)
        stage.setSize(w,h)
        if(resolution<1){
          const full=stage.domElement.width
          stage.setSize(w,h,false,resolution)
          actors.setResolution(resolution)
          if(Math.abs(stage.domElement.width-full*resolution)>1)throw Error('Incorrect scaled effect size')
        }
        const width=stage.domElement.width,height=stage.domElement.height
        const actor=document.createElement('canvas')
        actor.width=width;actor.height=height
        const ctx=actor.getContext('2d',{willReadFrequently:true})
        ctx.scale(width/w,height/h)
        const screen=(u,b)=>[w/2+(u.x-focus.x)*s,h/2+((u.y-focus.z)*aspect-b*tilt)*s]
        const effect=stage.domElement.getContext('2d')
        function render(distance,depthTest=true){
          badge.position.copy(focus).addScaledVector(axis,distance)
          badge.material.depthTest=depthTest
          stage.render(scene,camera,null,false,undefined,actors.writeDepth)
          return effect.getImageData(0,0,width,height).data
        }
        // Cropping the camera must sample exactly the same pose columns.
        // Start narrow, grow the scratch buffer, then reuse it on both edges.
        function checkClipping(){
          const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements
          const sample=(left,w)=>{
            const matrix=m.slice()
            matrix[0]*=width/w
            matrix[12]=(1+m[12])*width/w-1-2*left/w
            const data=new Float32Array(w*height).fill(-Infinity)
            actors.writeDepth({width:w,height,matrix},data)
            return data
          }
          const split=Math.floor(width/2)
          const right=sample(split,width-split),full=sample(0,width),left=sample(0,split)
          let visible=0
          for(let y=0;y<height;y++)for(let x=0;x<width;x++){
            const d=x<split?left[y*split+x]:right[y*(width-split)+x-split]
            if(d!==full[y*width+x])throw Error('Clipped depth changed at '+[x,y])
            if(Number.isFinite(d))visible++
          }
          if(!visible)throw Error('Missing actor depth')
        }
        for(const id of [166,174,184]){
          const body=await loadBody(id),models=new Map([[{hero:{id}},body]])
          const clips=await Promise.all(['Idle','Run'].map(key=>motion(id,key)))
          for(const [n,time] of [1,1.001,1.3].entries()){
            // The second frame moves the cached pose without reskinning.
            body.position.set(focus.x-1.3+n,.1+.43*n,focus.z+.45*n)
            if(n!==1){
              body.last=n?'Run':'Idle'
              body.rotation.y=.6+n
              animate(body,clips[n?1:0],.23)
            }
            ctx.clearRect(0,0,w,h)
            actors.paint(ctx,models,screen,s,time)
            if(n===0||n===1)checkClipping()
            const pose=ctx.getImageData(0,0,width,height).data
            const behind=render(-12),front=render(12),always=render(-12,false)
            let blocked=0,common=0,union=0,changed=0
            for(let i=3;i<front.length;i+=4){
              if(front[i]!==always[i])changed++
              if(front[i]<200)continue
              const hit=pose[i]>=128,cut=behind[i]===0
              if(cut)blocked++
              if(hit&&cut)common++
              if(hit||cut)union++
            }
            rows.push({quality,resolution,id,n,blocked,overlap:common/union,changed})
          }
          body.visible=false
          actors.paint(ctx,models,screen,s,1.4)
          const empty=render(-12),always=render(-12,false)
          if(!empty.every((v,i)=>v===always[i]))throw Error('Invisible actor retained depth')
        }
        stage.dispose()
      }
      return rows
    })
    console.table(rows)
    for(const row of rows){
      assert.ok(row.overlap>.9&&row.blocked>80,JSON.stringify(row))
      assert.equal(row.changed,0)
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
