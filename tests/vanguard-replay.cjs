const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const page=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      page.setDefaultTimeout(18000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const {summon,advanceFlight}=await import('./shadow.js')
        const g=new Match(heroes[0]),p=g.player
        beginRecording(g)
        g.time=600
        Object.assign(p,{summonAt:600,summonUntil:660})
        captureFrame(g)
        g.time=602
        const d=summon(g,p,1)
        captureFrame(g)
        for(let i=1;i<=120;i++){
          g.time=602+i/30
          if(d.flight)advanceFlight(g,d,1/30)
          captureFrame(g)
        }
        g.time=607
        d.hp=0
        captureFrame(g)
        g.time=662
        g.paths[0]=null
        g.winner=0
        recordMatch(g)
      })
      await page.waitForTimeout(250)
      await page.reload()
      await page.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js'),add=Scene.prototype.add
        Scene.prototype.add=function(child,...args){
          if(child.name==='Shadow Overlord summon')window.orbit=child
          return add.call(this,child,...args)
        }
        const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke
        proto.stroke=function(...args){
          if(this.canvas.parentElement?.classList.contains('trackStage')&&Math.abs(this.lineWidth-28.8)<.01)
            window.sawMap=true
          if(['ground','overlay'].includes(this.canvas.dataset.layer)&&this.lineWidth===8&&this.strokeStyle.includes('171, 104, 255'))
            window.sawField=true
          return stroke.apply(this,args)
        }
      })
      await page.tap('#history')
      await page.tap('.matchRow')
      await page.tap('[data-panel="5"]')
      const jump=page.locator('.trackTools select:last-child'),slider=page.locator('.trackTools input')
      await jump.locator('option').nth(1).waitFor({state:'attached'})
      assert.match(await jump.textContent(),/Shadow Vanguard · Mid/)
      const seek=t=>slider.evaluate((s,t)=>{
        window.sawMap=window.sawField=false
        s.value=t
        s.dispatchEvent(new Event('input'))
        return [sawMap,sawField]
      },t)
      for(const t of [603,608,662,601])assert.deepEqual(await seek(t),[t>=602&&t<662,false])
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      await page.waitForFunction(()=>window.orbit?.visible)
      assert.ok((await seek(602.2))[1])
      assert.equal(await page.evaluate(()=>orbit.visible),false)
      assert.ok((await seek(608))[1])
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vanguard-replay'+Number(flat)+'.jpg'})
      assert.ok(!(await seek(662))[1])
      assert.ok(!(await seek(601))[1])
      assert.equal(await page.evaluate(()=>orbit.visible),true)
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','Vanguard carrier, map and field paths, expiry and rewind OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
