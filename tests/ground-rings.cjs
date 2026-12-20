const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:740,height:320},hasTouch:true})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await p.evaluate(async()=>{
      const {targetRings}=await import('./target-rings.js')
      const {Scene}=await import('./lib/three.module.min.js')
      const scene=new Scene(),[gl,flat]=await Promise.all([targetRings(scene),targetRings(null)])
      const {styles}=await fetch('assets/target-rings.json').then(r=>r.json())
      const p={x:3,y:5},target={x:8,y:7},other={x:9,y:11}
      const ctx=document.createElement('canvas').getContext('2d')
      const calls=[]
      ctx.drawImage=(mask,x,y,w,h)=>calls.push({mask,x,y,w,h})
      const draw=(marker,hidden=new Set(),player=null,shield=false,spectator=null)=>{
        calls.length=0
        for(const rings of [gl,flat])rings.place(marker,hidden,()=>true,player,shield,spectator)
        flat.paint(ctx,(p,z)=>[p.x*24,(p.y*.8-z*.6)*24],24,.8)
        return scene.children.filter(m=>m.visible)
      }
      const checked=[]
      for(const style of Object.keys(styles))for(const mode of ['precise','normal']){
        const [m]=draw({target,style,mode})
        const [{mask,x,y,w,h}]=calls
        if(Math.abs(w-12*m.scale.x)>1e-4||Math.abs(h-9.6*m.scale.y)>1e-4||
          Math.abs(x+w/2-192)>1e-4||Math.abs(y+h/2-(7*.8-.14*.6)*24)>1e-4)throw Error('placement '+style)
        const source=document.createElement('canvas')
        source.width=source.height=256
        const raw=source.getContext('2d')
        raw.drawImage(m.material.map.image,0,0)
        const a=raw.getImageData(0,0,256,256).data,b=mask.getContext('2d').getImageData(0,0,256,256).data
        const color=m.material.color.clone().convertLinearToSRGB().toArray()
        let solid=0
        for(let i=0;i<65536;i++){
          const j=4*(i^255)
          if(a[i*4+3]!==b[j+3])throw Error('alpha or orientation '+style)
          if(a[i*4+3]<192||Math.min(a[i*4],a[i*4+1],a[i*4+2])<253)continue
          solid++
          for(let k=0;k<3;k++)if(Math.abs(b[j+k]-Math.min(255,color[k]*255))>5)throw Error('tint '+style)
        }
        if(solid<5)throw Error('missing outline '+style)
        checked.push(style+mode)
      }
      const marker={target,mode:'precise',style:'Character',engagement:{target:other,mode:'normal',style:'Tower'}}
      draw(marker,new Set(),p)
      const all=calls.slice()
      draw(marker,new Set([target]),p,true)
      const shielded=calls.slice()
      draw(marker,new Set([other,p]),p,false,target)
      const watching=calls.slice()
      draw(null)
      return [checked.length,all.length,shielded.length,shielded[0].mask!==all[0].mask,
        shielded[1].mask===all[2].mask,watching.length,watching[1].mask===all[1].mask,calls.length]
    })
    assert.deepEqual(results,[14,3,2,true,true,2,true,0])
    console.log('WebGL and Canvas match all 14 APK masks, sizes, tints, visibility, shields and spectator changes')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
