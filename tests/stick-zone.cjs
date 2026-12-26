const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,mode] of [[320,568,'fixed'],[844,390,'follow'],[1136,640,'visual']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(20000)
      const cdp=await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async sel=>{
        const b=await p.locator(sel).boundingBox()
        return {id:1,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      const zone=p.locator('#stickDeadZone')
      const layout=async()=>{
        await p.tap('[aria-controls=optionsLayout]')
        await zone.evaluate(el=>el.closest('.stickZone').scrollIntoView({block:'center'}))
      }
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences'))?.stickDeadZone)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const prior=await saved()
      await p.tap('#settings')
      await layout()
      assert.equal(await zone.inputValue(),'0')
      await zone.press('End')
      assert.equal(await zone.getAttribute('aria-valuetext'),'40% of thumb travel')
      assert.ok(await zone.evaluate(el=>el.closest('section').scrollWidth<=el.closest('section').clientWidth+1))
      const pad=await center('.stickPad'),state=p.locator('.stickTrial span')
      await send('touchStart',pad)
      await send('touchMove',{...pad,x:pad.x+7})
      assert.equal(await state.textContent(),'Stopped')
      await send('touchMove',{...pad,x:pad.x+32})
      assert.equal(await state.textContent(),'Moving')
      await send('touchCancel')
      assert.equal(await state.textContent(),'Stopped')
      await p.tap('form.settings>button[type=button]')
      assert.equal(await saved(),prior)
      await p.tap('#settings')
      await layout()
      assert.equal(await zone.inputValue(),'0')
      await zone.press('End')
      if(mode!=='fixed')await p.locator('[name=stickMode]').press(mode==='follow'?'Home':'ArrowLeft')
      await p.tap('form.settings .gold')
      assert.equal(await saved(),40)
      await p.reload()
      await p.tap('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.wave=Infinity;this.bot=this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
          }
          tick.call(this,dt)
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.25)
      assert.equal(await p.evaluate(()=>game.settings.stickMode),mode)
      const stick=await center('#stick')
      const travel=(await p.locator('#stick').boundingBox()).width/3
      const small={...stick,x:stick.x+.25*travel},far={...stick,x:stick.x+.65*travel}
      await p.tap('#recall')
      await p.waitForFunction(()=>game.player.recall>game.time)
      await send('touchStart',stick)
      await send('touchMove',small)
      const tick=await p.evaluate(()=>game.time)
      await p.waitForFunction(t=>game.time>t+.1,tick)
      assert.ok(await p.evaluate(()=>game.player.recall>game.time&&game.player.x===50&&!game.input.move.x))
      assert.ok(await p.isHidden('#stick span'))
      await send('touchMove',far)
      await p.waitForFunction(()=>!game.player.recall&&game.player.x>50&&game.input.move.x>.99)
      assert.ok(await p.isVisible('#stick span'))
      const spell={...await center('.spell.s1'),id:2}
      await send('touchStart',far,spell)
      await send('touchMove',small,{...spell,x:spell.x-30})
      await p.waitForFunction(()=>game.input.aiming&&!game.input.move.x&&!game.input.move.y)
      await send('touchCancel')
      await p.waitForFunction(()=>!game.input.aiming)
      await p.tap('#pause')
      await p.tap('.pauseMenu nav button:nth-child(3)')
      await layout()
      assert.equal(await zone.inputValue(),'40')
      await zone.press('Home')
      assert.equal(await saved(),0)
      await p.tap('#resume')
      await send('touchStart',stick)
      await send('touchMove',small)
      await p.waitForFunction(()=>game.input.move.x>.99)
      await send('touchEnd')
      await p.waitForFunction(()=>!game.input.move.x)
      assert.deepEqual(errors,[])
      console.log(width,height,mode,'preview, persistence, Recall, simultaneous aim, pause and steering passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
