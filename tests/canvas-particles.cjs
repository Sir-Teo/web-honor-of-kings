const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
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
          let area=0,passes=0
          ctx.clearRect(0,0,w,h)
          stage.render(scene,camera,(layer,light,x=0,y=0,width=w,height=h)=>{
            ctx.globalCompositeOperation=light?'lighter':'source-over'
            ctx.drawImage(layer,x,y,width,height,x,y,width,height)
            area+=width*height
            passes++
          },crop)
          const pixels=ctx.getImageData(0,0,w,h).data
          let left=0,right=0
          for(let j=3;j<pixels.length;j+=4)if(pixels[j]){
            if(j/4%w<w/2)left++
            else right++
          }
          return {area,passes,left,right,pixels}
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
    for(const label of ['archer','ballista','cannon','siege'])
      assert.equal(rows.find(r=>r.label===label).passes,2,label)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
