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
      '$&;window.drawn=flat.actors.drawn').replace('advance=advanceAim(game,hidden)',
      '$&;window.guide=advance')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[193,166,123,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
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
        window.foe=Object.assign(g.heroes[5],{x:51,y:45.8,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Wukong")')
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
  const sample=async(name,n=0)=>{
    const result=await page.evaluate(n=>{
      step(n)
      const {path,hint,label,queued}=guide
      const status=document.querySelector('#status span')
      const b=status?.getBoundingClientRect()
      return {hint,label,queued,origin:path.origin.y,end:path.end,status:status?.textContent,
        fit:b&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&b.height>0}
    },n)
    if(!result.queued){
      assert.ok(result.fit)
      assert.equal(result.status,result.hint)
      assert.ok((await page.locator('.spell.s1').getAttribute('aria-description')).includes(result.hint))
    }
    if(process.env.CAPTURE)await page.screenshot({path:'.work/advance-steer-'+name+'-'+width+'.png'})
    return result
  }
  await send('touchStart',stick)
  await send('touchMove',north)
  await send('touchStart',north,press)
  await send('touchMove',north,aim)
  await page.waitForFunction(()=>game.input.move.y<-.9&&!document.querySelector('#cancelCast').hidden)
  const miss=await sample('miss')
  assert.equal(miss.hint,'Dash only')
  assert.ok(miss.origin<43)
  await send('touchMove',south,aim)
  await page.waitForFunction(()=>game.input.move.y>.9)
  const vault=await sample('hit')
  assert.match(vault.hint,/^Vault in /)
  assert.ok(vault.origin>45&&vault.end.x>miss.end.x+3)
  await send('touchEnd',aim)
  const queued=await sample('queued',6)
  assert.ok(queued.queued)
  // In portrait the target stands inside Cancel. Its label must leave
  // the middle open while the entire circle still accepts a tap.
  if(width===320)assert.ok(await page.evaluate(()=>{
    const button=document.querySelector('#cancelQueued')
    const r=button.getBoundingClientRect()
    const range=document.createRange()
    range.selectNodeContents(button)
    const label=range.getBoundingClientRect()
    return button.parentElement.classList.contains('overEnemy')&&r.width>=44&&r.height>=44&&
      label.top>r.y+.6*r.height&&label.bottom<=r.bottom&&
      document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===button
  }))
  assert.deepEqual(queued.end,vault.end)
  assert.equal(queued.label,vault.label)
  await page.evaluate(()=>step(6))
  await send('touchEnd')
  const landed=await page.evaluate(()=>{
    for(let i=0;i<6;i++)step(6)
    return {x:game.player.x,y:game.player.y,loss:Math.round(foe.max-foe.hp)}
  })
  assert.ok(Math.hypot(landed.x-vault.end.x,landed.y-vault.end.y)<1e-6,JSON.stringify({landed,vault}))
  assert.equal(vault.label,'−'+landed.loss+' HP')
  assert.deepEqual(errors,[])
  console.log(width,height,miss.hint,vault.hint,queued.hint,vault.label,landed.x,landed.y)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
