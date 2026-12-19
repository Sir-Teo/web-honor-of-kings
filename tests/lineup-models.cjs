const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:980,height:860}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {heroes,cardArt}=await import('./heroes.js')
      const {loadBody,motion}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {lineupStage}=await import('./lineup.js')
      const renderer=new T.WebGLRenderer({antialias:true})
      const stage=lineupStage(renderer)
      document.body.innerHTML='<div id="gallery" style="display:grid;grid-template-columns:repeat(5,1fr);background:#142139;color:white"></div>'
      for(const h of heroes.filter(h=>!cardArt(h))){
        const body=await loadBody(h.id)
        body.scale.multiplyScalar(1.25)
        body.clips={Idle:await motion(h.id,'Idle')}
        lightBody(body,'standard')
        const figure=document.createElement('div')
        figure.innerHTML=h.name+'<br>'
        gallery.append(figure)
        const scene=new T.Scene()
        scene.add(body)
        stage.show(figure,body,h.id)
        if(body.parent!==scene||body.rotation.y!==0)throw Error('Modified '+h.name)
      }
      window.stage=stage
    })
    await p.waitForFunction(()=>document.querySelectorAll('#gallery canvas').length===13)
    const colors=await p.evaluate(()=>[...gallery.querySelectorAll('canvas')].map(card=>{
      const pixels=card.getContext('2d').getImageData(60,60,120,120).data
      const values=new Set()
      for(let i=0;i<pixels.length;i+=4)values.add(pixels[i])
      return values.size
    }))
    assert.ok(colors.every(n=>n>64),colors.join())
    await p.addStyleTag({content:'#gallery canvas{width:190px;height:auto}'})
    if(process.env.CAPTURE)await p.screenshot({path:'.work/lineup-models.jpg'})
    await p.evaluate(()=>stage.dispose())
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
