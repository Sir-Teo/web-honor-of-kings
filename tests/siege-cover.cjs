const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        proto.fillText=function(text,x,y,...rest){
          if(this.canvas.id==='overlay'&&text==='Final hit ready')window.hint={x,y}
          return fillText.call(this,text,x,y,...rest)
        }
        Match.prototype.tick=function(dt){
          if(window.live)return tick.call(this,dt)
          if(window.g)return
          const g=window.g=this,b=window.base=g.bases[1]
          g.bot=()=>{}
          g.wave=Infinity
          g.time=301
          g.settings.autoAttack=false
          for(const h of g.heroes)Object.assign(h,{x:50,y:50})
          for(const d of g.defenses)if(d.kind==='tower'&&d.team===1)d.hp=0
          Object.assign(g.player,{x:b.x-5,y:b.y+5})
          Object.assign(b,{hp:40,next:310,repairAt:310})
        }
      })
      await press('.confirm button')
      const ready=p.locator('#attackTower.finalHit[aria-description="Final hit ready"]')
      await ready.waitFor()
      await p.waitForFunction(()=>!!window.hint)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      assert.ok(await p.evaluate(()=>hint.x>40&&hint.x<innerWidth-40&&hint.y>12&&hint.y<innerHeight))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/crystal-'+(webgl?'3d-':'')+width+'.png'})
      // Keep both the button and the label on the same attack deadline.
      for(const mode of ['cooldown','protected','settings','too healthy','outside']){
        await p.evaluate(mode=>{
          g.time+=1/30
          if(mode==='cooldown')g.player.next=g.time+.5
          if(mode==='protected')base.invulnerable=g.time+.5
          if(mode==='settings')g.settings.lastHitHints=false
          if(mode==='too healthy')base.hp=140
          if(mode==='outside')g.player.x=base.x-12
          window.hint=null
        },mode)
        await ready.waitFor({state:'hidden'})
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        assert.equal(await p.evaluate(()=>hint),null,mode)
        await p.evaluate(()=>{
          g.time+=1/30
          g.player.next=base.invulnerable=0
          g.settings.lastHitHints=true
          g.player.x=base.x-5
          base.hp=40
        })
        await ready.waitFor()
        await p.waitForFunction(()=>!!window.hint)
      }
      await p.evaluate(()=>window.live=true)
      await press('#attackTower')
      await p.waitForFunction(()=>g.winner===0)
      assert.equal(await p.evaluate(()=>base.hp),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'crystal finish cue, cooldown, protection, settings, range and winning attack passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
