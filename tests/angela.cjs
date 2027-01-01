const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);window.stage=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.skills button[title="Blazing Brilliance"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype
        const {drawImage,clearRect}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay'){
            window.frameCount=(window.frameCount||0)+1
            window.mark=window.rim=null
          }
          return clearRect.apply(this,args)
        }
        proto.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image.src?.endsWith('/burning-rim.png'))window.rim=true
          if(this.canvas.id==='overlay'&&image.src?.endsWith('/burning.png')){
            window.mark=args[0]/64+4*args[1]/64
          }
          return drawImage.call(this,image,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            window.advance=dt=>tick.call(this,dt)
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:58,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(window.barrage&&this.fireballs.filter(p=>this.time>=p.release).length===5)window.freeze=true
          if(window.turning&&this.player.face.y<-.8)window.freeze=true
          if(window.capture&&this.player.beam>this.time&&this.time-this.player.beamStart>.85)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      // Hold the simulation between commands so all five initial directions
      // can be inspected before a projectile hits anything.
      await p.evaluate(()=>window.freeze=true)
      const session=hasTouch&&await p.context().newCDPSession(p)
      const focus=[]
      for(const long of [false,true]){
        if(hasTouch){
          const button=await p.locator('.spell.s0').boundingBox()
          const point={x:button.x+button.width/2,y:button.y+button.height/2,id:1}
          const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
          await send('touchStart',point)
          await send('touchMove',{...point,x:point.x-button.width*(long?1.08:.45)})
          await p.waitForFunction(()=>game.input.preview?.fraction>0)
          await send('touchEnd')
        }else{
          await p.mouse.move(width*(long?.72:.55),height*.5)
          await cast(0)
        }
        focus.push(await p.evaluate(()=>{
          const b=game.fireballs.find(b=>b.lane===2)
          if(!b)throw Error('No barrage after aim')
          const {x,y}=b.axis
          const distance=-2-2*(x*b.v.x+y*b.v.y)/(x*b.v.y-y*b.v.x)
          game.fireballs.length=0
          game.player.cd[0]=0
          game.player.busy=0
          game.player.mana=game.player.maxMana
          return distance
        }))
      }
      assert.ok(focus[0]>0&&focus[0]<focus[1]&&focus[1]<=9.001,focus)
      await p.evaluate(()=>window.freeze=false)
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      await cast(1)
      await p.waitForFunction(()=>game.cinders.length&&game.heroes[5].stun>game.time&&window.mark===0)
      assert.equal(await p.evaluate(()=>window.rim),null)
      await p.evaluate(()=>window.barrage=true)
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&stage.children.filter(m=>m.name==='huoqiu_fly_01'&&m.visible).length===5)
      assert.ok(await p.evaluate(()=>stage.getObjectByName('anqila_xuanfeng_a_RM').visible))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/angelaFire'+width+'.jpg'})
      await p.evaluate(()=>window.freeze=window.barrage=false)
      await p.waitForFunction(()=>game.heroes[5].burning>=6)
      await p.waitForFunction(()=>document.querySelector('#buffs img[src="assets/status-14202.png"]')?.naturalWidth===46)
      await p.evaluate(()=>window.capture=true)
      await cast(2)
      await p.waitForFunction(()=>window.freeze&&actor.last==='Spell3_2')
      assert.deepEqual(await p.evaluate(()=>[game.heroes[5].burning,window.mark,window.rim]),[10,10,true])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/angela'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>stage.getObjectByName('anqila_qiu01_RM').visible))
      const guard=p.locator('#buffs [data-effect="shieldUntil"]')
      await guard.waitFor()
      assert.match(await guard.getAttribute('aria-label'),/Blazing Brilliance · Control immunity · 2\.5s · [0-9]+ shield/)
      const stick=await p.locator('#stick').boundingBox()
      if(hasTouch)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
        x:stick.x+stick.width/2,y:stick.y+stick.height*.15,id:1
      }]})
      else await p.mouse.move(width/2,height*.18)
      await p.evaluate(()=>{
        game.hurt(game.heroes[5],game.player,game.player.shield+20,false,true)
        window.turning=true
        window.capture=window.freeze=false
      })
      await p.waitForFunction(()=>window.freeze&&!stage.getObjectByName('anqila_qiu01_RM').visible)
      await guard.waitFor({state:'detached'})
      assert.ok(await p.evaluate(()=>game.player.indomitable<=game.time))
      assert.ok(await p.locator('.spell.s2').evaluate(b=>{
        const left=parseFloat(b.style.getPropertyValue('--recast'))
        const ring=getComputedStyle(b,'::before')
        return left>0&&left<=100&&ring.backgroundImage.includes('skill-recast.png')&&
          ring.maskImage.includes('conic-gradient')&&ring.pointerEvents==='none'
      }))
      assert.ok(await p.evaluate(()=>{
        const u=game.player
        return u.x===50&&u.y===50&&['anqila_van_01','anqila_van_02'].every(name=>{
          const m=stage.getObjectByName(name)
          m.geometry.computeBoundingBox()
          const end=m.position.clone().set(0,m.geometry.boundingBox.max.y,0).applyMatrix4(m.matrixWorld)
          return m.visible&&Math.hypot(end.x-u.x-12.25*u.face.x,end.z-u.y-12.25*u.face.y)<.04
        })
      }),'both beam layers track the damage endpoint after shield break')
      if(hasTouch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await cast(2)
      await p.evaluate(()=>window.turning=window.freeze=false)
      await p.waitForFunction(()=>actor.last==='Spell3_3')
      assert.equal(await p.evaluate(()=>game.player.beam),0)
      await p.waitForFunction(()=>!stage.getObjectByName('anqila_van_01').visible&&!stage.getObjectByName('anqila_van_02').visible)
      const hiddenFrame=await p.evaluate(()=>{
        window.freeze=true
        Object.assign(game.heroes[5],{hiddenUntil:game.time+3,revealed:0})
        return frameCount
      })
      await p.waitForFunction(n=>frameCount>n&&window.mark===null,hiddenFrame)
      await p.evaluate(()=>game.heroes[5].hiddenUntil=0)
      await p.waitForFunction(()=>window.mark===10)
      assert.ok(await p.evaluate(()=>{
        const e=game.heroes[5]
        Object.assign(e,{common:'cleanse',commonReady:0})
        return game.useCommon(e)
      }))
      await p.waitForFunction(()=>window.mark===null)
      // Repeat with an intact shield. Stop must release movement and the
      // damage rays while keeping the shell on Angela at her new position.
      await p.evaluate(()=>{
        const u=game.player
        u.cd[2]=0;u.mana=u.maxMana
        game.cast(u,2,{x:1,y:0})
        for(let n=0;n<16;n++)advance(1/30)
      })
      await p.waitForFunction(()=>stage.getObjectByName('anqila_qiu01_RM').visible)
      await cast(2)
      await p.evaluate(()=>{
        game.input.move={x:-1,y:0}
        for(let n=0;n<8;n++)advance(1/30)
        game.input.move={x:0,y:0}
      })
      await p.waitForFunction(()=>{
        const u=game.player,shell=stage.getObjectByName('anqila_qiu01_RM')
        return !u.beam&&u.x<49.5&&u.indomitable>game.time&&shell.visible&&
          Math.abs(shell.position.x-u.x)<.01&&!stage.getObjectByName('anqila_van_01').visible
      })
      assert.equal(await guard.getAttribute('data-timer'),'2.5s')
      await p.evaluate(()=>{for(let n=0;n<76;n++)advance(1/30)})
      await p.waitForFunction(()=>!game.player.shield&&!stage.getObjectByName('anqila_qiu01_RM').visible)
      await guard.waitFor({state:'detached'})
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      assert.match(await p.innerText('.abilityList'),/per pulse/)
      await press('#resume')
      await p.evaluate(()=>{
        const u=game.player,e=game.heroes[5]
        for(let i=0;i<80;i++)advance(.05)
        Object.assign(game.heroes[1],{x:54,y:50}) // Maintain allied vision after defeat.
        game.input.camera={x:54,y:50}
        u.cd[1]=0
        game.cast(u,1,{x:1,y:0})
        for(let i=0;i<4;i++)advance(.05)
        game.hurt(e,u,1e6,false,true)
        for(let i=0;i<16;i++)advance(.05)
      })
      await p.waitForFunction(()=>!game.player.hp&&window.mark!==null&&stage.getObjectByName('anqila_xuanfeng_a_RM').visible)
      await p.evaluate(()=>{for(let i=0;i<60;i++)advance(.05)})
      await p.waitForFunction(()=>window.mark===5&&!stage.getObjectByName('anqila_xuanfeng_a_RM').visible)
      await p.evaluate(()=>{for(let i=0;i<60;i++)advance(.05)})
      await p.waitForFunction(()=>window.mark===null)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Angela fire combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
