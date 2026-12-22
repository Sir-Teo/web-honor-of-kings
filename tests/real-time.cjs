// Compare the live renderer and match clock. Keep actual bots, replay capture,
// asset loading and input processing enabled. Run on an otherwise idle host.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const hud=process.env.BATTLE_INFO,cues=process.env.SKILL_CUES==='1'
  if(hud!==undefined)assert.ok(hud==='on'||hud==='off','Use BATTLE_INFO=on or BATTLE_INFO=off')
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const press=s=>hasTouch?page.tap(s):page.click(s)
      page.setDefaultTimeout(15000)
      if(hud!==undefined)await page.addInitScript(on=>{
        localStorage.setItem('hok.preferences',JSON.stringify({
          targetInfo:on,showFps:on,skillLabels:on,skillDecimals:on,avatarGold:on,visionRange:on
        }))
      },hud==='on')
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      if(cues)await page.emulateMedia({reducedMotion:'no-preference'})
      await page.evaluate(async({trackTarget,cues})=>{
        const {Match}=await import('./game.js')
        const {onSpeedPlatform}=await import('./fountain.js')
        window.onSpeedPlatform=onSpeedPlatform
        const tick=Match.prototype.tick
        let nextCue=0
        if(cues)window.overlapFrames=0
        Match.prototype.tick=function(dt){
          window.game=this
          if(trackTarget){
            // Both comparison runs keep one target in sight and change
            // its HP each tick, even with the panel disabled.
            const foe=this.heroes[5],u=this.player
            Object.assign(foe,{x:u.x+7,y:u.y,revealed:999,stun:999,hp:foe.max-Math.floor(100*this.time)})
            if(!this.input.lock)this.lockHero(foe)
          }
          // Stress the display without changing the hero's walking stats.
          if(cues&&this.time>=nextCue){
            this.player.ranks.fill(1)
            this.player.cd.fill(this.time+.4)
            this.player.cdDuration.fill(.4)
            nextCue=this.time+1.5
          }
          tick.call(this,dt)
        }
      },{trackTarget:hud!==undefined,cues})
      await press('.confirm button')
      await page.waitForFunction(()=>window.game?.time>.5)
      if(hasTouch){
        const session=await page.context().newCDPSession(page)
        const r=await page.locator('#stick').boundingBox()
        const x=r.x+r.width/2,y=r.y+r.height/2
        const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:[{x,y,id:1}]})
        await touch('touchStart',x,y)
        await touch('touchMove',x+36,y-25)
      }else{
        await page.keyboard.down('w')
        await page.keyboard.down('d')
      }
      await page.waitForFunction(()=>game.player.runDistance>1)
      const sample=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(start=>{
        const p=game.player,initial=game.time,from=p.runDistance
        // Arthur starts on the fountain. Locate the exit along the
        // held heading independently of the per-tick crossing code.
        const speed=game.walkSpeed(p),v=game.input.move
        let edge=0,far=20
        for(let i=0;i<32;i++){
          const d=(edge+far)/2
          if(onSpeedPlatform({x:p.x+d*v.x,y:p.y+d*v.y,team:p.team}))edge=d
          else far=d
        }
        let frames=0
        function measure(now){
          frames++
          if(window.overlapFrames!=null&&document.querySelectorAll('.skillReady').length===3)overlapFrames++
          if(now-start<5000)return requestAnimationFrame(measure)
          const wall=(now-start)/1000,sim=game.time-initial
          const outside=game.walkSpeed(p)
          const expected=edge+(sim-edge/speed)*outside
          resolve({hero:p.hero.name,wall,sim,frames,speed,outside,edge,expected,travel:p.runDistance-from})
        }
        requestAnimationFrame(measure)
      })))
      if(hud!==undefined){
        assert.equal(await page.isVisible('#targetInfo'),hud==='on')
        assert.equal(await page.isVisible('.spell .skillLabel:visible'),hud==='on')
        assert.equal(await page.isVisible('#frameRate'),hud==='on')
        if(hud==='on')assert.match(await page.textContent('#frameRate'),/^FPS [1-9][0-9]*$/)
        sample.battleInfo=hud
      }
      if(cues){
        sample.overlapFrames=await page.evaluate(()=>overlapFrames)
        assert.ok(sample.overlapFrames>0,'three skill cooldowns must complete together')
      }
      console.log(width,height,JSON.stringify(sample))
      assert.ok(sample.edge>0&&sample.edge<sample.travel&&sample.outside<sample.speed)
      assert.ok(Math.abs(sample.travel-sample.expected)<.01,'walking disagrees with movement stats')
      assert.ok(Math.abs(sample.sim-sample.wall)<.1,'match clock drifted by at least 100 ms')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
