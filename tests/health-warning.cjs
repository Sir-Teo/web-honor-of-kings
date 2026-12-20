const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas] of [[1280,720,false,false],[740,320,true,true],[390,844,true,false]]){
      const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          return name.startsWith('webgl')?null:get.call(this,name,...args)
        }
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.time=50
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{x:54,y:50,hp:1})
          }
          this.time+=dt
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>50.25)
      const warning=p.locator('#healthWarning')
      const opacity=()=>warning.evaluate(el=>Number(el.style.opacity))
      assert.ok(await warning.isHidden(),'enemy HP has no effect')
      await p.evaluate(()=>{
        const u=game.player
        game.hurt(game.heroes[5],u,u.max*.84,false,true)
      })
      await p.waitForFunction(()=>Number(healthWarning.style.opacity)>.31)
      await p.waitForTimeout(300)
      const samples=await p.evaluate(async()=>{
        const values=[]
        const stop=performance.now()+950
        while(performance.now()<stop){
          await new Promise(requestAnimationFrame)
          values.push(Number(healthWarning.style.opacity))
        }
        return values
      })
      assert.ok(Math.min(...samples)<.37&&Math.max(...samples)>.44,'low-health loop '+samples)
      await p.evaluate(()=>game.player.hp=game.player.max*.06)
      await p.waitForFunction(()=>Number(healthWarning.style.opacity)>.6)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>Number(healthWarning.style.opacity)===.6)
      await p.waitForTimeout(210)
      assert.equal(await opacity(),.6)
      assert.ok(await warning.evaluate(el=>{
        const sides=[getComputedStyle(el,'::before'),getComputedStyle(el,'::after'),...Array.from(el.children,b=>getComputedStyle(b))]
        return sides.every(s=>s.maskImage.includes('low-health.png')&&s.pointerEvents==='none'&&parseFloat(s.height)>55)
      }))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'lowhp-'+width+'.jpg'})
      await p.evaluate(()=>game.player.hp=game.player.max*.18)
      await p.waitForFunction(()=>Number(healthWarning.style.opacity)===.4)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(()=>game.player.hp=game.player.max)
      await warning.waitFor({state:'hidden'})
      await p.evaluate(()=>game.player.hp=2)
      await p.waitForFunction(()=>Number(healthWarning.style.opacity)>.5)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      const frozen=await opacity()
      await press('[name=healthWarning]')
      assert.equal(await opacity(),frozen)
      await press('#resume')
      await warning.waitFor({state:'hidden'})
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).healthWarning),false)
      await p.evaluate(()=>game.settings.healthWarning=true)
      await warning.waitFor({state:'visible'})
      await p.evaluate(()=>{
        const u=game.player
        game.hurt(game.heroes[5],u,u.max,false,true)
      })
      await p.waitForSelector('main.respawning')
      assert.ok(await warning.isHidden())
      assert.deepEqual(errors,[])
      console.log(width,height,'damage, critical pulse, reduced motion, healing, pause, preferences and defeat passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
