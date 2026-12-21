const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const chrome=browser.browserType().name()==='chromium'
    for(const [width,height] of [[740,320],[390,844],[320,568]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({spells:{166:'sprint'}})))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          Object.assign(this.player,{x:50,y:50,ranks:[2,1,1],level:4})
          window.finishDash=()=>{
            for(let j=0;j<30&&this.player.chargeDash;j++)tick.call(this,1/30)
          }
          window.casts=[]
          for(const name of ['cast','useCommon']){
            const fn=this[name]
            this[name]=(...args)=>{
              if(args[0]===this.player)casts.push([name==='cast'?args[1]:3,window.event?.type])
              return fn.apply(this,args)
            }
          }
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.game)
      const casts=()=>p.evaluate(()=>casts)
      assert.equal(await p.evaluate(()=>game.player.common),'sprint')
      await p.tap('.spell.s1')
      assert.deepEqual(await casts(),[[1,'pointerup']])
      await p.tap('#pause')
      await p.tap('.pauseMenu nav button:nth-child(3)')
      const select=p.locator('[name=touchCast]')
      assert.equal(await select.inputValue(),'release')
      await select.selectOption('press')
      await select.scrollIntoViewIfNeeded()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/touch-cast'+width+'.jpg'})
      await p.tap('#resume')
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).touchCast),'press')
      await p.evaluate(()=>{game.player.cd[1]=game.player.whirlUntil=0;casts.length=0})
      if(chrome){
        const cdp=await p.context().newCDPSession(p)
        const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const center=async(sel,id)=>{
          const b=await p.locator(sel).boundingBox()
          return {id,x:b.x+b.width/2,y:b.y+b.height/2}
        }
        const one=await center('.spell.s1',1),two=await center('.spell.s0',2)
        await send('touchStart',one)
        assert.ok(await p.evaluate(()=>game.player.whirlUntil>game.time&&!game.input.preview))
        assert.deepEqual(await casts(),[[1,'pointerdown']])
        await send('touchStart',one,two)
        await send('touchMove',one,{...two,x:two.x-40})
        await p.waitForFunction(()=>game.input.preview?.x<-.99)
        assert.deepEqual(await casts(),[[1,'pointerdown']])
        await send('touchEnd')
      }else{
        await p.tap('.spell.s1')
        await p.tap('.spell.s0')
      }
      assert.deepEqual(await casts(),[[1,'pointerdown'],[0,'pointerup']])
      // Arthur cannot use a common spell in the middle of his dash.
      await p.evaluate(()=>finishDash())
      await p.tap('#common')
      assert.deepEqual(await casts(),[[1,'pointerdown'],[0,'pointerup'],[3,'pointerdown']])
      assert.ok(await p.evaluate(()=>game.player.sprintUntil>game.time))
      assert.deepEqual(errors,[])
      console.log(width,height,'press, release, aimed skill and Sprint OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
