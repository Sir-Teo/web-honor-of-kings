const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const batches=require('../web/assets/terrain/scene.json')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [quality,width,height] of [['eco',740,320],['standard',390,844],['high',1280,720]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:quality!=='high'})
      const errors=[],images=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      p.on('response',r=>{
        if(!r.ok())errors.push(r.url())
        if(r.url().includes('/terrain/'))images.push(r.url().split('/').pop())
      })
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          Object.assign(this.player,{x:96,y:96})
        }
        // Sample the field before HUD composition. The ground texture's
        // padding used to obscure the entire lower-right platform here.
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,opts){
          return original.call(this,type,this.id==='world'?{...opts,preserveDrawingBuffer:true}:opts)
        }
      })
      await p.click('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForTimeout(350)
      const coverage=await p.evaluate(()=>{
        const world=document.querySelector('#world')
        const c=document.createElement('canvas')
        c.width=world.width;c.height=world.height
        const ctx=c.getContext('2d')
        ctx.drawImage(world,0,0)
        const radius=Math.round(Math.max(c.width<c.height?c.height/46:c.height/27,c.width/(c.width<c.height?23:45))*2)
        const x=c.width*.69,y=c.height*.63-(c.width<c.height?radius*1.14:0)
        const {data}=ctx.getImageData(x-radius,y-radius,2*radius,2*radius)
        let visible=0
        for(let i=0;i<data.length;i+=4)if(Math.max(data[i],data[i+1],data[i+2])>20)visible++
        return visible/(4*radius*radius)
      })
      assert.deepEqual(errors,[])
      assert.ok(coverage>.85,quality+' platform visible fraction '+coverage)
      assert.ok(images.includes('sky.webp'))
      assert.equal(images.includes('water-normal.webp'),quality!=='eco')
      const variants=batches.filter(b=>b.low)
      assert.equal(variants.length,41)
      for(const {name,key,low} of variants){
        assert.equal(images.includes(low+'.webp'),quality==='eco',name)
        assert.equal(images.includes(key+'.webp'),quality!=='eco',name)
      }
      // Hero selection warms the cache, so the match asks for it again.
      assert.deepEqual([...new Set(images.filter(s=>s.startsWith('ground')))], [quality==='high'?'ground-hd.webp':'ground.webp'])
      assert.ok(!images.some(s=>s.startsWith('battlefield')))
      console.log(quality,width,height,'corner coverage',coverage.toFixed(3))
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
