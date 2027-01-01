const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const {observeBars}=require('./bar-anchors.cjs')

async function check(browser,width,height,webgl){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(webgl?50000:20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(!touch)await observeBars(page)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.wave=Infinity
        g.defend=g.bot=()=>{}
        g.settings.autoAttack=g.settings.holdSkillInfo=false
        g.settings.skillIndicator='precise'
        g.time=60
        g.until=0
        Object.assign(p,{x:72,y:43,ranks:[1,1,1]})
        window.enemy=Object.assign(g.heroes[5],{x:${touch?57:62},y:43,revealed:100})
        window.other=g.heroes[6]
        window.badges=[]
        window.hints=[]
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(text==='Target lost · Aim again')window.hints.push(text)
          if(text==='No path in chase range'||/ · ~[0-9.]+s$/.test(text)){
            const r=this.measureText(text).width/2
            window.badges.push({text,x,y,r})
          }
          return draw.call(this,text,x,y,...args)
        }
        window.advance=n=>{window.badges=[];window.hints=[];frame(last+n*1000/tickRate)}
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?page.tap(s):page.click(s)
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await press('.roster button:has-text("Daji")')
  await press('.confirm button')
  await page.waitForFunction(()=>!!window.advance)
  const skill=page.locator('.spell.s1')
  const step=(n=0)=>page.evaluate(n=>{
    advance(n)
    const b=document.querySelector('.spell.s1')
    return {badges,hints,queued:b.hasAttribute('data-queued'),desc:b.getAttribute('aria-description'),
      approaching:!!document.querySelector('#buffs [data-effect=approach]'),error:game.input.castError,
      target:game.input.castTarget===enemy,walking:game.input.order?.target===enemy}
  },n)
  const capture=async state=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/approach-'+state+'-'+width+(webgl?'-3d':'')+'.png'})
  }
  const checkBadge=(state,warning=true)=>{
    assert.equal(state.badges.length,1,JSON.stringify(state))
    const {text,x,y,r}=state.badges[0]
    assert.ok(x-r>=0&&x+r<=width&&y>0&&y<height,JSON.stringify(state))
    assert.match(text,warning?/^In tower range · ~/:/^Walk · ~/)
    if(touch)assert.ok(state.desc?.includes(text),JSON.stringify(state))
    return parseFloat(text.split('~')[1])
  }
  await step(2)
  if(process.env.CAPTURE){
    if(!webgl)await page.evaluate(()=>{game.onReplayAsset=()=>advance(0);advance(0)})
    await page.waitForLoadState('networkidle')
    await page.evaluate(()=>{game.onReplayAsset=null})
    await step()
  }
  assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  let tap
  if(touch){
    const cdp=await page.context().newCDPSession(page)
    const box=await skill.boundingBox()
    const start={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
    // Chromium may acknowledge a second touch move before dispatching
    // its pointer event. Render the controlled frame after delivery.
    tap=async(type,dx=0)=>{
      if(type==='Move')await page.evaluate(()=>{
        window.moved=false
        window.addEventListener('pointermove',()=>{window.moved=true},{capture:true,once:true})
      })
      await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
        touchPoints:type==='End'?[]:[{...start,x:start.x+dx}]})
      if(type==='Move')await page.waitForFunction(()=>window.moved)
    }
    await tap('Start')
    await tap('Move',-114)
    const aim=await step()
    assert.ok(aim.target&&aim.approaching&&!aim.walking&&!aim.queued,JSON.stringify(aim))
    const eta=checkBadge(aim)
    assert.ok(eta>1)
    await capture('aim')
    await page.evaluate(()=>game.settings.shotWarnings=false)
    assert.equal(checkBadge(await step(),false),eta)
    await page.evaluate(()=>game.settings.shotWarnings=true)
    await tap('End')
  }else{
    const pos=await page.evaluate(()=>bars.get(enemy))
    assert.ok(pos&&pos.x>=0)
    await page.mouse.click(pos.x,pos.y,{button:'right'})
  }
  const walk=await step(1)
  assert.ok(walk.walking&&walk.queued===touch,JSON.stringify(walk))
  const first=checkBadge(walk)
  await step(6)
  const later=await step(6)
  assert.ok(checkBadge(later)<first)
  await capture('walking')
  if(touch)await page.tap('#cancelQueued')
  else await page.keyboard.press('x')
  const cancel=await step()
  assert.ok(!cancel.walking&&!cancel.queued&&!cancel.badges.length&&!cancel.approaching&&!cancel.desc?.includes('~'),JSON.stringify(cancel))
  if(touch){
    // Losing the selected hero during a stationary drag must invalidate
    // the approach, including when a replacement occupies the old spot.
    await tap('Start')
    await tap('Move',-114)
    assert.ok((await step()).target)
    await page.evaluate(()=>{
      Object.assign(enemy,{hiddenUntil:100,revealed:0})
      Object.assign(other,{x:enemy.x,y:enemy.y,revealed:100})
    })
    const lost=await step(1)
    assert.ok(lost.error&&!lost.badges.length&&!lost.approaching,JSON.stringify(lost))
    assert.deepEqual(lost.hints,['Target lost · Aim again'])
    await capture('lost')
    await page.evaluate(()=>{enemy.revealed=100;enemy.hiddenUntil=0})
    assert.ok((await step(1)).error)
    await tap('End')
    assert.ok(!(await step(1)).walking)
    assert.ok(await page.evaluate(()=>!game.player.cd[1]&&!game.input.bufferedSkill))
    // A new swipe can pick an enemy at the same location.
    await tap('Start')
    await tap('Move',-114)
    assert.ok((await step()).target)
    await page.evaluate(()=>{enemy.revealed=0;enemy.hiddenUntil=100})
    assert.ok((await step()).error)
    await tap('Move',-90)
    const reaim=await step()
    assert.ok(reaim.approaching,JSON.stringify({width,reaim}))
    await tap('End')
    assert.ok(await page.evaluate(()=>game.input.order?.target===other))
  }
  // A hold uses the same route preview as a field order, but must
  // follow the active button and vanish on release without another tick.
  await page.evaluate(()=>{
    game.stopAttacks()
    game.until=0
    game.settings.chase='long'
    Object.assign(game.player,{x:72,y:43})
    Object.assign(enemy,{x:62,y:43,hiddenUntil:0,revealed:1000})
    other.x=30
    if(!game.lockTarget(enemy))throw Error('Missing chase lock')
  })
  await step(1)
  const attack=page.locator('#attack'),b=await attack.boundingBox()
  const send=touch&&await require('./send-touch.cjs')(page)
  if(touch)await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:2})
  else await page.keyboard.down('Space')
  const badge=async pattern=>{
    const state=await step(1)
    assert.equal(state.badges.length,1,JSON.stringify(state))
    const {x,y,r,text}=state.badges[0]
    assert.match(text,pattern)
    assert.ok(x-r>=0&&x+r<=width&&y>0&&y<height)
    assert.ok((await attack.getAttribute('aria-description'))?.includes(text))
    assert.ok(await page.evaluate(()=>!game.input.order&&game.input.chase?.target===enemy))
  }
  await badge(/^In tower range · ~/)
  await capture('held-tower')
  await page.evaluate(()=>{
    Object.assign(game.player,{x:37,y:48})
    Object.assign(enemy,{x:42.5,y:42.25})
    game.settings.chase='close'
  })
  await badge(/^No path in chase range$/)
  await capture('blocked')
  await page.evaluate(()=>{game.settings.chase='long'})
  await badge(/^Chase · ~/)
  await capture('held-turn')
  if(touch)await send('touchEnd')
  else await page.keyboard.up('Space')
  assert.equal((await step()).badges.length,0)
  assert.equal(await attack.getAttribute('data-approach'),null)
  assert.ok(await page.evaluate(()=>{
    const {x,y}=game.player
    advance(3)
    return game.player.x===x&&game.player.y===y&&!game.input.chase
  }))
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','aim, tower range, release, blocked and open chases passed')
  await page.close()
}

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[740,320],[320,568],[1280,720]])await check(browser,...size,webgl)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
