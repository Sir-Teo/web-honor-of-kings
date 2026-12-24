const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:740,height:320}:{width:1280,height:720},
        hasTouch:flat,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.setDefaultTimeout(18000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>flat?p.tap(s):p.click(s)
      await p.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(window.calls&&this.canvas.matches('.trackStage>canvas')){
            const key=image.src?.match(/map-(arrow|rocket-red|track-blue|track-red|struck|aim-circle)\.png$/)?.[1]
            if(key)calls.push([key,this.getTransform().e/7.2])
          }
          return draw.call(this,image,...args)
        }
      },flat)
      await p.route('**/replay-stage.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('return game.heroes','window.center=view.cameraCenter();$&')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const g=new Match(heroes.find(h=>h.id===169),{},null,
          [heroes.find(h=>h.id===112),...heroes.filter(h=>h.id!==112)])
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        const a=g.player,b=g.heroes[5]
        Object.assign(a,{x:20,y:50,ranks:[1,1,1]})
        Object.assign(b,{x:70,y:50,ranks:[1,1,1]})
        beginRecording(g)
        g.cast(a,2,{x:1,y:0})
        g.cast(b,1,{x:-1,y:0})
        for(let i=0;i<180;i++){
          if(i===24)g.cast(b,2,{x:0,y:1})
          g.tick(1/30)
          captureFrame(g)
        }
        g.winner=0
        recordMatch(g)
      })
      await p.waitForTimeout(250)
      await p.reload()
      await press('#history')
      await press('.matchRow')
      await press('[data-panel="5"]')
      const jump=p.locator('.trackTools select:last-child'),slider=p.locator('.trackTools input')
      await jump.locator('option').nth(2).waitFor({state:'attached'})
      const labels=await jump.locator('option').allTextContents()
      assert.match(labels[1],/Shark Cannon/)
      assert.match(labels[2],/Burning Sun Arrow/)
      const seek=t=>slider.evaluate((el,t)=>{
        window.calls=[]
        el.value=t
        el.dispatchEvent(new Event('input'))
        return calls
      },t)
      const shot=name=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+name+Number(flat)+'.jpg'})
      const pass=await seek(1)
      const keys=pass.map(([k])=>k)
      for(const key of ['track-red','track-blue','arrow','rocket-red','aim-circle'])assert.ok(keys.includes(key),key)
      await shot('map-shots')
      // At 50 units apart the rocket hits on tick 46 and the arrow on
      // tick 92. The first contact marker has expired before the second.
      const rocketAt=46/30,arrowAt=92/30
      const markers=async t=>(await seek(t)).filter(([k])=>k==='struck').length
      for(const t of [rocketAt,arrowAt]){
        assert.equal(await markers(t-.05),0)
        assert.equal(await markers(t+.05),1)
        assert.equal(await markers(t+.6),0)
      }
      assert.deepEqual(await seek(.1),[])
      assert.deepEqual(await seek(1),pass)
      await press('.trackVision')
      const blue=(await seek(.4)).map(([key])=>key)
      assert.ok(blue.includes('arrow')&&!blue.includes('rocket-red'),blue.join())
      await press('.trackVision')
      const red=(await seek(.4)).map(([key])=>key)
      assert.ok(red.includes('rocket-red')&&!red.includes('arrow'),red.join())
      await press('.trackVision')
      await jump.selectOption({index:2})
      assert.ok(Math.abs(+await slider.inputValue()-.3)<.001)
      await press('.trackView')
      await p.waitForSelector('.trackView[aria-pressed=true]')
      const check=async(x,y=50)=>{
        const center=await p.evaluate(()=>window.center)
        assert.ok(Math.hypot(center.x-x,center.y-y)<.01,JSON.stringify({center,x,y}))
      }
      const mapX=key=>pass.find(([name])=>key===name)[1]
      await check(20)
      await press('.trackVision')
      await press('.trackVision')
      await seek(.5)
      assert.ok(await p.isHidden('.trackReturn'))
      assert.equal(await p.innerText('.trackSeen'),'No sighting')
      await press('.trackVision')
      await seek(1)
      await check(mapX('arrow'))
      assert.equal(await p.innerText('.trackReturn'),'Back to Hou Yi')
      assert.ok(await p.isHidden('.trackFocus'))
      await p.waitForFunction(()=>document.querySelector('.trackReturn img').naturalWidth>0)
      await shot('follow-shot')
      await seek(arrowAt+.05)
      await check(68.25)
      await seek(arrowAt+1.6)
      await check(20)
      assert.ok(await p.isHidden('.trackReturn'))
      if(flat)assert.ok(await p.isVisible('.trackFocus'))
      await seek(1)
      await check(mapX('arrow'))
      await jump.selectOption({index:1})
      await check(70)
      await seek(1)
      await check(mapX('rocket-red'))
      await seek(rocketAt+.05)
      await check(22.5)
      assert.equal(await p.innerText('.trackReturn'),'Back to Luban No.7')
      await press('.trackReturn')
      await check(70)
      await jump.selectOption({index:1})
      await seek(1)
      await check(mapX('rocket-red'))
      await press('[data-track="0"]')
      await seek(1)
      await check(20)
      await press('.trackView')
      assert.deepEqual(await seek(1),pass)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(flat?'Canvas':'WebGL','saved map, impact, jump, camera follow and rewind passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
