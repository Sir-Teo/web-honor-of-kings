const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const changes=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {surface,landscape}=await import('./terrain.js')
      const renderer=new T.WebGLRenderer()
      renderer.setSize(320,320)
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,50)
      camera.position.set(43,20,55)
      camera.lookAt(43,0,43)
      const {shadowStage}=await import('./lighting.js')
      shadowStage(scene,renderer,'standard').follow(43,43)
      const update=await landscape(scene,await surface('ground'),'standard',true)
      const hero={x:43,y:43},hidden=new Set([hero]),clear=new Set()
      function frame(time,heroes=[],mask=clear,reduced=false){
        update(time,heroes,mask,()=>true,reduced)
        renderer.render(scene,camera)
        const gl=renderer.getContext(),pixels=new Uint8Array(320*320*4)
        gl.readPixels(0,0,320,320,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return pixels
      }
      const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0)
      const base=frame(1),bent=frame(1,[hero])
      return {
        contact:diff(base,bent),
        hidden:diff(base,frame(1,[hero],hidden)),
        wind:diff(base,frame(2)),
        reduced:diff(frame(2,[],clear,true),frame(4,[hero],clear,true))
      }
    })
    console.log(changes)
    assert.deepEqual(errors,[])
    assert.ok(changes.contact>100&&changes.wind>100)
    assert.equal(changes.hidden,0)
    assert.equal(changes.reduced,0)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
