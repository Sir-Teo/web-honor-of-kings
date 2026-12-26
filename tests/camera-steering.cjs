const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          g.wave=Infinity
          g.bot=g.defend=()=>{}
          g.settings.autoBuy=g.settings.autoAttack=false
          Object.assign(p,{x:50,y:50,level:4,ranks:[2,1,1],points:0})
          Object.assign(g.heroes[1],{x:16,y:82})
          Object.assign(g.heroes[2],{x:85,y:14})
          window.game=g
          window.advance=()=>frame(last+100)
        }`)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.click('#play')
    await page.click('.roster button:has-text("Angela")')
    await page.click('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    const {mouse,keyboard:key}=page,right={button:'right'}
    const step=(count=1)=>page.evaluate(count=>{
      while(count--)advance()
      const {input,player,audioView}=game
      return {x:player.x,y:player.y,view:audioView.x,move:input.move,beam:player.beam>game.time&&player.face}
    },count)
    await step(3)
    await mouse.move(770,360)
    await mouse.down(right)
    await mouse.move(820,360)
    const start=await step()
    await key.down('7')
    const peek=await step(3)
    assert.ok(peek.view<30&&peek.move.x>.99&&peek.x>start.x&&peek.y===start.y)
    // Keep steering through a second peek and the first frame back.
    await mouse.move(640,510)
    assert.ok((await step()).move.y>.99)
    await key.down('8')
    await key.up('7')
    const second=await step(2)
    assert.ok(second.view>70&&second.move.y>.99)
    await key.up('8')
    assert.ok((await step()).move.y>.99)
    await mouse.up(right)
    assert.deepEqual((await step()).move,{x:0,y:0})

    // In Free, stop at the original ground point even while looking away.
    await key.press('Backquote')
    await mouse.move(700,360)
    await mouse.down(right)
    await mouse.move(680,360)
    await key.down('7')
    const stopped=await step(7)
    assert.ok(stopped.view<30&&stopped.x>second.x)
    assert.deepEqual(stopped.move,{x:0,y:0})
    await key.press('x')
    await mouse.move(830,360)
    await mouse.up(right)
    assert.deepEqual((await step()).move,{x:0,y:0})
    // A fresh command targets the displayed ground beside the teammate.
    // WASD can still take over that drag before the button is released.
    await mouse.move(640,360)
    await mouse.down(right)
    assert.ok(await page.evaluate(()=>game.input.order?.goal.x<30))
    await mouse.move(680,360)
    assert.ok((await step()).move.x<-.5)
    await key.down('d')
    assert.equal((await step()).move.x,1)
    await key.up('d')
    await mouse.up(right)
    await key.up('7')
    await key.press('Home')
    assert.deepEqual((await step(2)).move,{x:0,y:0})

    await mouse.move(820,360)
    await key.press('r')
    assert.ok((await step()).beam.x>.99)
    await key.down('7')
    assert.ok((await step(4)).beam.x>.99)
    await key.up('7')
    assert.ok((await step()).beam.x>.99)
    assert.deepEqual(errors,[])
    console.log('Teammate peeks preserve steering, Free camera destinations and beam aim')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
