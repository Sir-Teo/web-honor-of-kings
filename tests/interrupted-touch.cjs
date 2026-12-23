const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height] of [[844,390],[390,844]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const cdp=await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const point=async(sel,id)=>{
        const box=await p.locator(sel).boundingBox()
        return {x:box.x+box.width/2,y:box.y+box.height/2,id}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.g){
            const g=window.g=this
            g.settings.autoBuy=g.settings.autoAttack=false
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:50,y:50,ranks:[1,1,1]})
          }
          tick.call(this,dt)
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.g?.time>.25)
      const s=await point('#stick',1),buy=await point('#quick',2),recall=await point('#recall',3)
      const thumb={...s,x:s.x+40},skill=await point('.spell.s1',2)
      const state=()=>p.evaluate(()=>[g.input.move.x,g.input.move.y,!!g.input.aiming,
        document.querySelector('#skillWheel').hidden,g.player.cd[1],g.player.bag.length,!!g.player.recall])
      const idle=[0,0,false,true,0,0,false]
      async function resume(){
        await p.locator('#resume').press('Enter')
        await p.waitForSelector('dialog[open]',{state:'hidden'})
      }

      // A drag interrupted by focus loss must neither cast nor keep walking.
      await send('touchStart',s)
      await send('touchMove',thumb)
      await send('touchStart',thumb,skill)
      await send('touchMove',thumb,{...skill,x:skill.x-25})
      await p.waitForFunction(()=>g.input.move.x>.9&&g.input.aiming&&!document.querySelector('#skillWheel').hidden)
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pauseMenu')
      const time=await p.evaluate(()=>g.time)
      assert.deepEqual(await state(),idle)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      assert.equal(await p.evaluate(()=>g.time),time)
      await resume()
      await send('touchEnd')
      await p.waitForFunction(t=>g.time>t,time)
      assert.deepEqual(await state(),idle)

      // The live comparison survives a safe area change, then releases
      // both buttons and the stick when the browser loses focus.
      const score=await point('#score',2)
      await send('touchStart',s)
      await send('touchMove',thumb)
      await send('touchStart',thumb,score)
      await p.waitForSelector('#liveScore')
      await send('touchMove',thumb,{...score,y:score.y+50})
      await p.waitForSelector('#liveScore.showValues')
      await p.evaluate(()=>document.documentElement.style.setProperty('--safe-insets','8px 12px 10px 0'))
      await p.waitForFunction(()=>['score','pause'].every(id=>document.getElementById(id).style.position==='fixed'))
      assert.ok(await p.isVisible('#liveScore.showValues'))
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pauseMenu')
      assert.ok(await p.isHidden('#liveScore'))
      assert.ok(await p.evaluate(()=>['score','pause'].every(id=>!document.getElementById(id).style.position)))
      await p.evaluate(()=>document.documentElement.style.removeProperty('--safe-insets'))
      await resume()
      await send('touchEnd')
      assert.ok(await p.isHidden('dialog[open]'))
      assert.deepEqual(await state(),idle)

      // The fourth finger can resume before any interrupted touch lifts.
      await send('touchStart',s)
      await send('touchMove',thumb)
      await send('touchStart',thumb,buy)
      await send('touchStart',thumb,buy,recall)
      await p.evaluate(()=>document.documentElement.style.setProperty('--safe-insets','10px 16px 16px 10px'))
      await p.waitForFunction(()=>['purchaseArea','recall'].every(id=>document.getElementById(id).style.position==='fixed'))
      assert.deepEqual(await point('#quick',2),buy)
      assert.deepEqual(await point('#recall',3),recall)
      await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
      await p.waitForSelector('.pauseMenu')
      assert.ok(await p.evaluate(()=>['purchaseArea','recall'].every(id=>{
        const style=document.getElementById(id).style
        return !style.position&&!style.zIndex
      })))
      await p.evaluate(()=>document.documentElement.style.removeProperty('--safe-insets'))
      const next=await point('#resume',4)
      await send('touchStart',thumb,buy,recall,next)
      await send('touchEnd',next)
      await p.waitForSelector('dialog[open]',{state:'hidden'})
      await send('touchEnd',buy)
      await send('touchEnd',recall)
      assert.deepEqual(await state(),idle)
      await send('touchStart',thumb,buy)
      await send('touchEnd',buy)
      assert.equal(await p.evaluate(()=>g.player.bag.length),1)
      await send('touchEnd')

      // The primary lift gets a native click even after pointerup was canceled.
      await send('touchStart',recall)
      await p.evaluate(()=>{
        Object.defineProperty(document,'hidden',{value:true,configurable:true})
        document.dispatchEvent(new Event('visibilitychange'))
        delete document.hidden
      })
      await p.waitForSelector('.pauseMenu')
      await resume()
      await send('touchEnd')
      assert.equal(await p.evaluate(()=>!!g.player.recall),false)
      await p.tap('#recall')
      await p.waitForFunction(()=>g.player.recall)
      assert.deepEqual(errors,[])
      console.log(width,height,'interrupted steering, aim, purchases, Recall and fresh inputs OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
