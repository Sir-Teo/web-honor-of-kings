const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,mode] of [[1280,720,'high'],[844,390,'standard'],[390,844,'standard'],[740,320,'eco'],[320,568,'reduce']]){
      const touch=width<1000,skip=mode==='eco'||mode==='reduce'
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,
        reducedMotion:mode==='reduce'?'reduce':'no-preference'})
      const errors=[]
      let requests=0
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{if(r.url().endsWith('/skill-ready.png'))requests++})
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawAt){
            window.game=g
            window.motionSetting=reducedMotion
            settings.quality='${mode==='reduce'?'high':mode}'
            g.time=10
            Object.assign(p,{ranks:[1,1,1],level:4,cd:[11,11.2,20],cdDuration:[4,7,20]})
            window.drawAt=t=>{g.time=t;frame(last)}
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await page.waitForFunction(()=>window.drawAt)
      const count=()=>page.locator('.skillReady').count()
      const draw=t=>page.evaluate(t=>drawAt(t),t)
      const icon=page.locator('.spell.s0')
      const box=await icon.boundingBox()
      await page.evaluate(()=>{game.player.beam=12;drawAt(10.95)})
      assert.equal(await count(),0,'recast is not a cooldown expiry')
      await draw(11)
      if(skip){
        assert.equal(await count(),0)
        assert.equal(requests,0)
      }else{
        await page.waitForFunction(()=>{drawAt(11);return !!document.querySelector('.spell.s0 .skillReady')})
        assert.equal(await count(),1)
        await draw(11+4/60)
        assert.deepEqual(await icon.boundingBox(),box)
        const sample=await icon.evaluate(b=>{
          const canvas=b.querySelector('.skillReady')
          const ctx=canvas.getContext('2d')
          const center=ctx.getImageData(126,126,1,1).data
          const {x,y,width,height}=b.getBoundingClientRect()
          let redrawn=false
          const clear=ctx.clearRect
          ctx.clearRect=function(...args){redrawn=true;return clear.apply(this,args)}
          drawAt(game.time)
          ctx.clearRect=clear
          return [center[3]>90&&center[3]<150,redrawn,canvas.getAttribute('aria-hidden'),
            getComputedStyle(canvas).pointerEvents,b.contains(document.elementFromPoint(x+width/2,y+height/2))]
        })
        assert.deepEqual(sample,[true,false,'true','none',true])
        if(process.env.CAPTURE)await page.screenshot({path:'.work/ready-peak-'+width+'.jpg',quality:94})
        await draw(11.21)
        assert.equal(await count(),2)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/ready-dual-'+width+'.jpg',quality:94})
        await draw(11+61/60)
        assert.equal(await count(),2)
        await draw(11+62/60)
        assert.equal(await count(),1)
        await page.evaluate(()=>{game.player.cd[1]=17;drawAt(game.time)})
        assert.equal(await count(),0,'immediate reuse cancels the old cue')
        await page.evaluate(()=>{game.player.cd[1]=0;drawAt(game.time)})
        assert.equal(await count(),1,'a cooldown refund can ready the skill early')
        await page.emulateMedia({reducedMotion:'reduce'})
        await page.waitForFunction(()=>motionSetting.matches)
        await draw(12.1)
        assert.equal(await count(),0)
        assert.equal(requests,1)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,mode,'cooldown completion, timing and settings OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
