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
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        window.labels=[]
        proto.fillText=function(label,...args){
          if(this.canvas.id==='overlay'){
            labels.push(label)
            if(label==='Your hero'){
              const m=this.getTransform()
              window.alertAt={x:m.e/m.a,y:m.f/m.d}
            }
          }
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
          Object.assign(g.player,{x:tower.x-6,y:tower.y})
          window.step=n=>{while(n-->0)tick.call(g,1/30);labels.length=0}
          window.pan=()=>{g.input.camera={x:9,y:91};labels.length=0}
          step(1)
        }
      })
      await press('.confirm button')
      const check=async label=>p.waitForFunction(label=>labels.includes(label),label)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/defense-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
      }
      await check('Tower shot incoming')
      await check('~0.7s')
      await check('−512 HP')
      await check('Tower · Next ×1.6 · 1.0s')
      const remaining=await p.evaluate(()=>g.player.hp-512)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      await capture('near')
      // Re-evaluate on the same tick. A shield that lasts until the
      // impact can save the hero, while an expired one cannot.
      await p.evaluate(()=>{g.player.hp=310;step(0)})
      await check('Lethal')
      await capture('lethal')
      await p.evaluate(()=>{g.player.shield=640;g.player.shieldUntil=g.time+1;step(0)})
      await check('Shielded')
      await capture('shield')
      await p.evaluate(()=>{g.player.shieldUntil=g.time+.5;step(0)})
      await check('Lethal')
      await p.evaluate(()=>{g.player.shield=0;g.player.hp=g.player.max;step(0)})
      await check('−512 HP')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/First arrival\s*Tower · ~0\.7s/)
      const outcome=await p.locator('.pauseMenu dt',{hasText:'First shot'}).evaluate(el=>el.nextElementSibling.textContent)
      assert.equal(outcome,'−512 HP · '+remaining+' HP left')
      await press('#resume')
      await p.evaluate(()=>pan())
      await check('Your hero')
      await check('Tower shot ~0.7s')
      await check('−512 HP')
      const {x,y}=await p.evaluate(()=>alertAt)
      assert.ok(x>=0&&x+144<=width&&y>=0&&y+44<=height)
      assert.ok(!await p.evaluate(()=>labels.includes('Tower shot incoming')))
      await capture('away')
      await p.evaluate(()=>step(15))
      await check('Tower shot ~0.20s')
      // After impact, give the remaining time to the next commitment.
      await p.evaluate(()=>step(6))
      await check('Tower fires in 0.3s')
      assert.equal(await p.evaluate(()=>g.player.hp),remaining)
      assert.ok(!await p.evaluate(()=>labels.includes('−512 HP')))
      await p.evaluate(()=>{g.settings.shotWarnings=false;step(9)})
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.ok(!await p.evaluate(()=>labels.includes('Your hero')||labels.some(s=>/^−\d+ HP$/.test(s))))
      await p.evaluate(()=>{g.settings.shotWarnings=true;step(0)})
      await check('Tower shot ~0.7s')
      await p.evaluate(()=>{g.input.camera=null;step(0)})
      await check('Tower shot incoming')
      assert.ok(!await p.evaluate(()=>labels.includes('Your hero')))
      assert.deepEqual(errors,[])
      console.log(width,height,'damage, protection, impact, stats, camera pan, next shot, settings and return passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
