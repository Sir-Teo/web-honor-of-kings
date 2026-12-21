const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
module.exports=async function dashReplay({row,clip,effect},replay){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,false],[390,844,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(18000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.startsWith('webgl')?null:get.call(this,kind,...args)
        }
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const clock=matchClock()', 'let clock=matchClock()')
          .replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawAt){
            ${require('./virtual-input.cjs')}
            window.game=g
            window.view=view
            window.drawAt=dt=>frame(last+dt*1000)
            window.align=()=>{clock=matchClock()}
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:50,y:48,level:4,ranks:[1,1,1],spawnedAt:-10,guardUntil:0})
            Object.assign(g.heroes[5],{x:52,y:48,hp:20000,max:20000})
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)\n',`
          poseActors(t,visible)
          window.actor=models.get(player)
          window.skillScene=skillScene
          window.flatView=!!flat
          window.readyEffect=!!fx.${effect}
        `)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child('+row+')')
      await press('.confirm button')
      await p.waitForFunction(clip=>{
        if(!window.drawAt)return false
        drawAt(0)
        return window.actor?.clips?.[clip]&&window.readyEffect
      },clip)
      assert.equal(await p.evaluate(()=>flatView),canvas)
      await p.evaluate(()=>{drawAt(1/30+.000001);align()})
      await replay(p,touch,width)
      assert.deepEqual(errors,[])
      console.log(clip,width,height,canvas?'Canvas':'WebGL','120 Hz replay passed')
      await p.close()
    }
  }finally{await browser.close()}
}
