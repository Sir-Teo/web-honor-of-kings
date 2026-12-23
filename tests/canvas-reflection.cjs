const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Run identical projected battle vertices through both shading paths.
// A white preview tint and unfiltered map keep the reference independent
// of the deferred battle pass, including at shared edges and hit flashes.
async function compare(ordinary){
  const T=await import('./lib/three.module.min.js')
  const {loadActor,animate,motion}=await import('./models.js')
  const {project,raster}=await import('./canvas-raster.js')
  const camera=new T.OrthographicCamera(-2,2,3,-1,.1,50)
  camera.position.set(0,4,9)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  let immediate=0,deferred=0,draws=0
  const actors=ordinary?[166,129,142,118,169]:[110,'warrior0',537,'wizard1']
  for(const id of actors){
    const body=await loadActor(id,'standard',false)
    animate(body,await motion(id,'Idle'),.42)
    const parts=[]
    body.traverseVisible(m=>{
      if(m.isSkinnedMesh&&(ordinary?m.mobileSkin:m.material.heroLight)&&!m.fabric)parts.push(m)
    })
    if(!parts.length)throw Error('Missing lit mesh '+id)
    for(const scale of [20,30,18]){
      body.scale.set(scale===30?-1:1,1,1)
      body.rotation.y=scale*.13
      body.updateMatrixWorld(true)
      const width=4*scale+1,height=4*scale,stride=width+7
      for(const mesh of parts){
        const points=new Float32Array(mesh.geometry.attributes.position.count*3)
        const material=mesh.material,light=material.heroLight
        let samples
        // Each probe lookup uses the surface gloss once.
        if(!ordinary)material.heroLight={...light,get gloss(){samples++;return light.gloss}}
        const draw=preview=>{
          const data=new Uint8ClampedArray(stride*height*4).fill(13)
          const depth=Float32Array.from({length:stride*height},(_,i)=>i%7?-Infinity:Infinity)
          // Ordinary skins write alpha once per shaded fragment.
          const pixels=ordinary?new Proxy(data,{set(target,key,value){
            if(key%4===3)samples++
            target[key]=value
            return true
          }}):data
          const frame={width,height,scale,left:-2,top:-3,image:{data:pixels},matrix:preview,
            viewMatrix:camera.matrixWorldInverse.elements,hurt:ordinary||scale===30?[.85,.3,.2,.6]:null}
          project(mesh,body.position,points)
          samples=0
          raster(mesh,points,frame,depth,stride)
          return {data,depth,samples}
        }
        const ref=draw(true),battle=draw(false)
        if(!ordinary)material.heroLight=light
        if(!ref.data.every((v,i)=>battle.data[i]===v)||!ref.depth.every((v,i)=>battle.depth[i]===v))
          throw Error('Skin color or depth changed on '+id+' at scale '+scale)
        const visible=battle.depth.reduce((n,z)=>n+Number(Number.isFinite(z)),0)
        if(visible!==battle.samples)throw Error('Expected one shading pass per visible pixel on '+id)
        immediate+=ref.samples
        deferred+=battle.samples
        draws++
      }
    }
  }
  return {immediate,deferred,draws}
}

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    for(const ordinary of [false,true]){
      const result=await page.evaluate(compare,ordinary)
      assert.ok(result.deferred>0&&result.deferred<result.immediate)
      console.log(ordinary?'Lit skins':'Reflective skins','matching Canvas colors and depths',result)
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
