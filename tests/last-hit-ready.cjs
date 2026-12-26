const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[740,320],[320,568],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?50000:18000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            g.time=60
            Object.assign(g.player,{x:50,y:50,next:60.7})
            const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
            proto.fillText=function(text,x,y,...rest){
              if(String(text).startsWith('Last hit · ')){
                const half=this.measureText(text).width/2+5
                window.labels.push({text,left:x-half,right:x+half,top:y-9,bottom:y+9})
              }
              return draw.call(this,text,x,y,...rest)
            }
            window.advance=n=>{window.labels=[];frame(last+n*1000/tickRate)}
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(()=>{
        const creep=(x,y,hp,gold)=>Object.assign(game.add(1,'minion',{x,y},600,10,2),{
          hp,lane:2,skin:gold===49?'archer1':'warrior1',reward:{gold,xp:40},speed:0
        })
        window.caster=creep(52.8,50,38,49)
        window.other=creep(47.2,50,50,42)
      })
      const step=n=>p.evaluate(n=>{
        const b=document.querySelector('#lastHit'),rect=b.getBoundingClientRect()
        const observer=new MutationObserver(()=>{})
        observer.observe(b,{attributes:true,childList:true,subtree:true})
        advance(n)
        const changes=observer.takeRecords().length
        observer.disconnect()
        const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
        return {labels,changes,wait:b.dataset.wait,desc:b.getAttribute('aria-description'),
          caption:getComputedStyle(b,'::before').content,ready:b.classList.contains('empowered'),
          hit:hit?.closest('button')===b}
      },n)
      const snap=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/last-'+name+'-'+width+(webgl?'-3d':'')+'.png'})
      }
      const wait=await step(1)
      assert.ok(!wait.ready&&wait.hit)
      assert.equal(wait.wait,'0.5s')
      assert.equal(wait.caption,'"0.5s"')
      assert.equal(wait.desc,'Last hit in 0.5s')
      assert.deepEqual(wait.labels,[])
      if(process.env.CAPTURE)await p.waitForLoadState('networkidle')
      assert.equal((await step(0)).changes,0)
      await snap('wait')
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      await step(7)
      assert.equal((await step(7)).wait,'0.1s')
      const ready=await step(1)
      assert.ok(ready.ready&&ready.hit)
      assert.equal(ready.wait,undefined)
      assert.equal(ready.desc,'Last hit ready · 73 gold')
      assert.equal(ready.labels.length,1)
      const label=ready.labels[0]
      assert.equal(label.text,'Last hit · 73g')
      assert.ok(label.left>=0&&label.right<=width&&label.top>=0&&label.bottom<=height)
      assert.equal((await step(0)).changes,0)
      await snap('ready')
      // Leave the caster at lower HP. A live Teleport makes the other
      // minion the only finishable target until the channel is canceled.
      await p.evaluate(()=>{
        const h=game.heroes[5]
        h.common='teleport'
        if(!game.useCommon(h,{destination:caster}))throw Error('Teleport failed')
      })
      const switched=await step(1)
      assert.equal(switched.labels[0].text,'Last hit · 63g')
      assert.ok(switched.labels[0].left<label.left)
      await p.evaluate(async()=>{
        const {cancelTeleport}=await import('./portal.js')
        cancelTeleport(game.heroes[5])
        game.settings.lastHitHints=false
      })
      const off=await step(0)
      assert.ok(!off.ready&&!off.desc&&!off.labels.length)
      await p.evaluate(()=>game.settings.lastHitHints=true)
      assert.equal((await step(0)).labels[0].text,'Last hit · 73g')
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      const queued=await step(1)
      assert.ok(!queued.ready&&!queued.desc&&!queued.labels.length)
      assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
      await step(7)
      await step(8)
      await step(6)
      assert.ok(await p.evaluate(()=>!caster.hp&&other.hp===50&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Recovery, target, gold, setting, queued tap and actual payout passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
