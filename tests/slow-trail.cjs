const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  const canvas=process.env.CANVAS==='1'
  try{
    for(const [width,height,quality] of [[1280,720,'high'],[740,320,'eco']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<800})
      const errors=[],loads=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
      p.on('response',r=>{loads.add(r.url().split('/').pop());if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(20000)
      await p.addInitScript(({canvas,quality})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
      },{canvas,quality})
      await p.route('**/slow-effects.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const paint=', 'let count=0;const paint=')
          .replace('ctx.drawImage(masks','count++;ctx.drawImage(masks')
          .replace('batch?.finish()',`batch?.finish()
            window.sample={time:game.time,canvas:!batch,reduced,flakes:(particles?.mesh.geometry.drawRange.count??0)/6,
              count:batch?batch.mesh.geometry.drawRange.count/6:count}`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.cleanse=(await import('./traits.js')).clearSlows
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=42
          window.runner=this.player
          window.chilled=this.heroes[5]
          Object.assign(runner,{x:48,y:50,smiteSlow:50,runDistance:0,face:{x:1,y:0}})
          Object.assign(chilled,{x:56,y:50,frostEnd:50,frostSpan:8,frostRate:.25,runDistance:0,face:{x:-1,y:0}})
        }
      })
      await p.click('#play')
      await p.click('.roster button:has-text("Arthur")')
      await p.click('.confirm button')
      const frame=async()=>{
        await p.waitForFunction(()=>window.game&&window.sample?.time===game.time)
        return p.evaluate(()=>sample)
      }
      assert.equal((await frame()).canvas,canvas)
      for(let i=1;i<=4;i++){
        await p.evaluate(i=>{
          game.time=42+i*.1
          runner.x+=.36;chilled.x-=.36
          runner.runDistance+=.36;chilled.runDistance+=.36
        },i)
        await frame()
      }
      assert.equal((await frame()).count,quality==='eco'?5:8)
      if(quality!=='eco')await p.waitForFunction(()=>sample.flakes===2)
      const wang=await p.evaluate(()=>game.heroes.some(u=>u.hero.id===152))
      if(!wang)assert.equal(loads.has('winter-flakes.png'),quality!=='eco')
      assert.equal((await frame()).flakes,quality==='eco'?0:2)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/slow-'+(canvas?'canvas':'gl')+width+'.png'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>sample.reduced&&sample.count===2&&sample.flakes===0)
      await p.evaluate(()=>{cleanse(runner);game.time+=.01})
      assert.equal((await frame()).count,1)
      await p.evaluate(()=>{chilled.hiddenUntil=49;game.time+=.01})
      assert.equal((await frame()).count,0)
      await p.evaluate(()=>{chilled.hiddenUntil=0;game.time+=.01})
      assert.equal((await frame()).count,1)
      await p.evaluate(()=>{game.time=50})
      assert.equal((await frame()).count,0)
      assert.deepEqual(errors,[])
      console.log(canvas?'Canvas':'WebGL',quality,'overlapping slow trails, reduced motion, cleanse, visibility and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
