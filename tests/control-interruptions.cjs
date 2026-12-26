// Keep keyboard holds and simultaneous touch gestures independent when an
// OS shortcut swallows keyup or the browser retargets a captured gesture.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(30000)
    await sendTouch.redirect(p,'#common,#shadow')
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Gao")')
    await p.tap('#commonPick')
    await p.tap('[data-common=teleport]')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.g){
          window.g=this
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[1,1,1]})
        }
        tick.call(this,dt)
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.g?.time>.2)
    const send=await sendTouch(p)
    const point=async(selector,id=2)=>{
      const {x,y,width,height}=await p.locator(selector).first().boundingBox()
      return {x:x+width/2,y:y+height/2,id}
    }
    const commandUp=()=>p.evaluate(()=>dispatchEvent(new KeyboardEvent('keyup',{key:'Meta',code:'MetaLeft'})))
    const stick=await point('#stick',1),thumb={...stick,x:stick.x+32}
    const spell=await point('#common'),shadow=await point('#shadow')
    // Loss of joystick capture can also arrive on the field. The other
    // thumb should keep its aim while the hero stops moving.
    await p.evaluate(()=>document.querySelector('#stick').addEventListener('pointerdown',e=>{
      window.steerId=e.pointerId
    },{once:true}))
    await send('touchStart',stick)
    await send('touchMove',thumb)
    await p.waitForFunction(()=>g.input.move.x>.9)
    const cast=await point('.spell.s0')
    await send('touchStart',thumb,cast)
    await send('touchMove',thumb,{...cast,x:cast.x-35})
    await p.waitForFunction(()=>g.input.aiming&&!document.querySelector('#skillWheel').hidden)
    await p.evaluate(()=>document.querySelector('#overlay').dispatchEvent(new PointerEvent('lostpointercapture',{
      pointerId:window.steerId,pointerType:'touch',bubbles:true
    })))
    assert.ok(await p.evaluate(()=>!g.input.move.x&&!g.input.move.y&&g.input.aiming))
    await send('touchCancel')

    await send('touchStart',stick)
    await send('touchMove',thumb)
    await p.waitForFunction(()=>g.input.move.x>.9)
    await send('touchStart',thumb,spell)
    await send('touchEnd',spell)
    assert.equal(await p.evaluate(()=>window.forwarded),'pointerup')
    assert.ok(await p.isVisible('#portalMap'),'retargeted tap should open Teleport')
    await send('touchEnd')
    await p.tap('.travelCancel')

    // A primary tap can also receive a native click after the lift.
    // Long presses and canceled presses should never trigger either path.
    await p.evaluate(()=>{
      window.activations=0
      document.querySelector('#common').addEventListener('click',()=>activations++)
    })
    await send('touchStart',spell)
    await p.waitForSelector('#skillTip')
    await send('touchEnd')
    await send('touchStart',spell)
    await send('touchCancel')
    assert.ok(await p.isHidden('#skillTip'))
    assert.equal(await p.evaluate(()=>activations),0)
    await p.tap('#common')
    assert.ok(await p.isVisible('#portalMap'))
    assert.equal(await p.evaluate(()=>activations),1)
    await p.tap('.travelCancel')

    // Leaving the target and returning before release still cancels a tap.
    await send('touchStart',stick)
    await send('touchMove',thumb)
    await send('touchStart',thumb,shadow)
    await send('touchMove',thumb,{...shadow,x:shadow.x-30})
    await send('touchMove',thumb,shadow)
    await send('touchEnd',shadow)
    assert.ok(await p.evaluate(()=>!g.player.shadowReady))
    await send('touchStart',thumb,shadow)
    await send('touchEnd',shadow)
    assert.ok(await p.evaluate(()=>g.player.shadowReady>g.time&&g.input.move.x>.9))
    await send('touchEnd')

    // Command can swallow a held skill's keyup. A delayed release
    // should leave the skill available and its preview closed.
    await p.keyboard.down('q')
    await p.waitForFunction(()=>g.input.aiming)
    await commandUp()
    assert.ok(await p.evaluate(()=>!g.input.aiming),'keyboard aim should be canceled')
    await p.keyboard.up('q')
    assert.ok(await p.evaluate(()=>!g.player.cd[0]))
    await p.keyboard.down('Tab')
    await p.waitForSelector('#liveScore')
    await commandUp()
    assert.ok(await p.isHidden('#liveScore'),'keyboard score preview should close')
    await p.keyboard.up('Tab')
    assert.ok(await p.isHidden('dialog[open]'))

    await p.evaluate(()=>g.settings.clickCast=true)
    await p.keyboard.press('q')
    await p.waitForFunction(()=>g.input.aiming)
    await commandUp()
    assert.ok(await p.evaluate(()=>g.input.aiming),'click-to-cast stays selected')
    await p.keyboard.press('Escape')

    // The same interruption must leave a pointer-owned hold alone.
    for(const [selector,visible] of [['.teammate','#allyPeek'],['#score','#liveScore'],['.spell.s0','#skillWheel']]){
      const target=await point(selector,1)
      await send('touchStart',target)
      if(visible==='#skillWheel')await send('touchMove',{...target,x:target.x-35})
      await p.waitForSelector(visible)
      await commandUp()
      assert.ok(await p.isVisible(visible),selector)
      await send('touchCancel')
      await p.waitForSelector(visible,{state:'hidden'})
    }
    // Some browsers deliver a clean lift after a flick without a click.
    await p.evaluate(()=>document.querySelector('#shop').addEventListener('touchend',
      e=>e.preventDefault(),{passive:false,once:true}))
    await p.tap('#shop')
    await p.waitForSelector('dialog[open] .equipment')
    assert.deepEqual(errors,[])
    console.log('Retargeted touch taps and interrupted keyboard holds OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
