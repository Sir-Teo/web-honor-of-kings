// Read the composited core at a known world location in a frozen match.
// With Low graphics there is no idle flare that could hide a stale mesh.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Compare the same fracture pose with and without the APK RGB correction.
// Keep the beam, particles and HUD out of the pixel counts.
async function checkFracture(page,canvas){
  const results=await page.evaluate(async canvas=>{
    const T=await import('./lib/three.module.min.js')
    const {canvasStage}=await import('./canvas-stage.js')
    const {loadBody,motion,animate}=await import('./models.js')
    const {crystalStart}=await import('./crystal-break.js')
    const stage=canvas?canvasStage('standard'):new T.WebGLRenderer({alpha:true})
    const size=384,ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
    ctx.canvas.width=ctx.canvas.height=size
    stage.setSize(size,size,false)
    const camera=new T.OrthographicCamera(-4,4,4,-4,.1,80)
    camera.position.set(0,12,8)
    camera.lookAt(0,2,0)
    const results=[]
    for(const key of ['crystal0','crystal1']){
      const [body,dead]=await Promise.all([loadBody(key),motion(key,'Dead')])
      body.scale.x=1
      animate(body,dead,crystalStart+.72,false,true)
      const scene=new T.Scene().add(body)
      const mesh=body.children.find(m=>m.isSkinnedMesh)
      mesh.material.map.wrapS=mesh.material.map.wrapT=T.RepeatWrapping
      const lighting=mesh.geometry.attributes.structureLight
      const draw=attribute=>{
        mesh.geometry.setAttribute('structureLight',attribute)
        stage.render(scene,camera)
        ctx.clearRect(0,0,size,size)
        ctx.drawImage(stage.domElement,0,0)
        return ctx.getImageData(0,0,size,size).data
      }
      const a=draw(new T.BufferAttribute(new Int16Array(4*lighting.count),4,true))
      const b=draw(lighting)
      let covered=0,changed=0,mask=0
      for(let i=0;i<a.length;i+=4){
        if(a[i+3]!==b[i+3])mask++
        if(!a[i+3])continue
        covered++
        if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>3)changed++
      }
      results.push({key,covered,changed,mask})
    }
    stage.dispose()
    return results
  },canvas)
  for(const {key,covered,changed,mask} of results){
    assert.equal(mask,0,key+' silhouette changed')
    assert.ok(covered>10000&&changed>covered*.65,key+' shaded pixels '+changed+'/'+covered)
  }
}

async function run(canvas){
  const browser=await launchChrome({canvas})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(15000)
    await page.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'})))
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.click('#play')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.time=50
        window.tower=this.defenses.find(u=>u.team===1&&u.lane===1&&u.tier===3)
        Object.assign(this.player,{x:tower.x-3,y:tower.y+2})
      }
    })
    await page.click('.confirm button')
    await page.waitForSelector('#score b')
    const point=await page.evaluate(async canvas=>{
      const {battleProjection}=await import('./battle-projection.js')
      const {project}=battleProjection(1280,720,1280/45,!canvas)
      const [x,y]=project(3-.30*Math.cos(tower.yaw),-2-.30*Math.sin(tower.yaw),4.48)
      return {x:Math.round(x),y:Math.round(y)}
    },canvas)
    const {x,y}=point
    const sample=async()=>{
      const bytes=await page.screenshot({clip:{x:x-9,y:y-9,width:18,height:18}})
      return page.evaluate(async png=>{
        const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob())
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.drawImage(image,0,0)
        const rgba=ctx.getImageData(0,0,18,18).data
        let red=0
        for(let i=0;i<rgba.length;i+=4)if(rgba[i]-rgba[i+1]>75&&rgba[i]>170)red++
        return red
      },bytes.toString('base64'))
    }
    // The Canvas fallback queues structures separately from the first HUD.
    let lit=0
    for(let i=0;i<35&&lit<30;i++)lit=await sample()
    assert.ok(lit>=30,'Expected a glowing red core, got '+lit+' pixels')
    await page.evaluate(()=>tower.stun=52)
    const dark=await sample()
    assert.ok(dark<lit/3,'Disrupt did not extinguish the core '+[dark,lit])
    await page.evaluate(()=>game.time=52)
    assert.ok(await sample()>=lit*.95,'Stale disabled pose')
    // Pick the top edge of the floating orb, outside the old trunk circle.
    await page.mouse.click(x,y-8,{button:'right'})
    await page.waitForFunction(()=>game.input.order?.target===tower)
    await page.keyboard.press('x')
    await page.evaluate(()=>{tower.hp=0;tower.destroyedAt=51})
    await page.mouse.click(x,y-8,{button:'right'})
    assert.ok(await page.evaluate(()=>!game.input.order?.target))
    await checkFracture(page,canvas)
    assert.deepEqual(errors,[])
    console.log(canvas?'Canvas':'WebGL','powered / disabled core pixels',lit,dark,'and tower targeting passed')
  }finally{await browser.close()}
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1})
