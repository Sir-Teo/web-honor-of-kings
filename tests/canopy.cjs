const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [quality,shadows,missing] of [['eco',false],['standard',true],['high',false],['high',true],['high',true,true]]){
      const page=await browser.newPage({viewport:{width:640,height:480}})
      const errors=[],masks=[],canopy=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      page.on('request',r=>{if(r.url().endsWith('/grass.bin'))masks.push(r.url())})
      page.on('request',r=>{if(r.url().includes('/terrain/canopy.'))canopy.push(r.url())})
      if(missing)await page.route('**/terrain/canopy.bin',route=>route.fulfill({body:'incomplete'}))
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const result=await page.evaluate(async([quality,shadows])=>{
        const T=await import('./lib/three.module.min.js')
        const {surface,landscape}=await import('./terrain.js')
        const {shadowStage}=await import('./lighting.js')
        const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
        renderer.setSize(640,480)
        document.body.replaceChildren(renderer.domElement)
        const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7.5,-7.5,.1,50)
        camera.position.set(37,20,44)
        camera.lookAt(37,0,32)
        if(shadows)shadowStage(scene,renderer,quality).follow(37,32)
        const update=await landscape(scene,await surface(quality==='high'?'ground-hd':'ground'),quality,shadows)
        const gl=renderer.getContext()
        function frame(t,reduced=false){
          update?.(t,[],new Set(),()=>true,reduced)
          renderer.render(scene,camera)
          const rgba=new Uint8Array(640*480*4)
          gl.readPixels(0,0,640,480,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
          return rgba
        }
        const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0)
        const meshes=scene.children.filter(m=>m.isMesh)
        for(const m of meshes)if(/MYHD(Tree_|Foliage)/.test(m.name)&&m.material.alphaTest!==.23)
          throw Error('Unexpected leaf cutoff for '+m.name)
        for(const m of meshes)m.visible=m.name.includes('MYHDTree_')
        let pinned=0,lightRange=0
        const weighted=meshes.filter(m=>m.visible).reduce((n,m)=>{
          const {position,branchWind,leafMotion}=m.geometry.attributes
          if(!branchWind)return n
          if(branchWind.count!==position.count||leafMotion.count!==position.count)throw Error('Missing tree vertices')
          if(!(branchWind.array instanceof Int16Array)||branchWind.itemSize!==4||
             !(leafMotion.array instanceof Uint8Array)||leafMotion.itemSize!==2)throw Error('Expected ten bytes per tree vertex')
          for(let i=0;i<position.count;i++){
            if(!branchWind.getX(i)&&!branchWind.getY(i)&&!branchWind.getZ(i))pinned++
            lightRange|=1<<leafMotion.getY(i)
          }
          return n+branchWind.count
        },0)
        if(weighted&&(!pinned||pinned>=weighted||lightRange!==65535))throw Error('Missing bend weights or canopy exposure')
        const moving=diff(frame(1),frame(2))
        const still=diff(frame(1,true),frame(2,true))
        for(const m of meshes)m.visible=m.name.includes('TreeTrunk')
        const trunks=diff(frame(1),frame(2))
        const background=scene.background
        for(const m of meshes)m.visible=m.name.startsWith('PGD_railRed_01_04_')
        scene.background=new T.Color(0)
        camera.position.set(99,22,62)
        camera.lookAt(99,2,50)
        const gate=frame(2)
        let pixels=0,light=0
        for(let i=0;i<gate.length;i+=4){
          if(!gate[i])continue
          pixels++
          light+=gate[i]+gate[i+1]+gate[i+2]
        }
        scene.background=background
        for(const m of meshes)m.visible=true
        camera.position.set(37,20,44)
        camera.lookAt(37,0,32)
        frame(2)
        return {moving,still,trunks,weighted,pixels,brightness:Math.round(light/(3*pixels))}
      },[quality,shadows])
      console.log(quality,shadows,result)
      assert.equal(masks.length,quality==='eco'?0:1)
      assert.equal(canopy.length,quality==='high'?2:0)
      assert.equal(result.weighted,quality==='high'&&!missing?90810:0)
      assert.equal(result.still+result.trunks,0)
      assert.ok(result.pixels>5000)
      assert.ok(result.brightness>45&&result.brightness<110)
      if(quality==='high')assert.ok(result.moving>100)
      else assert.equal(result.moving,0)
      assert.deepEqual(errors,[])
      if(process.env.CAPTURE)await page.screenshot({path:'.work/canopy-'+quality+'.jpg'})
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
