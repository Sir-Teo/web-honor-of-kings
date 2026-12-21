const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,lane,flat] of [[1280,720,1,false],[844,390,0,false],[390,844,2,true],[740,320,1,false],[320,568,1,true]]){
      const hasTouch=width<1280
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const drop of game.dew){',`
          window.pose=window.wave?.map(u=>(flat?flat.actors.drawn.has(u):models.get(u)?.visible)&&models.get(u)?.last)
          window.retired=window.previous?.every(u=>!models.has(u))
          window.clock=t
          for(const drop of game.dew){`)
        await route.fulfill({response,body})
      })
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async lane=>{
        const {Match,lanes}=await import('./game.js')
        const {tick,bot}=Match.prototype
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.bot=function(u,dt){if(!u.hero)bot.call(this,u,dt)}
          const center=lanes[lane][4]
          window.step=to=>{
            Object.assign(this.player,this.player.spawn)
            while(this.time<to)tick.call(this,1/30)
            Object.assign(this.player,{x:center.x-3,y:center.y-3})
            window.wave=this.units.filter(u=>u.squad&&u.lane===lane)
          }
          step(lane===1?23:27.6)
        }
      },lane)
      await press('.confirm button')
      await p.waitForFunction(n=>window.pose?.length===n&&pose.every(a=>a==='Run'),lane===1?8:6)
      await p.evaluate(t=>step(t),[29.55,24.8,29.3][lane])
      const hudReady=()=>p.waitForFunction(()=>document.querySelector('#score time')?.textContent===
        [Math.floor(g.time/60),Math.floor(g.time%60)].map(n=>String(n).padStart(2,'0')).join(':'))
      await p.waitForFunction(()=>clock===g.time&&pose.every(Boolean))
      await hudReady()
      assert.ok(await p.evaluate(()=>pose.filter(a=>a==='Atk1').length>=2))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/march'+width+'.jpg'})
      if(lane===1){
        await press('#score')
        await press('[data-panel="2"]')
        const report=p.locator('.wave-report')
        await report.scrollIntoViewIfNeeded()
        assert.deepEqual(await report.locator('td span').allTextContents(),['3 minions','3 minions','4 minions','4 minions','3 minions','3 minions'])
        assert.deepEqual(await report.locator('.waveValue').allTextContents(),
          ['167g · 211 XP','167g · 211 XP','230g · 210 XP','230g · 210 XP','209g · 145 XP','209g · 145 XP'])
        assert.ok(await report.evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth+1))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/wave-income'+width+'.jpg'})
        await press('#resume')
      }
      for(const [start,delay] of [[835,lane===1?11.5:15.4],[1099,lane===1?10.3:13.7]]){
        await p.evaluate(([start,delay])=>{
          window.previous=wave
          for(const u of g.units)if(u.squad)u.hp=0
          g.shots=[]
          g.time=g.wave=start
          step(start+delay)
        },[start,delay])
        await p.waitForFunction(()=>clock===g.time&&retired&&pose.length===6&&pose.every(a=>a==='Run2'))
        await hudReady()
        assert.equal(await p.evaluate(()=>wave.filter(u=>u.siege&&u.runDistance>0).length),2)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/march'+width+'-'+start+'.jpg'})
      }
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL',lane,'opening clash and accelerated cannon waves OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
