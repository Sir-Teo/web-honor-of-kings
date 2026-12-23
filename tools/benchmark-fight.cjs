// Repeat the same crowded fight on WebGL and Canvas. Fixed timestamps keep
// the workload comparable when the computer cannot draw at the display rate.
const assert=require('node:assert/strict')
const {launchChrome}=require('../tests/launch-browser.cjs')
const mobile=process.env.MOBILE==='1'
const rate=mobile?Number(process.env.CPU_RATE??4):1
assert.ok(Number.isFinite(rate)&&rate>=1,'CPU_RATE must be at least 1')

async function measure(browser,canvas,seed){
  const page=await browser.newPage(mobile?
    {viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true}:
    {viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  try{
    await page.addInitScript(seed=>{
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    },seed)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    if(mobile)await page.tap('#play')
    else await page.click('#play')
    await page.locator('.stage[aria-busy=false] canvas').waitFor()
    await page.evaluate(async canvas=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      let game,now,lineup,draws=0,frame=0
      const samples=[],intervals=[],steps=[],between=[]
      let previous
      Match.prototype.tick=function(dt){
        game=this
        return tick.call(this,dt)
      }
      if(!canvas){
        const gl=WebGL2RenderingContext.prototype
        for(const key of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
          const draw=gl[key]
          gl[key]=function(...args){
            if(this.canvas.id==='world')draws++
            return draw.apply(this,args)
          }
        }
      }
      const raf=requestAnimationFrame
      window.requestAnimationFrame=callback=>callback.name!=='frame'?raf(callback):raf(t=>{
        if(!game||game.time<1){
          now=t
          callback(t)
          return
        }
        if(!frame){
          while(game.time<13)game.tick(1/30)
          const wave=game.units.filter(u=>u.kind==='minion')
          lineup={ids:game.heroes.map(u=>u.hero.id),minions:wave.length}
          for(const [i,u] of wave.entries())
            Object.assign(u,{x:44+i%9*1.5,y:49+u.team*2,hp:30000,max:30000,stun:0})
          for(const [i,u] of game.heroes.entries())
            Object.assign(u,{x:45+(i%5)*2.5,y:47+u.team*6,hp:30000,max:30000})
          game.playerActions=dt=>game.bot(game.player,dt)
        }
        if(frame===50)draws=0
        const before=game.time,start=performance.now()
        callback(now+=1000/60)
        if(frame++>=50){
          const ms=performance.now()-start
          samples.push(ms)
          if(game.time===before)between.push(ms)
          else steps.push(ms)
          intervals.push(t-previous)
        }
        previous=t
        if(samples.length===240){
          const world=document.querySelector('#world')
          window.fightResult={...lineup,draws,steps:steps.slice(),between:between.slice(),samples:samples.slice(),intervals:intervals.slice(),
            time:game.time,hp:game.player.hp,pixels:world.width*world.height}
        }
      })
    },canvas)
    if(mobile){
      await page.tap('.confirm button')
      await page.locator('#score b').first().waitFor()
      const session=await page.context().newCDPSession(page)
      await session.send('Emulation.setCPUThrottlingRate',{rate})
    }else await page.click('.confirm button')
    await page.waitForFunction(()=>window.fightResult,undefined,{timeout:90000})
    const {samples,intervals,steps,between,draws,ids,minions,time,hp,pixels}=await page.evaluate(()=>window.fightResult)
    assert.deepEqual(errors,[])
    assert.ok(ids.length===10&&minions>0)
    assert.equal(draws>0,!canvas,'Unexpected renderer')
    samples.sort((a,b)=>a-b)
    const round=n=>Number(n.toFixed(2)),mid=samples.length/2
    const mean=values=>values.length?round(values.reduce((a,b)=>a+b,0)/values.length):null
    return {renderer:canvas?'Canvas':'WebGL',seed,minions,heroes:ids.join(' '),time,hp:round(hp),
      ...(mobile?{'CPU slowdown':rate,'world pixels':canvas?null:pixels,'intervals over 25ms':intervals.filter(v=>v>25).length}:{}),
      'draws/frame':canvas?null:round(draws/samples.length),
      'step frames':steps.length,'step mean ms':mean(steps),'between steps mean ms':mean(between),
      'mean ms':mean(samples),
      'median ms':round((samples[mid-1]+samples[mid])/2),'p95 ms':round(samples[Math.ceil(samples.length*.95)-1])}
  }finally{await page.close()}
}

async function run(){
  for(const canvas of [false,true]){
    const browser=await launchChrome({canvas})
    try{
      for(const seed of [83,84])console.log(await measure(browser,canvas,seed))
    }finally{await browser.close()}
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
