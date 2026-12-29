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
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/leap-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lu Bu")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        window.labels=new Set()
        proto.fillText=function(label,...args){
          if(this.canvas.id==='overlay')labels.add(label)
          return fillText.call(this,label,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const tower=window.tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
          g.bot=()=>{}
          g.wave=Infinity
          g.time=60
          g.settings.autoAttack=false
          Object.assign(g.player,{x:tower.x-6,y:tower.y,level:4,ranks:[2,1,1],hp:300})
          window.step=n=>{while(n-->0)tick.call(g,1/30);labels.clear()}
          step(4)
        }
      })
      await press('.confirm button')
      const check=label=>p.waitForFunction(s=>labels.has(s),label)
      await check('Lethal')
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      // Cast on the last safe tick. Both the earlier damage badge and
      // the next lock must disappear before the simulation moves again.
      assert.ok(await p.evaluate(()=>{
        const ok=g.cast(g.player,2,{x:1,y:0,distance:4})
        step(0)
        return ok
      }))
      await check('Takeoff dodges 1 shot')
      await check('0.6s')
      assert.ok(!await p.evaluate(()=>labels.has('Lethal')||[...labels].some(s=>/^Tower · Next/.test(s))))
      await capture('dodge')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=p.locator('.pauseMenu dl')
      const rows=await stats.evaluate(el=>Object.fromEntries([...el.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
      assert.equal(rows['Takeoff in 0.6s'],'Dodges 1 shot')
      assert.equal(rows['Tower targeting you'],'Lock breaks on takeoff')
      assert.ok(!rows['First arrival']&&!rows['Before reductions'])
      assert.ok(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('stats')
      await press('#resume')
      await p.evaluate(()=>{g.input.camera={x:9,y:91};step(0)})
      await check('Dodge ×1')
      await check('Takeoff in 0.6s')
      await capture('away')
      await p.evaluate(()=>{g.input.camera=null;step(18)})
      await check('Tower fires in 0.9s')
      assert.ok(!await p.evaluate(()=>labels.has('Takeoff dodges 1 shot')||tower.focus||g.shots.length))
      await capture('landing')
      await p.evaluate(()=>step(27))
      await check('Tower shot incoming')
      assert.ok(await p.evaluate(()=>g.player.hp===300&&tower.focus===g.player&&tower.chain===1))
      assert.deepEqual(errors,[])
      console.log(width,height,'takeoff, dodge, stats, camera and landing lock passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
