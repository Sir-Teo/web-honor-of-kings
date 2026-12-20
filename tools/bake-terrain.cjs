// Render the existing APK terrain once for browsers without a WebGL context.
// Use the battle renderer's geometry, textures, cutouts and camera projection.
const {chromium}=require('playwright')
const {writeFile,readFile}=require('node:fs/promises')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')

async function run(){
  const root=resolve(__dirname,'../web')
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    p.on('pageerror',e=>errors.push(e.message))
    // Resolve every module and texture locally, without starting a server.
    await p.route('**/*',async route=>{
      const {pathname}=new URL(route.request().url())
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
      if(!/^\/(?:[\w-]+\/)*[\w.-]+$/.test(pathname)||pathname.includes('..'))return route.abort()
      return route.fulfill({path:resolve(root,pathname.slice(1))})
    })
    await p.goto('http://localhost/')
    const images=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {surface,landscape,groundAspect,shadowGrid}=await import('./terrain.js')
      const {bounds}=await import('./canvas-terrain.js')
      const {left,top,width,height}=bounds
      const x=left+width/2,y=top+height/2,h=height*groundAspect/2
      const camera=new T.OrthographicCamera(-width/2,width/2,h,-h,.1,220)
      camera.position.set(x,80*groundAspect,y+80*Math.sqrt(1-groundAspect**2))
      camera.lookAt(x,0,y)
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
      const scene=new T.Scene()
      const update=await landscape(scene,await surface('ground-hd'),'high')
      update(0,[],new Set(),()=>true,true)
      const result={}
      for(const [name,density] of [['battlefield',20],['battlefield-low',10]]){
        renderer.setSize(width*density,Math.round(height*density*groundAspect))
        renderer.render(scene,camera)
        if(renderer.getContext().isContextLost()||!renderer.info.render.triangles)
          throw Error('Missing terrain render')
        result[name]=renderer.domElement.toDataURL('image/webp',.91)
      }
      // Encode the top visible surface along each camera ray. Keep the
      // original shader's cutouts, UVs and grass masks. Avoid MSAA here
      // because averaging heights across a cliff would create a new slope.
      const {span,density,zero,precision}=shadowGrid
      const side=span*density,half=span/2
      const target=new T.WebGLRenderTarget(side,side)
      Object.assign(camera,{left:-half,right:half,top:half*groundAspect,bottom:-half*groundAspect})
      camera.updateProjectionMatrix()
      for(const material of new Set(scene.children.map(o=>o.material))){
        const compile=material.onBeforeCompile
        const key=material.customProgramCacheKey()
        material.customProgramCacheKey=()=>key+'-height'
        material.onBeforeCompile=(shader,renderer)=>{
          compile.call(material,shader,renderer)
          shader.vertexShader='varying float terrainHeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            terrainHeight=(modelMatrix*vec4(transformed,1.0)).y;
          `)
          shader.fragmentShader='varying float terrainHeight;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
            gl_FragColor=vec4((terrainHeight*${precision}.0+${zero}.0)/255.0,0.0,0.0,1.0);
          `)
        }
        material.needsUpdate=true
      }
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      const rgba=new Uint8Array(side*side*4)
      renderer.readRenderTargetPixels(target,0,0,side,side,rgba)
      const rows=[]
      for(let y=side-1;y>=0;y--){
        let line=''
        for(let x=0;x<side;x++)line+=String.fromCharCode(rgba[4*(y*side+x)])
        rows.push(line)
      }
      result.heights=btoa(rows.join(''))
      target.dispose()
      renderer.dispose()
      return result
    })
    assert.deepEqual(errors,[])
    for(const [name,url] of Object.entries(images)){
      const heights=name==='heights'
      if(!heights)assert.ok(url.startsWith('data:image/webp;base64,'))
      const bytes=Buffer.from(heights?url:url.split(',')[1],'base64')
      const file=resolve(root,'assets/terrain/'+name+(heights?'.bin':'.webp'))
      if(process.argv.includes('--check'))assert.ok(bytes.equals(await readFile(file)),name+' differs')
      else await writeFile(file,bytes)
      console.log(name,bytes.length,'bytes')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
