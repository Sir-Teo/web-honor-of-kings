const {chromium}=require('playwright')
const assert=require('node:assert/strict')

// Render the same pose with and without enemy shadows, then substitute
// triangle normals for the APK data. Read pixels before HUD composition.
function measure(renderer,scene,camera,actor){
  if(!window.sampleShadow)return
  const image=document.createElement('canvas')
  image.width=renderer.domElement.width;image.height=renderer.domElement.height
  const ctx=image.getContext('2d')
  function pixels(){
    renderer.render(scene,camera)
    ctx.drawImage(renderer.domElement,0,0)
    return ctx.getImageData(0,0,image.width,image.height).data
  }
  const casters=[]
  actor.traverse(m=>{if(m.castShadow)casters.push(m)})
  const lit=pixels()
  for(const m of casters)m.castShadow=false
  const clear=pixels()
  for(const m of casters)m.castShadow=true
  const originals=new Map()
  actor.traverse(m=>{
    if(!m.isSkinnedMesh)return
    originals.set(m,m.geometry)
    m.geometry=m.geometry.clone()
    m.geometry.deleteAttribute('normal')
    m.geometry.computeVertexNormals()
  })
  const triangles=pixels()
  for(const [mesh,geometry] of originals){
    mesh.geometry.dispose()
    mesh.geometry=geometry
  }
  let shading=0
  for(let i=0;i<lit.length;i+=4)if(Math.abs(triangles[i+1]-lit[i+1])>3)shading++
  let darker=0
  for(let i=0;i<lit.length;i+=4)if(clear[i+1]-lit[i+1]>5)darker++
  // Lift the actor above the rock beside mid lane. Toggle just the prop
  // receivers, leaving ground and caster unchanged between the two samples.
  let rock=0
  if(actor.visible&&renderer.shadowMap.enabled){
    const props=scene.children.filter(m=>m.receiveShadow&&m.name.includes('Rock'))
    const position=actor.position.clone()
    actor.position.set(59,7,47.6)
    const shaded=pixels()
    for(const mesh of props)mesh.receiveShadow=false
    const bare=pixels()
    for(const mesh of props)mesh.receiveShadow=true
    actor.position.copy(position)
    for(let i=1;i<shaded.length;i+=4)if(bare[i]-shaded[i]>5)rock++
  }
  const light=scene.children.find(m=>m.isDirectionalLight)
  const resolve=window.sampleShadow
  window.sampleShadow=null
  resolve({rock,visible:actor.visible,shading,darker,enabled:renderer.shadowMap.enabled,size:light?.shadow.map?.width||0})
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [quality,width,height] of [['eco',740,320],['standard',844,390],['high',1000,600]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:quality!=='high'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          window.match=game;
          (${measure.toString()})(renderer,scene,camera,models.get(game.heroes[5]))
          renderer.render(scene,camera)`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          this.time=15
          Object.assign(this.player,{x:50,y:50})
          Object.assign(this.heroes[5],{x:55,y:50,face:{x:-1,y:1}})
        }
      })
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.match?.time===15)
      const sample=hidden=>p.evaluate(hidden=>{
        window.match.heroes[5].hiddenUntil=hidden?30:0
        return new Promise(resolve=>{window.sampleShadow=resolve})
      },hidden)
      const seen=await sample(false),hidden=await sample(true)
      assert.deepEqual(errors,[])
      assert.equal(seen.visible,true)
      assert.equal(seen.enabled,quality!=='eco')
      assert.equal(seen.size,{eco:0,standard:512,high:1024}[quality])
      assert.ok(quality==='eco'?seen.darker===0:seen.darker>8,JSON.stringify(seen))
      assert.ok(quality==='eco'?seen.shading===0:seen.shading>8,JSON.stringify(seen))
      assert.ok(quality==='eco'?seen.rock===0:seen.rock>8,JSON.stringify(seen))
      assert.equal(hidden.shading,0)
      assert.equal(hidden.visible,false)
      assert.equal(hidden.darker,0)
      console.log(quality,'normal shading pixels',seen.shading,'shadow pixels',seen.darker,'rock',seen.rock,'hidden',hidden.darker)
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
