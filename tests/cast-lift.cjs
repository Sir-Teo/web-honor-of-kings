// Deliver fractional points on either side of the Cancel boundary. The
// final lift can be rounded independently of the last visible drag.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:3})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(6000)
    const cdp=browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const center=async selector=>{
      const {x,y,width,height}=await p.locator(selector).boundingBox()
      return {x:x+width/2,y:y+height/2,id:2}
    }
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Daji")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.time=45
        Object.assign(g.settings,{holdSkillInfo:false,autoBuy:false,wheelOrigin:'finger',skillBuffer:5,touchCast:'release'})
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4})
        g.heroes.slice(5).forEach(u=>Object.assign(u,{x:85,y:50}))
        const cast=g.cast.bind(g)
        g.cast=(u,i,aim,portrait,...args)=>{
          const ok=cast(u,i,aim,portrait,...args)
          if(u===g.player)window.casts.push([i,ok,!!aim,!!portrait])
          return ok
        }
      }
      // WebKit's Playwright driver only supports single taps. Use a
      // captured mouse drag with touch semantics for that browser.
      for(const type of ['pointerdown','pointermove','pointerup'])window.addEventListener(type,e=>{
        if(e.pointerType==='mouse')Object.defineProperty(e,'pointerType',{value:'touch'})
        if(!window.sample||!e.target.closest('.spell.s0')||type!==sample.type)return
        Object.defineProperties(e,{clientX:{value:sample.x},clientY:{value:sample.y}})
        window.sample=null
      },true)
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>!!window.g)
    const stick={...await center('#stick'),id:1}
    const right={...stick,x:stick.x+32}
    if(cdp){
      await send('touchStart',stick)
      await send('touchMove',right)
      await p.waitForFunction(()=>g.input.move.x>.9)
    }
    // Positive offsets are inside Cancel or inside the smart tap buffer.
    const rim=[[.2,-.3,'cancel'],[-.2,.3,'aim'],[.2,-2,'aim'],[-.2,2,'cancel'],[.2,-.3,'cancel',200]]
    const buffer=[[.2,-.3,'tap'],[-.2,.3,'tap'],[.2,-2,'aim'],[-.2,2,'tap']]
    // A small drift still in the smart tap buffer has never opened
    // the wheel. Rounding on lift must not start a manual cast.
    for(const [to,aimed] of [[10.25,false],[12,true]]){
      const start=await center('.spell.s0')
      await p.evaluate(()=>{
        window.casts=[]
        Object.assign(g.player,{mana:g.player.maxMana,cd:[0,0,0],busy:0,shotReady:0,action:'Idle'})
      })
      if(cdp)await send('touchStart',right,start)
      else{await p.mouse.move(start.x,start.y);await p.mouse.down()}
      const at=async(type,distance)=>p.evaluate(pos=>window.sample=pos,{type,x:start.x-distance,y:start.y})
      await at('pointermove',9.75)
      if(cdp)await send('touchMove',right,{...start,x:start.x-9.75})
      else await p.mouse.move(start.x-9.75,start.y)
      await p.waitForFunction(()=>!window.sample&&document.querySelector('#skillWheel').hidden)
      await at('pointerup',to)
      if(cdp)await send('touchEnd',start)
      else await p.mouse.up()
      assert.deepEqual(await p.evaluate(()=>casts),[[0,true,aimed,false]],'first drag on lift at '+to)
    }
    for(const mode of ['button','edge','buffer']){
      const edge=mode==='edge'
      for(const [from,to,outcome,delay=0] of mode==='buffer'?buffer:rim){
        const label=JSON.stringify({mode,from,to,delay})
        await p.evaluate(([edge,delay])=>{
          Object.assign(g.settings,{edgeCancel:edge,cancelDelay:delay})
          Object.assign(g.player,{mana:g.player.maxMana,cd:[0,0,0],busy:0,shotReady:0,action:'Idle'})
          g.dajiShots.length=0
          window.casts=[]
        },[edge,delay])
        const start=await center('.spell.s0')
        if(cdp){
          await send('touchStart',right,start)
          await send('touchMove',right,{...start,x:start.x-28})
        }else{
          await p.mouse.move(start.x,start.y)
          await p.mouse.down()
          await p.mouse.move(start.x-28,start.y)
        }
        await p.waitForSelector('#skillWheel')
        const boundary=await p.evaluate(async mode=>{
          const {cancelRadius,edgeRatio}=await import('./skill-wheel.js')
          const el=document.querySelector(mode==='button'?'#cancelCast':'#skillWheel')
          const r=el.getBoundingClientRect()
          const distance=mode==='edge'?edgeRatio*parseFloat(el.style.width)/2:mode==='buffer'?10:cancelRadius(r.width)
          return {x:r.left+r.width/2-distance,y:r.top+r.height/2}
        },mode)
        const point=(type,delta)=>({type,x:boundary.x+(edge?-delta:delta),y:boundary.y})
        if(mode==='button'){
          await p.setViewportSize({width:844,height:await p.evaluate(()=>innerHeight===390?338:390)})
          await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        }
        await p.evaluate(pos=>window.sample=pos,point('pointermove',from))
        if(cdp)await send('touchMove',right,{...boundary,id:2})
        else await p.mouse.move(boundary.x,boundary.y)
        await p.waitForFunction(inside=>!window.sample&&g.input.cancel===inside,mode!=='buffer'&&from>0)
        await p.evaluate(pos=>window.sample=pos,point('pointerup',to))
        if(cdp)await send('touchEnd',{...boundary,id:2})
        else await p.mouse.up()
        const result=await p.evaluate(()=>({
          casts,spent:g.player.mana<g.player.maxMana,cd:g.player.cd[0]>g.time,
          active:!!(window.sample||g.input.preview||g.input.cancel||g.input.bufferedSkill||!document.querySelector('#skillWheel').hidden),
          steering:g.input.move.x>.9
        }))
        const fired=outcome!=='cancel'
        assert.deepEqual(result,{casts:fired?[[0,true,outcome==='aim',false]]:[],spent:fired,cd:fired,
          active:false,steering:!!cdp},label)
      }
    }
    if(cdp){
      await send('touchEnd')
      await p.waitForFunction(()=>!g.input.move.x)
    }
    assert.deepEqual(errors,[])
    console.log('Rounded skill lifts, Cancel protection, intentional flicks and toolbar changes passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
