const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const walk=i=>'[data-pit="'+i+'"] [data-walk="'+i+'"]'
  const open=async()=>{
    await press('#score')
    await press('[data-panel="2"]')
    await p.waitForSelector('.river-report [data-pit="0"]')
  }
  const closed=()=>p.waitForSelector('dialog[open]',{state:'hidden'})
  const eta=()=>p.evaluate(async()=>{
    const {travelSeconds}=await import('./map-route.js')
    return Math.ceil(travelSeconds(game,null,true))
  })
  const verify=async (index,waiting=false)=>{
    const state=await p.evaluate(({index,waiting})=>{
      const {input,player,bosses}=game
      const order=waiting?input.respawnRoute:input.order
      const {x,y}=bosses[index].spawn
      return {
        near:Math.hypot(order.goal.x-x,order.goal.y-y)<=2.5+1e-6,
        walk:!!order.avoid&&!order.attackMove&&!order.target&&!order.queue.length,
        waiting:!player.hp&&!input.order&&order.life===player.life,
        live:!!player.hp&&!input.respawnRoute,
        signal:!!(game.call||game.signalReport)
      }
    },{index,waiting})
    assert.deepEqual(state,{near:true,walk:true,waiting,live:!waiting,signal:false})
  }
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    // Keep display refresh, native clicks and match order processing live.
    // Only advance the simulation when a test crosses a known boundary.
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        window.at=t=>{g.time=t-1/30;tick.call(g,1/30)}
        at(209)
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.game?.time===209)
    await open()
    assert.equal(await p.locator('[data-walk]:visible:enabled').count(),0)
    await p.evaluate(()=>at(210))
    const button=p.locator(walk(0))
    await button.waitFor()
    assert.match(await button.innerText(),/Walk\s+~\d+s/)
    assert.equal(await p.locator('[data-rally="0"]').count(),0,'walking opens before Assemble')
    assert.equal(await p.locator('[data-walk=falcon],[data-walk=sprite]').count(),0,'unseen side objectives')

    // The clock refreshes this same card while a finger is down. Replacing
    // the advertised spawn must invalidate the press even on the same pit.
    await button.scrollIntoViewIfNeeded()
    await button.evaluate(b=>b.addEventListener('click',()=>window.lifted=true,{once:true}))
    const hold=await gesture(p,button,touch)
    await hold.down()
    await p.evaluate(()=>{game.bosses[0].deadUntil+=2;at(214)})
    await p.waitForFunction(()=>document.querySelector('[data-pit="0"] b')?.textContent.includes('00:28'))
    await hold.up()
    // The WebKit gesture helper sends synthetic pointer events without a click.
    if(touch&&process.env.WEBKIT==='1')
      await button.evaluate(b=>b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})))
    await p.waitForFunction(()=>window.lifted)
    assert.ok(await p.evaluate(()=>document.querySelector('dialog[open]')&&!game.input.order&&!game.call))

    await p.evaluate(()=>{game.scout(game.player,game.falcon,4,1);at(214.5)})
    await p.waitForSelector(walk('falcon'))
    await p.evaluate(()=>at(216))
    await p.waitForSelector(walk('falcon'),{state:'detached'})
    await p.evaluate(()=>at(245))
    await p.waitForSelector('[data-pit="0"] [data-rally="0"]')
    const live=await button.innerText()
    assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await button.scrollIntoViewIfNeeded()
    if(process.env.CAPTURE)await p.screenshot({path:'.work/objective-walk-'+width+'.png'})
    await press(walk(0))
    await closed()
    await verify(0)
    assert.equal(live,'Walk ~'+await eta()+'s')
    assert.ok(await p.evaluate(()=>{
      const {player:u}=game,{x,y}=u
      at(game.time+1/30)
      return x!==u.x||y!==u.y
    }))
    if(touch)await press('#routeStop')
    else await p.keyboard.press('x')
    await p.waitForFunction(()=>!game.input.order)

    await p.evaluate(()=>{
      Object.assign(game.player,{x:50,y:50})
      game.hurt(game.heroes[5],game.player,1e6,false,true)
    })
    await p.waitForSelector('#spawnRoute')
    await open()
    const planned=await p.innerText(walk(1))
    await press(walk(1))
    await closed()
    await verify(1,true)
    assert.equal(planned,'Route ~'+await eta()+'s')
    await p.waitForSelector('#spawnRoute.planned')
    await p.evaluate(()=>at(game.player.deadUntil))
    await verify(1)

    await p.evaluate(()=>{
      game.bosses=[game.storm]
      game.storm.spawn=game.pits[0]
      game.storm.deadUntil=game.time+10
    })
    await open()
    assert.match(await p.innerText('[data-pit="0"]'),/Either pit/)
    assert.equal(await p.locator(walk(0)).count(),0,'no route to a random future pit')
    assert.deepEqual(errors,[])
    console.log(width,height,'Objectives Walk, stale press, Stop, respawn and hidden pits passed')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[844,390],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
