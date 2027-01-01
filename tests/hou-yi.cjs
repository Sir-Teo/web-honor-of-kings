const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchBrowser()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[],sounds=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('/audio/169-'))sounds.push(r.url().split('/').pop())
      })
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(3)')
      await p.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          const bird=objects.find(o=>o.name==='Burning Sun Arrow')
          if(bird){window.bird=bird;window.stage=this}
          return add.apply(this,objects)
        }
        window.count=name=>stage.children.filter(o=>o.name===name&&o.visible).length
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;window.step=()=>tick.call(game,1/30);this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:40,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[5],{x:48,y:50,hp:20000,max:20000})
          }
          if(window.hold)return
          tick.call(this,dt)
          const zone=window.pausePhase&&this.fx.find(f=>f.solar===window.pausePhase)
          if(zone&&this.time-zone.start>=(zone.solar==='aim'?.28:.06))window.hold=true
          const sun=this.sunArrows[0]
          if(sun&&sun.travel>=window.pauseAt)window.hold=true
          if(this.shots.some(s=>s.bow&&s.enhanced&&s.x>=43)&&!window.tripleSeen){
            window.tripleSeen=true
            window.hold=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      // Playwright exposes held and simultaneous touch input via Chromium.
      // WebKit exercises taps and keyboard holds on the same mobile layouts.
      const cdp=hasTouch&&browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      async function center(selector){
        const b=await p.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      if(cdp)await touch('touchStart',[await center('#attack')])
      else await p.keyboard.down('Space')
      await p.waitForFunction(()=>document.querySelector('.bow')?.innerText.includes('Triple Shot'))
      const snap=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+width+name+'.jpg'})
      }
      await p.waitForFunction(()=>window.hold&&count('jian_dr_02')===3)
      await p.waitForFunction(()=>document.querySelector('#buffs img[src="assets/status-16901.png"]')?.naturalWidth===46)
      await snap('triple')
      if(cdp)await touch('touchEnd',[])
      else await p.keyboard.up('Space')
      await p.evaluate(()=>window.hold=false)
      await p.waitForFunction(()=>!game.shots.some(s=>s.bow))
      await p.evaluate(()=>{
        game.heroes[5].x=82
        window.pauseAt=4
        window.hold=false
      })
      if(cdp){
        const origin=await center('.spell.s2')
        await touch('touchStart',[origin])
        await touch('touchMove',[{...origin,x:origin.x+36}])
      }else{
        // Portrait camera framing puts the hero above the viewport center.
        const y=await p.evaluate(async()=>{
          const {groundAspect}=await import('./terrain.js')
          return innerHeight/2+(game.player.y-game.audioView.y)*groundAspect*innerWidth/(2*game.audioView.halfWidth)
        })
        await p.mouse.move(width*.74,y)
        await p.keyboard.down('r')
      }
      await p.waitForFunction(()=>game.input.preview?.x>.99)
      if(cdp)await touch('touchEnd',[])
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>window.hold&&bird.visible&&bird.position.x>43)
      assert.equal(await p.evaluate(()=>count('jiantou_van_01')),3)
      const pose=()=>p.evaluate(()=>Object.values(bird.bones).filter(b=>b.name==='tuowei').map(b=>b.matrixWorld.elements[13]))
      const start=await pose()
      await snap('phoenix')
      await p.evaluate(()=>{window.pauseAt=9;window.hold=false})
      await p.waitForFunction(()=>window.hold&&bird.position.x>=49)
      assert.notDeepEqual(await pose(),start)
      await p.evaluate(()=>{window.pauseAt=Infinity;window.hold=false})
      await p.waitForFunction(()=>game.heroes[5].stun>game.time+2)
      await p.waitForFunction(()=>game.sunArrows.length===0)
      await p.waitForFunction(()=>!bird.visible&&count('jiantou_van_01')===0)
      assert.ok(sounds.includes('169-hit.wav'))
      await p.waitForTimeout(200)
      assert.ok(sounds.includes('169-sun.wav'))
      await p.evaluate(()=>{window.pausePhase='aim';game.heroes[5].x=45})
      if(hasTouch)await press('.spell.s1')
      else{
        await p.mouse.move(792,360)
        await p.keyboard.press('e')
      }
      await p.waitForFunction(()=>window.hold&&count('yuanxuanze_van_01')===3)
      const castPoint=await p.evaluate(()=>game.fx.find(f=>f.solar==='aim').p)
      await snap('zone')
      await p.evaluate(()=>{window.pausePhase='strike';window.hold=false})
      await p.waitForFunction(()=>window.hold&&count('zhu_van_01')===1)
      const impact=await p.evaluate(()=>{
        const beam=stage.children.find(m=>m.name==='houyi_van_01'&&m.visible)
        return {x:beam.position.x,y:beam.position.z}
      })
      assert.deepEqual(impact,castPoint)
      await snap('strike')
      await p.evaluate(()=>{window.pausePhase=null;window.hold=false})
      await p.waitForFunction(()=>count('houyi_van_01')===0&&count('zhu_van_01')===0)
      await p.evaluate(async()=>{
        window.hold=true
        const u=game.player
        Object.assign(u,{chastise:3,chastiseUntil:game.time+3,next:0,busy:0})
        for(const y of [47,53]){
          const m=game.add(1,'minion',{x:y===47?47:49,y},4000,1,2)
          Object.assign(m,{skin:'wizard1',speed:0,stun:game.time+3})
          if(y===53)window.entering=m
        }
        game.cast(u,0)
        u.busy=0
        game.attack(u,game.heroes[5])
      })
      await p.waitForFunction(()=>count('Volley target')===1)
      await p.evaluate(()=>entering.x=47)
      await p.waitForFunction(()=>count('Volley target')===2)
      await p.evaluate(()=>{for(let i=0;i<10;i++)step()})
      await p.waitForFunction(()=>count('jian_dr_02')===9&&count('jiantou_van_01')===9)
      await p.waitForFunction(()=>count('Volley target')===2)
      await p.waitForSelector('#attack.empowered[aria-label="Attack · Triple Shot and Arrow Volley"]')
      await p.waitForFunction(()=>document.querySelector('#buffs img[src="assets/status-16911.png"]')?.naturalWidth===46)
      await snap('volley')
      await p.evaluate(()=>window.hold=false)
      await p.waitForFunction(()=>count('jian_dr_02')===0&&count('jiantou_van_01')===0)
      await p.evaluate(()=>{
        game.player.multi=game.player.chastiseUntil=0
        game.input.hover=game.heroes[5]
      })
      await p.waitForFunction(()=>!count('Volley target')&&!document.querySelector('#attack.empowered'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Triple Shot, animated phoenix, Afterglow, nine arrows and hit sounds OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
