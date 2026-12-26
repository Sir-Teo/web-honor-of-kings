const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const {observeBars}=require('./bar-anchors.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.setDefaultTimeout(18000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await observeBars(page)
    await page.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          window.game=g
          g.wave=Infinity
          g.bot=g.defend=()=>{}
          g.settings.autoAttack=false
          window.enemy=g.heroes[5]
          window.advance=n=>frame(last+n*1000/tickRate)
          window.reset=()=>{
            g.stopAttacks()
            Object.assign(p,{x:50,y:50,attackAt:null,busy:0,next:0,swingMotion:null})
            Object.assign(enemy,{x:56,y:50,revealed:100,hp:enemy.max})
            g.shots.length=0
            window.at=0
            advance(2)
          }
        }`)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.click('#play')
    await page.click('.roster button:has-text("Hou Yi")')
    await page.click('.confirm button')
    await page.waitForFunction(()=>!!window.reset)
    const state=()=>page.evaluate(()=>{
      advance(2)
      const {order}=game.input
      return [!!order?.goal,order?.target===enemy,game.player.attackAt!=null]
    })
    const field=()=>page.mouse.click(408,359,{button:'right'})
    const mini=async()=>{
      const b=await page.locator('#mini').boundingBox()
      await page.mouse.click(b.x+b.width*.3,b.y+b.height*.5,{button:'right'})
    }
    // A tap and the next destination arrive before a single simulation
    // tick. Only the latest order should win. Already fired attacks stand.
    for(const mode of ['space','mouse','map','pursue','newer','resolved','held']){
      await page.evaluate(()=>reset())
      if(mode==='newer')await field()
      if(mode==='mouse')await page.mouse.click(640,360)
      else if(mode==='held')await page.keyboard.down('Space')
      else await page.keyboard.press('Space')
      if(mode==='resolved')await page.evaluate(()=>window.at=1.2)
      if(mode==='map')await mini()
      else if(mode==='pursue'){
        const b=await page.evaluate(()=>bars.get(enemy))
        await page.mouse.click(b.x,b.y,{button:'right'})
      }else if(mode!=='newer')await field()
      const actual=await state()
      if(mode==='held')await page.keyboard.up('Space')
      assert.deepEqual(actual,mode==='newer'||mode==='held'?[false,false,true]:
        mode==='pursue'?[false,true,true]:[true,false,mode==='resolved'],mode)
    }
    assert.deepEqual(errors,[])
    console.log('Attack taps, physical holds, walk, minimap, pursuit and due steps passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
