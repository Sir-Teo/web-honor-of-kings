const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const canvas of [true,false]){
      const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
      p.setDefaultTimeout(8000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      if(canvas)await p.addInitScript(()=>{
        const context=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(name.startsWith('webgl'))return null
          return context.call(this,name,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      let release
      const held=new Promise(resolve=>{release=resolve})
      await p.route('**/assets/166.json',async r=>{await held;await r.continue()})
      await p.route('**/assets/193.json',r=>r.abort())
      await p.evaluate(async()=>{
        const {banPickStage}=await import('./ban-pick-stage.js')
        const {heroes}=await import('./heroes.js')
        document.body.innerHTML='<main class="banPick"><div id="bpStage" style="height:240px"></div></main>'
        const stage=document.querySelector('#bpStage')
        const preview=banPickStage(stage,{quality:'standard',shadows:true})
        window.show=id=>preview.show(heroes.find(h=>h.id===id))
        window.dispose=()=>preview.dispose()
        const set=stage.setAttribute
        stage.setAttribute=function(name,value){
          if(name==='aria-busy'&&value==='false'){
            const surface=stage.querySelector('canvas')
            if(!surface.hidden){
              const copy=document.createElement('canvas')
              copy.width=copy.height=64
              const ctx=copy.getContext('2d')
              ctx.drawImage(surface,0,0,64,64)
              window.drawn=ctx.getImageData(0,0,64,64).data.filter((v,i)=>i%4===3&&v>100).length
            }
          }
          return set.call(this,name,value)
        }
        show(166)
      })
      const portrait=p.locator('#bpStage>img')
      await p.waitForFunction(()=>document.querySelector('#bpStage>img').naturalHeight===280)
      assert.ok(await portrait.isVisible())
      assert.ok(await p.isHidden('#bpStage canvas'))
      release()
      await p.waitForSelector('#bpStage[aria-busy=false] canvas')
      assert.ok(await portrait.isHidden())
      assert.ok(await p.evaluate(()=>window.drawn>70),'ready before any pose was drawn')
      await p.evaluate(()=>show(193))
      await p.waitForFunction(()=>document.querySelector('#bpStage>img').naturalWidth===100)
      assert.ok(await portrait.isVisible())
      assert.ok(await p.isHidden('#bpStage canvas'))
      await p.evaluate(()=>show(123))
      await p.waitForSelector('#bpStage[aria-busy=false] canvas')
      assert.ok(await portrait.isHidden())
      await p.evaluate(()=>dispose())
      assert.deepEqual(errors,[])
      await p.close()
      console.log(canvas?'Canvas':'WebGL','delayed rig, first paint, missing rig and next trade passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
