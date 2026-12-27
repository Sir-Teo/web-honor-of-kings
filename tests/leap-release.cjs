// Change the occupants of the landing circle after the last visible frame.
// The original finger stays down until the target change or the final flick.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,hero,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>frame(last)
        g.settings.holdSkillInfo=false
        g.settings.target='near'
        g.time=10
        window.reset=()=>{
          g.lockHero(null)
          Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4,cd:[0,0,0],busy:0,
            action:'Idle',mana:p.maxMana,excalibur:null,dianMotion:null})
          window.marked=Object.assign(g.heroes[5],{x:46,y:50,hp:3000,revealed:100})
          window.other=Object.assign(g.heroes[6],{x:53,y:50,revealed:100})
          draw()
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+hero+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>window.reset instanceof Function)
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  for(const change of ['locked','override','lost','life','range','empty','cross','refresh','turn','center','flick']){
    const mana=await page.evaluate(change=>{
      reset()
      if(change==='empty')marked.x=other.x=75
      if(change==='locked'&&!game.lockHero(marked))throw Error('Missing tap lock')
      if((change==='cross'||change==='override')&&!game.lockHero(other))throw Error('Missing portrait lock')
      return game.player.mana
    },change)
    const b=await page.locator('.spell.s2').boundingBox()
    const down={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
    const left={...down,x:down.x-42},right={...down,x:down.x+42}
    await send('touchStart',down)
    if(change!=='locked')await send('touchMove',left)
    if(change!=='flick'){
      assert.ok(await page.evaluate(change=>{
        draw()
        return change==='empty'?!!game.input.castError:game.input.castTarget===marked
      },change),hero+' '+change+' preview')
      await page.evaluate(change=>{
        if(change==='empty')other.x=46
        if(change==='lost'||change==='locked')marked.hp=0
        if(change==='override')other.x=75
        if(change==='life')marked.life++
        if(change==='range')marked.x=35
        if(change==='cross'||change==='refresh'){
          marked.x=54
          other.x=46
          if(change==='refresh')draw()
        }
      },change)
    }
    if(change==='turn'||change==='center')await send('touchMove',change==='turn'?right:down)
    await send('touchEnd')
    const actual=await page.evaluate(()=>{
      const p=game.player
      return {x:p.excalibur?.target.x??p.dianMotion?.end.x,mana:p.mana,cost:p.hero.cost[2],
        spent:p.cd[2]>game.time,aiming:game.input.aiming,preview:!!game.input.preview}
    })
    const label=hero+' '+change+' '+JSON.stringify(actual)
    assert.ok(!actual.aiming&&!actual.preview,label)
    const cancel=['locked','lost','life','range','empty'].includes(change)
    assert.equal(actual.spent,!cancel,label)
    assert.equal(actual.mana,mana-(cancel?0:actual.cost),label)
    if(cancel)assert.equal(actual.x,undefined,label)
    else assert.equal(Math.sign(actual.x-50),['override','refresh','flick'].includes(change)?-1:1,label)
  }
  assert.deepEqual(errors,[])
  console.log(hero,width,height,'target loss, new life, crossing, redraw, final flick and recenter passed')
  await page.close()
}

async function run(){
  for(const canvas of [false,true]){
    const browser=await launchChrome({canvas})
    try{
      for(const hero of ['Arthur','Dian Wei'])await check(browser,hero,...(canvas?[390,844]:[844,390]))
    }finally{await browser.close()}
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
