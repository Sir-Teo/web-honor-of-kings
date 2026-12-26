// A concealed target can reappear between two paints, or while a lift
// catches up on pending simulation steps. Keep that loss until fresh aim.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        Object.assign(g.settings,{autoAttack:false,quickCast:false,clickCast:false,skillIndicator:'precise'})
        Object.assign(p,{x:50,y:50,level:4,ranks:[1,1,1]})
        window.marked=Object.assign(g.heroes[5],{x:44,y:50})
        window.other=Object.assign(g.heroes[6],{x:55,y:50})
        window.advance=n=>{frame(last+n*1000/tickRate);window.at=0}
        window.point=x=>{
          const c=view.cameraCenter()
          return view.cameraSpan.project(x-c.x,50-c.y,0)
        }
        window.hideOnce=()=>{
          const t=g.time
          window.seen=[]
          g.bot=u=>{
            if(u!==marked)return
            if(!seen.length){
              marked.hiddenUntil=t+1.5/tickRate
              other.x=42.25
            }
            seen.push(g.canFocus(marked))
          }
        }
      }`)
    await route.fulfill({response,body})
  })
  try{
    const press=s=>touch?page.tap(s):page.click(s)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Daji")')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    const step=n=>page.evaluate(n=>advance(n),n)
    await step(2)
    const send=touch&&await sendTouch(page)
    const box=await page.locator('.spell.s1').boundingBox()
    const start={id:1,x:box.x+box.width/2,y:box.y+box.height/2}
    const aim=async direction=>{
      if(touch){
        await send('touchMove',{...start,x:start.x+direction*28})
        await page.waitForSelector('#skillWheel')
      }else await page.mouse.move(...await page.evaluate(d=>point(50+6*d),direction))
    }
    for(const exit of ['paint','lift','re-aim']){
      await page.evaluate(()=>{game.bot=()=>{};other.x=55;advance(1)})
      if(touch)await send('touchStart',start)
      await aim(-1)
      if(!touch)await page.keyboard.down('e')
      await step(1)
      assert.ok(await page.evaluate(()=>game.input.castTarget===marked))
      await page.evaluate(()=>hideOnce())
      if(exit==='lift')await page.evaluate(()=>window.at=2)
      else{
        await step(2)
        assert.equal(await page.evaluate(()=>game.input.castError),'Target lost · Aim again')
        assert.ok(await page.evaluate(()=>!game.input.castTarget))
      }
      if(exit==='re-aim'){
        await page.evaluate(()=>{game.bot=()=>{};other.x=55})
        await aim(1)
      }
      if(touch)await send('touchEnd')
      else await page.keyboard.up('e')
      assert.deepEqual(await page.evaluate(()=>seen),[false,true])
      if(exit==='re-aim')assert.ok(await page.evaluate(()=>game.dajiShots[0]?.target===other))
      else assert.ok(await page.evaluate(()=>!game.player.cd[1]&&!game.dajiShots.length&&
        !game.input.order&&!game.input.bufferedSkill),exit)
    }
    assert.deepEqual(errors,[])
    console.log(width,height,'held skill loss, release catch-up and fresh aim passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,740,320)
    await check(browser,1280,720)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
