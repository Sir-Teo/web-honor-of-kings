// A released arrow or fan still has a moving bone in its original rig.
// Its hidden vertices must not change the pose scale or cast a shadow.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await page.evaluate(async()=>{
      const {canvasActors}=await import('./canvas-actors.js')
      const {loadBody,animate,motion}=await import('./models.js')
      const {splitArrow}=await import('./archer.js')
      const {splitFan}=await import('./fan.js')
      const {battleShadow}=await import('./battle-shadow.js')
      const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
      const {groundAspect}=await import('./terrain.js')
      const tilt=Math.sqrt(1-groundAspect*groundAspect),rows=[]
      const screen=(u,lift=0)=>[150+(u.x-50)*24,98+((u.y-50)*groundAspect-lift*tilt)*24]
      for(const id of ['archer0','archer1',106]){
        const fan=id===106
        const body=await loadBody(id)
        const unit=fan?{hero:{id}}:{skin:id}
        const weapon=fan?splitFan(body):splitArrow(body)
        const release=hidden=>fan?weapon(hidden):weapon(false,hidden?15:24)
        const bone=body.getObjectByName(fan?'Bip001 Prop1':'Bone06')
        const models=new Map([[unit,body]])
        body.position.set(50,.08,50)
        body.rotation.y=.53
        body.traverse(m=>{if(m.isMesh)m.castShadow=true})
        animate(body,await motion(id,fan?'Idle':'Atk2'),.5,false,true)
        const initial=bone.position.clone()
        const shadows=battleShadow(null),add=shadows.add
        let stamp
        shadows.add=(body,map)=>{
          stamp={width:map.width,height:map.height,depth:map.depth.slice(0,map.width*map.height)}
          add(body,map)
        }
        const actors=canvasActors('standard',null,shadows)
        actors.setResolution(2/3)
        function render(time){
          actors.beginFrame(time,null)
          ctx.clearRect(0,0,300,150)
          actors.shade(ctx,models,screen,24,time,300,150)
          actors.paint(ctx,models,screen,24,time)
          return {...stamp,pixels:ctx.getImageData(0,0,300,150).data}
        }
        const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
        release(true)
        const original=render(1)
        bone.position.x+=25
        bone.position.y+=18
        const moved=render(2)
        bone.position.copy(initial)
        release(false)
        const armed=render(3)
        // Return and release can fall between two scheduled remote poses.
        release(true)
        const thrown=render(3)
        release(false)
        const returned=render(3)
        rows.push({id,width:original.width,height:original.height,
          visible:original.pixels.some((v,i)=>i%4===3&&v>0)&&original.depth.some(Number.isFinite),
          pixels:equal(original.pixels,moved.pixels),
          shadow:original.width===moved.width&&original.height===moved.height&&equal(original.depth,moved.depth),
          distinct:!equal(armed.pixels,original.pixels),
          thrown:equal(original.pixels,thrown.pixels),returned:equal(armed.pixels,returned.pixels)})
      }
      return rows
    })
    for(const row of results){
      assert.ok(row.visible&&row.pixels&&row.shadow&&row.distinct&&row.thrown&&row.returned,JSON.stringify(row))
      console.log(row.id,row.width,row.height,'hidden weapon, pose, shadow and immediate return passed')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
