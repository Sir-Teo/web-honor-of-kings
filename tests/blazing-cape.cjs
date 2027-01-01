const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,quality,reduced,flat){
  const touch=width<1000,errors=[]
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
  const press=s=>touch?p.tap(s):p.click(s)
  const snap=name=>process.env.CAPTURE&&p.screenshot({path:'.work/cape-'+width+'-'+name+'.jpg'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(12000)
  await p.addInitScript(({quality,flat})=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality}))
    if(flat){
      const proto=HTMLCanvasElement.prototype,get=proto.getContext
      proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
    }
    const ctx=CanvasRenderingContext2D.prototype,{stroke,fill,fillText}=ctx
    window.effects={}
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#ff7549')effects.rim=true
      return stroke.apply(this,args)
    }
    ctx.fill=function(...args){
      if(this.fillStyle==='#ff6a28')effects.fire=true
      return fill.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(/^Conflagration · /.test(text))effects.warning=text
      return fillText.call(this,text,...args)
    }
  },{quality,flat})
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Daji")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {purchase,indexOf,sell}=await import('./equipment.js')
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.bot=this.defend=()=>{}
        this.wave=Infinity
        this.time=20
        Object.assign(this.player,{x:50,y:50})
        window.enemy=Object.assign(this.heroes[5],{x:53,y:50,gold:4000,revealed:21})
        if(!purchase(enemy,indexOf(1331)))throw Error('purchase failed')
        window.step=n=>{while(n-->0)tick.call(game,1/30)}
        window.removeCape=()=>sell(enemy,0)
        step(15)
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>effects.rim&&effects.warning)
    assert.equal(await p.evaluate(()=>effects.warning),'Conflagration · 0.5s')
    assert.equal(await p.evaluate(()=>!!effects.fire),!reduced)
    await snap('warning')
    await p.evaluate(()=>{window.effects={};step(26)})
    await p.waitForFunction(()=>effects.rim&&game.player.imperil>game.time)
    await snap('pulse')
    const disappear=async action=>p.evaluate(async action=>{
      if(action==='hide')Object.assign(enemy,{hiddenUntil:game.time+2,revealed:0})
      else removeCape()
      step(1)
      window.effects={}
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return effects
    },action)
    assert.deepEqual(await disappear('hide'),{})
    await snap('hidden')
    await p.evaluate(()=>{enemy.hiddenUntil=0;step(2)})
    await p.waitForFunction(()=>effects.rim&&effects.warning)
    assert.deepEqual(await disappear('sell'),{})
    assert.deepEqual(errors,[])
    console.log(width,height,quality,'Cape warning, pulse, stealth and sale passed')
  }catch(error){
    await snap('error')
    console.error(errors)
    throw error
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    await check(browser,1280,720,'high',false,false)
    await check(browser,740,320,'eco',false,false)
    await check(browser,390,844,'standard',true,true)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
