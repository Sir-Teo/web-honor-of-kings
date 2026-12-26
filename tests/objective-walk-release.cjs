const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.settings.autoBuy=false
        g.wave=Infinity
        g.time=239.7
        window.advance=()=>{window.at=0;frame(last+200)}
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const tap=selector=>touch?page.tap(selector):page.click(selector)
  await tap('#play')
  await tap('.confirm button')
  await page.waitForFunction(()=>!!window.advance)
  await page.evaluate(()=>advance())
  await tap('#score')
  await tap('[data-panel="2"]')
  const walk=page.locator('[data-pit="0"] [data-walk="0"]')
  const unchanged=()=>page.evaluate(()=>!!document.querySelector('dialog[open]')&&
    !game.input.order&&!game.input.respawnRoute&&!game.call)
  const hold=async(keyboard=false)=>{
    await walk.scrollIntoViewIfNeeded()
    if(keyboard){
      await walk.focus()
      await page.keyboard.down('Space')
      return ()=>page.keyboard.up('Space')
    }
    const press=await gesture(page,walk,touch)
    await press.down()
    return press.up
  }
  // The boss appears between press and lift, before the next paint.
  let release=await hold()
  await page.evaluate(()=>window.at=4.5)
  await release()
  assert.ok(await unchanged(),'a scheduled spawn became a live target under a press')
  assert.ok(await page.evaluate(()=>game.bosses[0].hp>0))
  await page.evaluate(()=>advance())

  // The retained button switches to Route after defeat. A held Space
  // must not plan the next life, even when the button still has focus.
  release=await hold(!touch)
  await page.evaluate(()=>{
    game.hurt(game.heroes[5],game.player,1e6,false,true)
    game.player.deadUntil=game.time+.3
    advance()
  })
  assert.match(await walk.innerText(),/^Route/)
  if(!touch)assert.ok(await walk.evaluate(b=>document.activeElement===b))
  await release()
  assert.ok(await unchanged(),'a held Walk turned into a respawn plan')

  // The reverse transition can also occur on the final release tick.
  release=await hold()
  await page.evaluate(()=>window.at=4.5)
  await release()
  assert.ok(await unchanged(),'a held Route survived respawn')
  assert.ok(await page.evaluate(()=>game.player.hp>0))
  await page.evaluate(()=>advance())

  // A changing travel estimate alone preserves the original offer.
  assert.match(await walk.innerText(),/^Walk/)
  if(touch){
    await walk.scrollIntoViewIfNeeded()
    const send=await sendTouch(page)
    const box=await walk.boundingBox()
    const second={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
    const header=await page.locator('.results header').first().boundingBox()
    const first={id:1,x:header.x+header.width/2,y:header.y+header.height/2}
    await send('touchStart',first)
    await send('touchStart',first,second)
    release=async()=>{await send('touchEnd',second);await send('touchEnd')}
  }else release=await hold(true)
  await page.evaluate(async()=>{
    const {purchase,indexOf}=await import('./equipment.js')
    game.player.gold=3000
    purchase(game.player,indexOf(1421))
    advance()
  })
  assert.ok(await page.evaluate(()=>game.player.bag.length))
  await release()
  assert.ok(await page.evaluate(()=>!document.querySelector('dialog[open]')&&!game.call&&
    game.input.order?.objectiveWalk?.target===game.bosses[0]))

  // If the old target disappears, a click delivered to a surviving
  // button without its own press must not substitute a different pit.
  await tap('#score')
  await tap('[data-panel="2"]')
  release=await hold()
  await page.evaluate(()=>{
    game.hurt(game.heroes[5],game.bosses[0],1e6,false,true)
    advance()
  })
  assert.equal(await walk.count(),0)
  await release()
  const next=page.locator('[data-pit="1"] [data-walk="1"]')
  await next.evaluate(b=>b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})))
  assert.ok(await unchanged())
  if(!touch){
    await next.focus()
    await page.keyboard.press('Enter')
    assert.ok(await page.evaluate(()=>!document.querySelector('dialog[open]')&&
      game.input.order?.objectiveWalk?.target===game.bosses[1]))
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'objective spawn, Walk/Route transitions and fresh gear passed')
  await page.close()
}

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,1280,720,false)
    await check(browser,740,320,true)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
