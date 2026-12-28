// Deliver three steering changes and two attack slides in one browser
// dispatch per finger. Compare against the same path delivered separately.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.settings,{autoAttack:false,preciseAttack:'off',slideAttack:true})
        Object.assign(p,{x:50,y:50,level:2,ranks:[1,1,0]})
        syncButtons()
        const tick=g.tick.bind(g)
        const rows=[]
        g.tick=dt=>{
          rows.push([Math.sign(g.input.move.x),g.input.attackMode,g.input.attackPressed])
          tick(dt)
        }
        window.advance=n=>{
          frame(last+n*1000/tickRate)
          window.at=0
          return rows.splice(0)
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>window.advance)
  const cdp=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const advance=n=>page.evaluate(n=>advance(n),n)
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const stick=await center('#stick',1),basic=await center('#attack',2)
  const minion=await center('#lastHit',2),tower=await center('#attackTower',2)
  const turn=dx=>({...stick,x:stick.x+dx})
  async function move(batch,thumb,attack){
    await page.evaluate(batch=>{
      window.moveHistory=batch
      window.at=Object.values(batch)[0].at(-1)[0]
    },batch)
    await send('touchMove',thumb,...(attack?[attack]:[]))
    await page.waitForFunction(()=>!Object.keys(moveHistory).length)
  }
  const right=turn(28),left=turn(-28),last=turn(34)
  const inputs=[[.25,right,basic],[1.25,left,minion],[2.25,last,tower]]
  const path=async grouped=>{
    await send('touchStart',stick)
    await send('touchStart',stick,basic)
    if(grouped)await move({
      stick:inputs.map(([t,d])=>[t,d]),attack:inputs.slice(1).map(([t,,b])=>[t,b])
    },last,tower)
    else for(const [t,d,b] of inputs)
      await move({stick:[[t,d]],...(b===basic?{}:{attack:[[t,b]]})},d,b)
    const rows=await advance(4)
    await send('touchEnd')
    assert.deepEqual(await advance(1),[[0,null,false]])
    return rows
  }
  const separate=await path(false)
  assert.deepEqual(separate,[[1,'basic',true],[-1,'minion',true],[1,'tower',true],[1,'tower',false]])
  assert.deepEqual(await path(true),separate)
  // A system interruption before the next draw discards both queues.
  await send('touchStart',stick)
  await send('touchStart',stick,basic)
  await move({stick:[[.25,right],[1.25,left]],attack:[[.25,minion],[1.25,tower]]},left,tower)
  await send('touchCancel')
  assert.deepEqual(await advance(3),Array(3).fill([0,null,false]))
  // In both floating modes the first movement drags the virtual
  // origin right. Returning to the original press is now a left turn.
  for(const mode of ['follow','visual']){
    await page.evaluate(mode=>game.settings.stickMode=mode,mode)
    await send('touchStart',stick)
    await move({stick:[[.3,turn(112)],[1.3,turn(8)]]},turn(8))
    assert.deepEqual(await advance(2),[[1,null,false],[-1,null,false]])
    await send('touchCancel')
    assert.deepEqual(await advance(1),[[0,null,false]])
  }
  // The same 210 ms dispatch can contain a short flick or a hold
  // followed by a drag. Only the latter can start an automatic attack.
  await page.evaluate(()=>Object.assign(game.settings,{preciseAttack:'precise',precisionCast:'adaptive'}))
  for(const first of [.4,5.25]){
    await send('touchStart',basic)
    const aim={...basic,x:basic.x-42}
    await move({attack:[[.1,basic],[first,{...basic,x:basic.x-28}],[6.3,aim]]},aim)
    const rows=await advance(7)
    assert.deepEqual(rows.map(r=>r[1]),[null,null,null,null,first>5?'basic':null,null,null])
    assert.ok(await page.isVisible('#skillWheel'))
    await send('touchCancel')
    assert.deepEqual(await advance(1),[[0,null,false]])
  }
  // The hold-to-inspect deadline falls between the previous draw
  // and a single dispatch with a move on each side of one second.
  await page.evaluate(()=>Object.assign(game.settings,{holdSkillInfo:true,touchCast:'release'}))
  const skill=await center('.spell.s0',3)
  for(const early of [true,false]){
    await send('touchStart',skill)
    for(const n of [8,8,8,5])await advance(n)
    const aim={...skill,x:skill.x-35}
    await move({skill:[[.5,{...skill,x:skill.x-(early?24:2)}],[1.5,aim]]},aim)
    await advance(2)
    assert.equal(await page.isVisible('#skillWheel'),early)
    assert.equal(await page.isVisible('#skillTip'),!early)
    await send('touchCancel')
    await advance(1)
  }
  // A second finger can leave the score or gear and return inside
  // between two draws. That swipe must not open a menu or stop steering.
  await send('touchStart',stick)
  await send('touchMove',right)
  await advance(1)
  for(const key of ['pause','score']){
    const point=await center('#'+key,2),back={...point,x:point.x+12}
    await send('touchStart',right,point)
    await move({[key]:[[.25,{...point,y:point.y+60}],[.5,back]]},right,back)
    await send('touchEnd',back)
    assert.ok(await page.isHidden('dialog[open]'),key+' swipe opened a menu')
    assert.equal((await advance(1))[0][0],1)
  }
  // Stop between the two switching thresholds. The last boundary
  // crossed within the batch determines the visible preview.
  const score=await center('#score',2)
  await send('touchStart',right,score)
  await page.waitForSelector('#liveScore')
  for(const [dy,y,stats] of [[45,24,true],[6,28,false]]){
    const end={...score,y:score.y+y}
    await move({score:[[.25,{...score,y:score.y+dy}],[.5,end]]},right,end)
    assert.equal(await page.isVisible('#liveScore.showValues'),stats)
    assert.equal((await advance(1))[0][0],1)
  }
  await send('touchEnd')
  assert.ok(await page.isHidden('#liveScore'))
  // Paint the description before a delayed batch arrives. Only a
  // deliberate drag sampled before the hold deadline may reclaim aim.
  await advance(1)
  await page.evaluate(()=>{
    const cast=game.cast.bind(game)
    window.fired=[]
    game.cast=(u,i,aim,...rest)=>{
      const result=cast(u,i,aim,...rest)
      if(u===game.player)fired.push([i,result,aim?.x])
      return result
    }
  })
  for(const [when,dx,aiming] of [[-1.5,2,false],[-.5,24,false],[-32,24,false],[-1.5,24,true]]){
    await send('touchStart',skill)
    for(const n of [8,8,8,7])await advance(n)
    assert.ok(await page.isVisible('#skillTip'))
    const aim={...skill,x:skill.x-42}
    await move({skill:[[when,{...skill,x:skill.x-dx}],[.5,aim]]},aim)
    await advance(1)
    assert.equal(await page.isVisible('#skillWheel'),aiming,'delayed drag '+when+' '+dx)
    assert.equal(await page.isVisible('#skillTip'),!aiming)
    assert.equal(await page.getAttribute('.spell.s0','aria-describedby'),aiming?null:'skillTip')
    assert.equal(await page.evaluate(()=>game.input.cancel),!aiming)
    await send('touchEnd')
    await advance(1)
    assert.ok(await page.isHidden('#skillTip'))
    assert.ok(await page.isHidden('#skillWheel'))
    const shots=await page.evaluate(()=>fired)
    assert.equal(shots.length,aiming?1:0)
    if(aiming)assert.ok(shots[0][0]===0&&shots[0][1]&&shots[0][2]<-.99,JSON.stringify(shots))
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'grouped touches preserve turns, attack slides, floating origins, cancellation, adaptive timing, skill holds and scoreboard gestures')
  await page.close()
}
async function run(){
  const browser=await launchChrome()
  try{
    await check(browser,844,390)
    await check(browser,390,844)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
