const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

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
      await press('#lanePick')
      await press('[data-position="jungle"]')
      await press('#applyLane')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {firstCamp}=await import('./jungle.js')
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        proto.fillText=function(text,x,y,...rest){
          if(this.canvas.id==='overlay'&&/^(Azure Golem · [0-9.]+s|Hold Attack|Hold Space)$/.test(text))
            window.hint={x,y,text,half:this.measureText(text).width/2+6}
          return fillText.call(this,text,x,y,...rest)
        }
        Match.prototype.tick=function(dt){
          if(window.live)return tick.call(this,dt)
          if(window.g)return
          const g=window.g=this
          g.wave=Infinity;g.bot=g.defend=()=>{}
          window.camp=firstCamp(g,g.player)
          window.step=(n=1)=>{while(n-->0)tick.call(g,1/30)}
          step()
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.camp)
      if(touch)await press('#openingWalk')
      else await p.keyboard.press('End')
      await p.waitForFunction(()=>!!g.input.order)
      await p.evaluate(()=>step(539))
      assert.ok(await p.evaluate(()=>!g.input.order&&!camp.hp))
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      async function check(label,stage){
        await p.waitForFunction(text=>window.hint?.text===text,label)
        assert.ok(await p.evaluate(()=>{
          const {x,y,half}=hint
          return x>=half&&x<=innerWidth-half&&y>=11&&y<=innerHeight-11&&
            [...document.querySelectorAll('#stick,#mini,#shop,#quick,#quickAlt,#combat button,#common,#recall,#recovery')].every(el=>{
              const r=el.getBoundingClientRect()
              return !r.width||!r.height||x+half<=r.left||x-half>=r.right||y+10<=r.top||y-10>=r.bottom
            })
        }),label+' visible and clear of controls')
        if(stage&&process.env.CAPTURE)await p.screenshot({path:'.work/camp-'+stage+'-'+(webgl?'3d-':'')+width+'.png'})
      }
      await check('Azure Golem · 12s','wait')
      await p.evaluate(()=>step(359))
      await check('Azure Golem · 0.1s')
      await p.evaluate(()=>step())
      await check(touch?'Hold Attack':'Hold Space','ready')
      assert.ok(await p.evaluate(()=>camp.hp===camp.max&&!camp.aggro&&g.attackTarget()===camp))
      await p.evaluate(()=>window.live=true)
      if(touch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>camp.hp<camp.max&&camp.aggro===g.player)
      await p.evaluate(()=>window.hint=null)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.equal(await p.evaluate(()=>hint),null)
      assert.deepEqual(errors,[])
      console.log(width,height,'opening walk, countdown through the last tick, attack prompt and manual first hit passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
