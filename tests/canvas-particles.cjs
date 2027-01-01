const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

// An opaque white alpha mask sends the same sprite through the general
// material path. Compare the actual RGBA and depth before compositing.
async function compareSprites(){
  const T=await import('./lib/three.module.min.js')
  const {raster}=await import('./canvas-raster.js')
  const image=document.createElement('canvas')
  image.width=7
  image.height=5
  const ctx=image.getContext('2d')
  for(let y=0;y<5;y++)for(let x=0;x<7;x++){
    ctx.fillStyle='rgba('+[x*40,y*60,142,((x+3*y)%5)/4].join(',')+')'
    ctx.fillRect(x,y,1,1)
  }
  const white=document.createElement('canvas')
  white.width=white.height=1
  white.getContext('2d').fillStyle='white'
  white.getContext('2d').fillRect(0,0,1,1)
  const mask=new T.CanvasTexture(white)
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(image),color:0xf38563,
    transparent:true,opacity:.69,alphaTest:.18,depthWrite:false,blending:T.AdditiveBlending})
  const geometry=new T.PlaneGeometry()
  geometry.setAttribute('uv',new T.Float32BufferAttribute([-.2,1.2,1,1,0,0,1.25,-.15],2))
  const mesh=new T.Mesh(geometry,material)
  const width=57,height=36,stride=64
  const points=new Float32Array([-6,2,.2,50,-2,.9,3,38,.7,67,33,.4])
  const depth=Float32Array.from({length:stride*height},(_,i)=>i%3===1?.6:-Infinity)
  const initial=depth.slice()
  const draw=alphaMap=>{
    material.alphaMap=alphaMap
    const data=new Uint8ClampedArray(4*stride*height)
    const frame={width,height,left:0,top:0,scale:1,matrix:true,image:{data}}
    for(const clip of [null,new Float32Array([-1,1,.5,-.3])])
      raster(mesh,points,frame,depth,stride,clip)
    if(!initial.every((z,i)=>z===depth[i]))throw Error('Sprite changed depth')
    return data
  }
  function compare(label,green=false){
    const counts=[]
    for(const test of [true,false]){
      material.depthTest=test
      // A separate texture with the same green channel forces a second
      // mask lookup even when the source image is shared.
      const sprite=draw(green?material.map:null),masked=draw(green?material.map.clone():mask)
      if(!sprite.every((v,i)=>v===masked[i]))throw Error(label+' differs from masked material')
      counts.push(sprite.reduce((n,c,i)=>n+Number(i%4===3&&c>0),0))
    }
    if(!counts[0]||counts[0]>=counts[1])throw Error(label+' missing depth coverage')
  }
  compare('Glow')
  compare('Green mask',true)
  material.blending=T.NormalBlending
  compare('Normal blend')
  material.map.wrapS=T.RepeatWrapping
  compare('Horizontal repeat')
  material.map.wrapT=T.RepeatWrapping
  material.map.repeat.set(1.4,.9)
  material.map.offset.set(-.25,.18)
  material.map.rotation=.3
  mesh.userData.sampleCutoff=.35
  compare('Scrolling texture with cutoff')
  mesh.userData.particleBatch=material.vertexColors=true
  geometry.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill([.3,.7,.4,1.7]).flat(),4))
  compare('Bright particles')
  material.blending=T.AdditiveBlending
  compare('Additive particles')
}

async function compareTrails(){
  const T=await import('./lib/three.module.min.js')
  const {raster,project}=await import('./canvas-raster.js')
  const {particleBatch}=await import('./particle-batch.js')
  const white=document.createElement('canvas')
  white.width=white.height=1
  const ctx=white.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,1,1)
  const width=32,height=32,stride=40
  const view={width,height,matrix:new T.Matrix4().elements}
  const data=new Uint8ClampedArray(4*stride*height)
  const frame={...view,left:0,top:0,scale:1,image:{data}}
  const depth=new Float32Array(stride*height).fill(-Infinity)
  const start={x:-1,y:0,z:0,half:1,u:0,r:1,g:.25,b:0,alpha:1}
  const end={...start,x:1,u:1,r:0,b:1,alpha:0}
  for(const additive of [false,true]){
    const batch=particleBatch(new T.Scene(),'trail',new T.CanvasTexture(white),{additive,capacity:1})
    const {mesh}=batch
    // Grow the pool, then draw only one quad from that allocation.
    batch.strip(start,end,0,0,1)
    batch.strip(end,start,0,0,1)
    batch.finish()
    const points=new Float32Array(24).fill(NaN)
    for(const masked of [false,true]){
      mesh.material.alphaMap=masked?new T.CanvasTexture(white):null
      batch.strip(start,end,0,0,1)
      batch.finish()
      project(mesh,null,points,view)
      data.fill(0)
      raster(mesh,points,frame,depth,stride)
      // Both triangles must follow the same continuous linear gradient.
      // The shared diagonal crosses 32 pixel centers. Blend each once.
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const t=(x+.5)/width,offset=4*(y*stride+x)
        const expected=Uint8ClampedArray.of(255*Math.sqrt(1-t),127.5,255*Math.sqrt(t),255*(1-t))
        if(expected.some((v,i)=>data[offset+i]!==v))
          throw Error('Trail at '+[x,y,additive,masked]+' got '+data.slice(offset,offset+4)+' expected '+expected)
      }
      if(!points.subarray(12).every(Number.isNaN))throw Error('Transformed unused particle capacity')
      if(depth.some(z=>z!==-Infinity))throw Error('Trail changed depth')
      // Plain sprites take a separate row shader. Their diagonal must
      // also stay invisible, including under additive blending.
      batch.add(new T.Vector3(),new T.Quaternion(),2,2,0,[255,255,255],.5)
      batch.finish()
      project(mesh,null,points,view)
      data.fill(0)
      raster(mesh,points,frame,depth,stride)
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        if(data[4*(y*stride+x)+3]!==128)throw Error('Sprite seam at '+[x,y,additive,masked])
      }
    }
  }
}

async function main(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.evaluate(compareSprites)
    await page.evaluate(compareTrails)
    const rows=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {groundAspect}=await import('./terrain.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {garudaEffects}=await import('./garuda-effects.js')
      const {dajiPools}=await import('./daji-effects.js')
      const {echoEffects}=await import('./echo-effects.js')
      const {halberdEffects}=await import('./halberd-effects.js')
      const {laneShots}=await import('./lane-shots.js')
      const stage=canvasStage('standard')
      stage.setSize(240,160)
      const camera=new T.OrthographicCamera(-12,12,8,-8,.1,200)
      camera.position.set(50,100*groundAspect,50+100*Math.sqrt(1-groundAspect**2))
      camera.lookAt(50,0,50)
      const surface=document.createElement('canvas')
      const w=surface.width=stage.domElement.width,h=surface.height=stage.domElement.height
      const ctx=surface.getContext('2d',{willReadFrequently:true})
      const p={x:50,y:50,hp:1,team:0,hero:{id:110}}
      const g={time:5,units:[p],player:p,heroes:[p],fx:[],scouts:[],feathers:[],judgments:[]}
      const scene=new T.Scene(),rows=[]
      const seen=()=>true
      function check(label){
        const render=crop=>{
          // One blend pass can upload several disconnected dirty rectangles.
          let area=0,passes=0,rectangles=0,previous
          const modes=[]
          ctx.clearRect(0,0,w,h)
          stage.render(scene,camera,(layer,light,x=0,y=0,width=w,height=h)=>{
            ctx.globalCompositeOperation=light?'lighter':'source-over'
            ctx.drawImage(layer,x,y,width,height,x,y,width,height)
            area+=width*height
            rectangles++
            if(previous!==light){
              previous=light
              modes.push(light?'light':'base')
              passes++
            }
          },crop)
          const pixels=ctx.getImageData(0,0,w,h).data
          let left=0,right=0
          for(let j=3;j<pixels.length;j+=4)if(pixels[j]){
            if(j/4%w<w/2)left++
            else right++
          }
          return {area,passes,rectangles,modes:modes.join('+'),left,right,pixels}
        }
        const reference=render(false),first=render(true),{pixels,...row}=render(true)
        const identical=reference.pixels.every((x,i)=>x===first.pixels[i]&&x===pixels[i])
        rows.push({label,identical,...row,fraction:row.area/(w*h)})
        return pixels
      }
      const draw=await garudaEffects(scene,g,camera)
      const garuda=()=>draw(new Set(),seen,false,undefined,g)
      for(const x of [45,55])g.feathers.push({x,y:50,v:{x:0,y:1},release:4,left:5,flight:{x,y:50,height:1.2,lateral:0,drop:0}})
      garuda()
      check('two feather instances')
      g.feathers=[]
      g.fx=[{kind:'formation',p,start:4.46,r:4,team:0}]
      garuda()
      check('Arrows of Gold')
      g.fx[0].start=1.94
      garuda()
      check('fading formation')
      g.fx=[{kind:'ring',blessing:true,p,start:4.82,r:5}]
      p.wingSpeed=7.82;p.shield=300
      garuda()
      check('Golden Winged Blessing')
      g.fx=[];p.shield=0
      garuda()
      check('hidden')
      p.wingSpeed=0
      garuda()
      p.hero.id=537
      const echo=await echoEffects(scene,g,camera)
      for(const legacy of [false,true]){
        p.thunderCast={origin:{x:46,y:50},length:10,yaw:Math.PI/2,at:4.79,legacy}
        echo(new Set(),seen,false,g)
        check(legacy?'legacy dash':'dash')
      }
      echo(new Set(),seen,true,g)
      check('reduced')
      p.hero.id=123
      p.soulUntil=p.shieldUntil=9
      p.shield=p.soulSize=300
      const lu=await halberdEffects(scene,g)
      lu(new Set(),seen,new Map(),false)
      const sprite=scene.getObjectByName('qiu_an')
      const shell=scene.children.find(m=>m.visible&&m.userData.wind)
      shell.visible=false
      check('billboard')
      sprite.visible=false
      shell.visible=true
      check('masked shield')
      sprite.visible=true
      g.feathers.push({x:46,y:50,v:{x:0,y:1},release:4.89,left:18.72})
      garuda()
      check('opaque then additive')
      lu(new Set([p]),seen,new Map(),false)
      g.feathers=[]
      garuda()
      check('hidden')
      const lanes=await laneShots(scene,g)
      for(const laneType of ['archer','ballista','wizard','cannon','siege','vanguard']){
        g.shots=[0,1].map(team=>({
          laneType,u:{team},x:team?54:46,y:50,v:p,release:4.9,flightDistance:8
        }))
        lanes(seen)
        check(laneType)
      }
      lanes(()=>false)
      check('offscreen')
      const {tyrantEffects}=await import('./tyrant-effects.js')
      g.bosses=[0,1].map(swing=>({buff:'tyrant',hp:1,action:'Atk1',attackAt:4.9,next:6.9,swing,
        x:swing?54:46,y:50,face:{x:0,y:1}}))
      g.settings={quality:'standard'}
      const claws=await tyrantEffects(scene,g,camera)
      claws(seen,false,new Set())
      check('claw trails')
      g.time=5.2
      claws(seen,false,new Set())
      check('claw impact')
      claws(seen,true,new Set())
      check('reduced')
      // Isolate the solid meshes from the additive halo. Both use a
      // crop inside the pink center of a sprite with transparent edges.
      const pools=await dajiPools(scene,'standard')
      for(const name of ['heart','charm']){
        const mesh=pools[name].take()
        mesh.position.set(50,2,50)
        mesh.quaternion.copy(camera.quaternion)
        mesh.rotateX(-Math.PI/2)
        mesh.scale.setScalar(5)
        const pixels=check(name)
        let solid=0,pink=0
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255){
          solid++
          if(pixels[i]>200&&pixels[i+1]>65&&pixels[i+2]>130)pink++
        }
        rows.at(-1).pink=pink/solid
        mesh.visible=false
      }
      stage.dispose()

      // The battle layer scales each crop back to the real viewport.
      // A larger red spell must leave no color in a smaller green one.
      const view=new T.OrthographicCamera(-8,8,5,-5,.1,100)
      view.position.z=8
      const geometry=new T.PlaneGeometry()
      geometry.deleteAttribute('uv')
      const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false})
      const spell=new T.Mesh(geometry,material)
      const width=surface.width=355,height=surface.height=222
      for(const blending of [T.NormalBlending,T.AdditiveBlending]){
        material.blending=blending
        for(const resolution of [.38,.63,1]){
          const buffer=canvasStage('standard')
          buffer.setSize(160,100,false,resolution)
          const render=(size,color)=>{
            ctx.clearRect(0,0,width,height)
            spell.scale.set(size,size,1)
            material.color.setHex(color)
            buffer.render(spell,view,(layer,light,x,y,w,h)=>{
              ctx.globalCompositeOperation=light?'lighter':'source-over'
              const sx=width/layer.width,sy=height/layer.height
              ctx.drawImage(layer,x,y,w,h,x*sx,y*sy,w*sx,h*sy)
            },true)
            return ctx.getImageData(0,0,width,height).data
          }
          const fresh=render(2,0x00ff00)
          const large=render(4,0xff0000)
          const reused=render(2,0x00ff00)
          const center=4*(Math.floor(height/2)*width+Math.floor(width/2))
          if(!fresh[center+1]||!large[center]||!fresh.every((v,i)=>v===reused[i]))
            throw Error('Stale effect pixels at scale '+resolution+' with blending '+blending)
          buffer.dispose()
        }
      }
      geometry.dispose()
      material.dispose()
      return rows
    })
    console.table(rows)
    for(const r of rows){
      assert.ok(r.identical,r.label)
      if('pink' in r)assert.ok(r.pink>.98,JSON.stringify(r))
      if(['reduced','hidden','offscreen'].includes(r.label))assert.equal(r.passes,0)
      else{
        assert.ok(r.left>5&&r.right>5,r.label)
        assert.ok(r.fraction<.45,r.label)
      }
    }
    assert.equal(rows.find(r=>r.label==='opaque then additive').passes,2)
    for(const label of ['archer','ballista','cannon','siege']){
      const row=rows.find(r=>r.label===label)
      assert.equal(row.modes,'base+light',label)
      assert.equal(row.passes,2,label)
      assert.equal(row.rectangles,4,label+' separates both projectiles in each pass')
    }
    for(const label of ['claw trails','claw impact'])
      assert.equal(rows.find(r=>r.label===label).modes,'base+light',label)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
