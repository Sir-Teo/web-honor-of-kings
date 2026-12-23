// Exercise the live input queue with the same crowded lane as benchmark-fight.
// Let each heading reach a simulation tick before sending the opposite one.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const paced=process.env.PACED==='1'

// Keep the attack finger still while the other two change direction.
// Check the simulation and the visible skill wheel independently.
async function combined(page,cdp){
  const point=async(selector,id)=>{
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const stick=await point('#stick',1),attack=await point('#attack',2),skill=await point('.spell.s1',3)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await page.evaluate(()=>{
    Object.assign(game.settings,{holdSkillInfo:false,preciseAttack:'off',touchCast:'release'})
    game.player.ranks[1]=1
    const tick=game.tick.bind(game)
    game.tick=dt=>{
      const {move,attackMode,aiming}=game.input
      window.combatTick=[Math.sign(move.x),attackMode,aiming]
      return tick(dt)
    }
  })
  await send('touchStart',stick)
  await send('touchStart',stick,attack)
  await send('touchStart',stick,attack,skill)
  let thumb,aim
  for(let i=0;i<12;i++){
    const sign=i%2?-1:1
    thumb={...stick,x:stick.x+sign*28}
    aim={...skill,x:skill.x-32,y:skill.y+sign*26}
    await send('touchMove',thumb,attack,aim)
    await page.waitForFunction(sign=>{
      const wheel=document.querySelector('#skillWheel')
      const [x,mode,aiming]=window.combatTick||[]
      return x===sign&&mode==='basic'&&aiming&&!wheel.hidden&&
        Math.sign(new DOMMatrix(wheel.firstElementChild.style.transform).m42)===sign
    },sign,{timeout:3000})
  }
  await send('touchEnd',attack)
  await page.waitForFunction(()=>combatTick[0]===-1&&!combatTick[1]&&combatTick[2],null,{timeout:3000})
  await send('touchEnd',aim)
  await page.waitForFunction(()=>combatTick[0]===-1&&!combatTick[1]&&!combatTick[2],null,{timeout:3000})
  await send('touchEnd')
  await page.waitForFunction(()=>!combatTick[0]&&!combatTick[1]&&!combatTick[2],null,{timeout:3000})

  // Reverse the contact order. A precision thumb arriving after a skill
  // can hold Attack, but even a long swipe must leave the skill in charge.
  await page.evaluate(()=>Object.assign(game.settings,{preciseAttack:'precise',precisionCast:'adaptive'}))
  await send('touchStart',stick)
  await send('touchMove',thumb)
  await send('touchStart',thumb,skill)
  await send('touchMove',thumb,aim)
  const cursor=()=>page.locator('#skillWheel img').evaluate(el=>el.style.transform)
  await page.waitForSelector('#skillWheel')
  const marker=await cursor()
  await send('touchStart',thumb,aim,attack)
  const swipe={...attack,x:attack.x-44}
  await send('touchMove',thumb,aim,swipe)
  await page.waitForFunction(()=>combatTick[0]===-1&&combatTick[1]==='basic'&&combatTick[2],null,{timeout:3000})
  assert.equal(await cursor(),marker)
  assert.ok(await page.evaluate(()=>!game.input.precision))
  await send('touchEnd',thumb)
  await page.waitForFunction(()=>!combatTick[0]&&combatTick[1]==='basic'&&combatTick[2],null,{timeout:3000})
  assert.equal(await cursor(),marker)
  await send('touchEnd',aim)
  await page.waitForFunction(()=>!combatTick[0]&&combatTick[1]==='basic'&&!combatTick[2],null,{timeout:3000})
  assert.ok(await page.isHidden('#skillWheel'))
  await send('touchEnd')
  await page.waitForFunction(()=>!combatTick[0]&&!combatTick[1]&&!combatTick[2],null,{timeout:3000})
}

async function run(canvas,rate){
  const browser=await launchChrome({canvas})
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(()=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    })
    if(paced)await page.route('**/canvas-actors.js',async route=>{
      const response=await route.fetch()
      const source=await response.text()
      const body=source.replace('function setResolution(scale){',
        '$& (window.scaleChanges??=[]).push({scale,at:performance.now()})')
      assert.notEqual(source,body,'Missing Canvas resolution hook')
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.evaluate(async paced=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        return tick.call(this,dt)
      }
      if(!paced)return
      // The next animation callback can precede the tick that consumes
      // a turn. Also time the end of the game frame containing that tick.
      const raf=requestAnimationFrame
      window.requestAnimationFrame=callback=>callback.name!=='frame'?raf(callback):raf(now=>{
        callback(now)
        const row=window.turns?.at(-1)
        if(row?.tick!=null&&row.eventToDraw==null)row.eventToDraw=performance.now()-row.stamp
      })
    },paced)
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.game?.time>=1)
    const setup=await page.evaluate(()=>{
      while(game.time<13)game.tick(1/30)
      const wave=game.units.filter(u=>u.kind==='minion')
      for(const [i,u] of wave.entries())
        Object.assign(u,{x:44+i%9*1.5,y:49+u.team*2,hp:30000,max:30000,stun:0})
      for(const [i,u] of game.heroes.entries())
        Object.assign(u,{x:45+i%5*2.5,y:47+u.team*6,hp:30000,max:30000})
      const world=document.querySelector('#world')
      return [game.heroes.length,wave.length,!!world.getContext('webgl2')]
    })
    assert.deepEqual(setup,[10,20,!canvas])
    await page.waitForFunction(()=>game.time>=13.65)
    const cdp=await page.context().newCDPSession(page)
    if(!paced)await cdp.send('Emulation.setCPUThrottlingRate',{rate})
    const {x,y}=await page.evaluate(()=>{
      const stick=document.querySelector('#stick'),box=stick.getBoundingClientRect()
      const x=box.x+box.width/2,y=box.y+box.height/2
      const samples=window.turns=[]
      const record=e=>{
        const sign=e.type==='pointerup'?0:Math.sign(e.clientX-x)
        const row={sign,live:Math.sign(game.input.move.x),active:stick.classList.contains('steering')}
        samples.push(row)
        const at=performance.now()
        const stamp=row.stamp=e.timeStamp
        row.wait=at-stamp
        requestAnimationFrame(()=>{
          const now=performance.now()
          row.frame=now-at
          row.eventToFrame=now-stamp
        })
      }
      stick.addEventListener('pointermove',record)
      stick.addEventListener('pointerup',record)
      const tick=game.tick.bind(game)
      game.tick=dt=>{
        const row=samples.at(-1)
        if(row&&row.tick==null&&Math.sign(game.input.move.x)===row.sign){
          row.tick=game.time
          row.eventToTick=performance.now()-row.stamp
        }
        return tick(dt)
      }
      return {x,y}
    })
    const send=(type,offset=0)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{x:x+offset,y,id:1}]
    })
    await send('touchStart')
    // Start the slowdown with the stick held. Pace reversals by wall time
    // so a slower renderer sees the same requested input rate.
    if(paced)await cdp.send('Emulation.setCPUThrottlingRate',{rate})
    const count=paced?20:40,start=performance.now()
    for(let i=0;i<=count;i++){
      if(paced){
        const delay=start+i*125-performance.now()
        if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay))
      }
      if(i===count)await send('touchEnd')
      else await send('touchMove',i%2?-28:28)
      if(!paced||i===count)
        await page.waitForFunction(i=>turns[i]?.tick!=null&&turns[i].frame!=null,i,{timeout:3000})
    }
    const samples=await page.evaluate(()=>turns)
    assert.equal(samples.length,count+1)
    for(const [i,row] of samples.entries()){
      const sign=i===count?0:i%2?-1:1
      assert.equal(row.sign,sign)
      assert.equal(row.live,sign)
      assert.equal(row.active,!!sign)
      assert.ok(row.tick!=null,'Missing simulation response to turn '+i)
      if(paced)assert.ok(row.eventToDraw>=row.eventToTick,'Missing game frame for turn '+i)
    }
    if(!paced)await combined(page,cdp)
    assert.deepEqual(errors,[])
    if(paced){
      const changes=await page.evaluate(()=>window.scaleChanges||[])
      console.log('Canvas scale changes relative to the first turn',changes.map(({scale,at})=>({
        scale,ms:Math.round(at-samples[0].stamp)
      })))
      const mean=key=>(samples.slice(0,8).reduce((sum,row)=>sum+row[key],0)/8).toFixed(1)
      console.log('Canvas',rate+'x CPU time, 125 ms per turn, first eight events to next frame mean',mean('eventToFrame'),'ms')
      console.log('First eight events to handler mean',mean('wait'),'ms, to simulation tick mean',mean('eventToTick'),'ms')
      console.log('First eight events to completed game frame mean',mean('eventToDraw'),'ms')
      // Include time queued before dispatch and the whole draw that
      // consumed the turn. Report the final lift independently.
      const draws=samples.slice(0,count).map(row=>row.eventToDraw).sort((a,b)=>a-b)
      console.log(count,'turns to completed game frame mean',(draws.reduce((a,b)=>a+b)/count).toFixed(1),
        'ms, p95',draws[Math.ceil(count*.95)-1].toFixed(1),'ms, release',samples[count].eventToDraw.toFixed(1),'ms')
    }
    const times=samples.slice(0,count).map(row=>row.frame).sort((a,b)=>a-b)
    console.log(canvas?'Canvas':'WebGL',rate+'x CPU time',count,'turns and release, next frame p95',times[Math.ceil(count*.95)-1].toFixed(1),'ms')
  }finally{await browser.close()}
}

async function main(){
  if(paced){
    const rate=Number(process.env.CPU_RATE??4)
    assert.ok(Number.isFinite(rate)&&rate>=1,'CPU_RATE must be at least 1')
    return run(true,rate)
  }
  for(const canvas of [false,true])for(const rate of [1,4])await run(canvas,rate)
}
main().catch(error=>{console.error(error);process.exitCode=1})
