const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('const soul=!impact&&player.hero.id===123?soulGuide(game,hidden):undefined',
      '$&;window.guide=soul')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[193,166,167,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoBuy:false,autoAttack:false,edgeCancel:false,skillIndicator:"precise"})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.4})
        window.foe=Object.assign(g.heroes[5],{x:51,y:48,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Lu Bu")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(process.env.CAPTURE)await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await center('#stick',1)
  const north={...stick,y:stick.y-34},south={...stick,y:stick.y+34}
  const press=await center('.spell.s1',2),aim={...press,x:press.x+32}
  async function sample(tag,n=0){
    const result=await page.evaluate(n=>{
      step(n)
      const {label,queued,origin,shield}=guide
      const button=document.querySelector('.spell.s1')
      return {label,queued,y:origin.y,shield,aria:button.getAttribute('aria-description')}
    },n)
    assert.ok(result.aria.includes(result.label),JSON.stringify(result))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/soul-steer-'+tag+'-'+width+'.png'})
    return result
  }
  await send('touchStart',stick)
  await send('touchMove',north)
  await send('touchStart',north,press)
  await send('touchMove',north,aim)
  await page.waitForFunction(()=>game.input.move.y<-.9&&!document.querySelector('#cancelCast').hidden)
  const miss=await sample('miss')
  assert.equal(miss.label,'No soul target')
  assert.ok(miss.y<43)
  await send('touchMove',south,aim)
  await page.waitForFunction(()=>game.input.move.y>.9)
  const hit=await sample('hit')
  assert.ok(hit.shield>=350)
  assert.equal(hit.label,'1 soul · '+Math.round(hit.shield)+' shield')
  assert.ok(hit.y>45)
  await send('touchEnd',aim)
  const queued=await sample('queued',6)
  assert.ok(queued.queued)
  assert.equal(queued.y,hit.y)
  assert.equal(queued.label,hit.label)
  const landed=await page.evaluate(()=>{
    step(6)
    const fx=game.fx.find(f=>f.halberd==='soul')
    return {y:fx.p.y,shield:game.player.shield,loss:Math.round(foe.max-foe.hp)}
  })
  await send('touchEnd')
  assert.equal(landed.y,hit.y)
  assert.equal(landed.shield,hit.shield)
  assert.ok(landed.loss>0)
  assert.deepEqual(errors,[])
  console.log(width,height,miss.label,hit.label,queued.label,landed)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
