// Follow a queued line from the final walking step while the selected
// enemy lunges across it. Keep the joystick down through release.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,oak){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('const pierce=player.hero.id','const pierce=window.line=player.hero.id')
      .replace('placeUnitBars(otherBars,occupied,w,h)',`$&
        const pierceAt=window.line?.contacts.find(h=>h.target===window.foe)?.p
        if(pierceAt){
          const [x,y]=hudPoint(pierceAt),r=1.6*s
          window.lineMarker={bar:sorted.find(b=>b.u===window.foe).bounds,
            left:x-r,right:x+r,top:y-r*aspect,bottom:y+r*aspect}
        }`)
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,166,184],[167,112,193,142,110]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:true,groupAim:false,autoBuy:false,autoAttack:false,edgeCancel:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:g.time+8/30})
        window.foe=Object.assign(g.heroes[5],{x:53,y:48,empowered:g.time+4,revealed:50,hp:5000,max:5000})
        g.attack(foe,g.add(0,'minion',{x:53,y:42.5},5000,1,1))
        if(!foe.staffDash||!g.lockHero(foe))throw Error('Missing marked staff lunge')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+(oak?'Consort Yu':'Daji')+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{step();return drawn.has(game.player)&&drawn.has(foe)})
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await center('#stick',1),walk={...stick,y:stick.y-32},press=await center('.spell.s0',2)
  async function read(stage){
    const frame=await page.evaluate(()=>{
      step()
      const hit=line?.contacts.find(h=>h.target===foe)
      return {ring:window.lineMarker,at:hit?.at,from:line?.origin.y,to:hit?.p?.y,aria:document.querySelector('.spell.s0').getAttribute('aria-description')}
    })
    assert.equal(frame.to,44)
    assert.ok(frame.from<44)
    assert.match(frame.aria,/Wukong · Dash path · .* · −\d+ HP/)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(oak?'oak':'soul')+'-staff-'+stage+'-'+width+'.png'})
    const {bar,left,right,top,bottom}=frame.ring
    assert.ok(bar.left>right||bar.right<left||bar.top>bottom||bar.bottom<top,JSON.stringify(frame.ring))
    return frame
  }
  await send('touchStart',stick)
  await send('touchMove',walk)
  await page.waitForFunction(()=>game.input.move.y<-.9)
  await send('touchStart',walk,press)
  const held=await read('held')
  await send('touchEnd',press)
  assert.equal(await page.evaluate(()=>game.input.bufferedSkill?.i),0)
  const queued=await read('queued')
  assert.equal(queued.at,held.at)
  assert.equal(queued.from,held.from)
  if(width===320)assert.ok(await page.evaluate(()=>{
    const button=document.querySelector('#cancelQueued')
    const mark=getComputedStyle(button,'::before')
    const r=button.getBoundingClientRect()
    return r.left+button.clientLeft+parseFloat(mark.left)+parseFloat(mark.width)<lineMarker.left&&
      document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===button
  }),'Keep Cancel reachable and the close end of the ring visible')
  const launch=await page.evaluate(()=>{
    step(6);step(2)
    return {from:game.player.y,at:line?.contacts.find(h=>h.target===foe)?.at}
  })
  assert.deepEqual(launch,{from:held.from,at:held.at})
  await send('touchEnd')
  const actual=await page.evaluate(()=>{
    for(let i=0;i<45&&foe.hp===5000;i++)step(1)
    return {at:game.time,loss:Math.round(5000-foe.hp)}
  })
  assert.equal(actual.at,held.at)
  for(const frame of [queued,held])assert.ok(frame.aria.includes('−'+actual.loss+' HP'))
  assert.deepEqual(errors,[])
  console.log(width,height,oak?'Oak Bolt':'Soul Impact','held, queued and actual',actual)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568,false)
    await check(browser,844,390,true)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
