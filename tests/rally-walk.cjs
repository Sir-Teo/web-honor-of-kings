const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(webgl?45000:15000)
  const press=s=>touch?p.tap(s):p.click(s)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/rally-walk-'+state+'-'+width+(webgl?'-3d':'')+'.png'})
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    const {travelSeconds}=await import('./map-route.js')
    Match.prototype.tick=function(){
      if(window.game)return
      const g=window.game=this
      g.bot=g.defend=()=>{}
      g.wave=Infinity
      g.time=227
      window.advance=()=>tick.call(g,1/30)
      window.remaining=()=>Math.ceil(travelSeconds(g,null,true))
      Object.assign(g.player,{x:50,y:50})
      advance()
    }
  })
  await press('.confirm button')
  await p.waitForFunction(()=>window.game?.time>=227)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await press('#score')
  await press('[data-panel="2"]')
  const rally=p.locator('[data-rally="0"]')
  const walk=p.locator('[data-walk="0"]')
  await walk.waitFor()
  const eta=Number((await walk.innerText()).match(/~(\d+)s/)[1])
  assert.match(await walk.innerText(),/early|At spawn|after spawn/)
  if(!touch){
    await p.locator('[data-boss-guide="0"]').focus()
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('ArrowDown')
    assert.equal(await walk.evaluate(el=>el===document.activeElement),true)
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.walk),'1')
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('ArrowUp')
    assert.equal(await rally.evaluate(el=>el===document.activeElement),true)
  }
  await capture('eta')
  await press('[data-rally="0"]')
  const offer=p.locator(touch?'#openingWalk.rallyWalk':'#openingHint')
  await offer.waitFor()
  assert.match(await offer.innerText(),/Overlord/)
  assert.ok((await offer.innerText()).includes('~'+eta+'s'))
  assert.ok(await p.evaluate(()=>game.call?.type==='gather'&&!game.input.order))
  await capture('offer')
  if(touch){
    const center=await offer.boundingBox()
    assert.ok(center.x>=0&&center.x+center.width<=width&&center.y>=0&&center.y+center.height<=height)
    await offer.tap()
  }else await p.keyboard.press('End')
  await p.waitForFunction(()=>!!game.input.order)
  await offer.waitFor({state:'hidden'})
  assert.ok(await p.evaluate(eta=>{
    const {order}=game.input
    return order.avoid&&!order.attackMove&&!order.target&&game.call?.type==='gather'&&
      Math.hypot(order.goal.x-game.call.x,order.goal.y-game.call.y)<=2.5&&remaining()===eta
  },eta))
  await p.evaluate(()=>{const u=game.player;window.start={x:u.x,y:u.y};advance()})
  assert.ok(await p.evaluate(()=>game.player.x!==start.x||game.player.y!==start.y))
  if(touch)await press('#routeStop')
  else await p.keyboard.press('x')
  await p.waitForFunction(()=>!game.input.order)
  assert.equal(await offer.isVisible(),false)
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','rally, walk ETA, movement and Stop passed')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
