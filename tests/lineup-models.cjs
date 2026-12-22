const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:980,height:860}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async software=>{
      const T=await import('./lib/three.module.min.js')
      const {heroes,cardArt}=await import('./heroes.js')
      const {loadActor,loadBody,motion}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {lineupStage}=await import('./lineup.js')
      const skin=body=>body.children.find(part=>part.isSkinnedMesh)
      const [normal,tempest]=await Promise.all(['vanguard','tempest'].map(async id=>skin(await loadBody(id))))
      if(normal.geometry.attributes.position.array!==tempest.geometry.attributes.position.array||
         normal.skeleton===tempest.skeleton||normal.material.map===tempest.material.map)
        throw Error('Vanguard variants should share vertices and keep separate skins and skeletons')
      const renderer=software?null:new T.WebGLRenderer({antialias:true})
      const stage=lineupStage(renderer)
      const poses=[]
      document.body.innerHTML='<div id="gallery" style="display:grid;grid-template-columns:repeat(5,1fr);background:#142139;color:white"></div>'
      function checkNormals(body,name){
        body.traverse(m=>{
          if(!m.isSkinnedMesh)return
          const {normal,position}=m.geometry.attributes
          if(!(normal?.array instanceof Int8Array)||!normal.normalized||normal.count!==position.count)
            throw Error('Missing packed normals on '+name)
          const v=new T.Vector3()
          for(let i=0;i<normal.count;i++){
            if(Math.abs(v.fromBufferAttribute(normal,i).length()-1)>.008)throw Error('Invalid normal on '+name)
          }
        })
      }
      for(const h of heroes){
        const body=await loadActor(h.id,'standard',!software)
        checkNormals(body,h.name)
        if([537,538].includes(h.id)){
          const detail=await loadBody(h.id,true)
          checkNormals(detail,h.name)
          if(skin(body.base||body).material.map!==skin(detail.base||detail).material.map)
            throw Error('Duplicate diffuse map for '+h.name)
        }
        if(cardArt(h))continue
        body.scale.multiplyScalar(1.25)
        body.clips={Idle:await motion(h.id,'Idle')}
        if(renderer)lightBody(body,'standard')
        const figure=document.createElement('div')
        figure.innerHTML=h.name+'<br>'
        gallery.append(figure)
        const scene=new T.Scene()
        scene.add(body)
        stage.show(figure,body,h.id)
        if(software)poses.push({figure,body,id:h.id})
        if(body.parent!==scene||body.rotation.y!==0)throw Error('Modified '+h.name)
      }
      window.stage=stage
      // Read the original batch only after all cards have been drawn.
      // Then render each in isolation, reading back before reusing the buffer.
      window.verifyCards=()=>{
        const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
        for(const {figure,body,id} of poses){
          const original=pixels(figure.querySelector('canvas'))
          const isolated=document.createElement('div')
          gallery.append(isolated)
          stage.show(isolated,body,id)
          const expected=pixels(isolated.querySelector('canvas'))
          isolated.remove()
          const mismatch=original.findIndex((v,i)=>v!==expected[i])
          if(mismatch!==-1)throw Error('Mixed portrait '+id+' at byte '+mismatch)
        }
      }
    },process.env.CANVAS==='1')
    await p.waitForFunction(()=>document.querySelectorAll('#gallery canvas').length===13)
    const colors=await p.evaluate(()=>[...gallery.querySelectorAll('canvas')].map(card=>{
      const pixels=card.getContext('2d').getImageData(60,60,120,120).data
      const values=new Set()
      for(let i=0;i<pixels.length;i+=4)values.add(pixels[i])
      return values.size
    }))
    assert.ok(colors.every(n=>n>64),colors.join())
    if(process.env.CANVAS==='1')await p.evaluate(()=>verifyCards())
    await p.addStyleTag({content:'#gallery canvas{width:190px;height:auto}'})
    if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'lineup-models.jpg'})
    await p.evaluate(()=>stage.dispose())
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
