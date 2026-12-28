const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=s=>touch?page.tap(s):page.click(s)
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await tap('#play')
  await tap('.roster button:has-text("Arthur")')
  await tap('#commonPick')
  await tap('[data-common=teleport]')
  // Keep both channels available and the tower list stable between contacts.
  await page.evaluate(async()=>{
    const {Match}=await import('./game.js')
    Match.prototype.tick=function(){
      if(window.game)return
      const g=window.game=this
      g.time=90
      Object.assign(g.player,g.sprite.spawn)
      Object.assign(g.portal,{open:true,owner:g.player})
    }
  })
  await tap('.confirm button')
  await page.waitForSelector('#portal')
  const send=touch&&await sendTouch(page)
  const center=async(s,id)=>{
    const r=await page.locator(s).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id}
  }
  const target=title=>page.waitForFunction(title=>
    document.querySelector('.travelTarget strong').textContent===title,title)
  const stillChoosing=()=>page.evaluate(()=>!game.player.teleport&&!game.portal.channel&&
    !document.querySelector('#portalMap').hidden)
  for(const spell of [true,false]){
    await tap(spell?'#common':'#portal')
    await page.waitForSelector('.travelGo:enabled')
    await target('Outer tower')
    if(!touch){
      // An attack hold blocks both channels without clearing the target.
      await page.keyboard.down('Space')
      await page.waitForSelector('.travelGo:disabled')
      assert.match(await page.innerText('#portalMap b'),/Release Attack/)
      await page.keyboard.press('ArrowRight')
      await target('High ground tower')
      await page.keyboard.press('Enter')
      assert.ok(await stillChoosing())
      await page.keyboard.up('Space')
      await page.waitForSelector('.travelGo:enabled')
      await target('High ground tower')
      await page.keyboard.press('ArrowLeft')
      await target('Outer tower')
    }
    const go=await center('.travelGo',2)
    if(touch){
      // Keep both buttons on secondary fingers. Chromium can suppress
      // the primary finger's native click after another finger taps.
      const first=await center('.travelHead',1)
      const next=await center('.travelNav [data-dir="1"]',3)
      await send('touchStart',first)
      await send('touchStart',first,go)
      await send('touchStart',first,go,next)
      await send('touchEnd',next)
    }else{
      await page.mouse.move(go.x,go.y)
      await page.mouse.down()
      await page.keyboard.press('ArrowRight')
    }
    await target('High ground tower')
    if(touch){
      await send('touchEnd',go)
      await send('touchEnd')
    }else await page.mouse.up()
    const mode=spell?'Teleport':'Lane portal'
    assert.ok(await stillChoosing(),mode+' accepted a stale Go')
    const guide=page.locator(touch?'.travelTouch':'.travelKeys').filter({hasText:'Target changed'})
    await guide.waitFor({state:'visible'})
    assert.match(await guide.innerText(),/^Target changed .*Go/)
    if(spell&&process.env.CAPTURE)await page.screenshot({path:'.work/portal-retry-'+width+'.png'})
    if(!touch){
      await page.mouse.down()
      await page.keyboard.press('ArrowLeft')
      await target('Outer tower')
      await page.keyboard.press('ArrowRight')
      await target('High ground tower')
      await page.mouse.up()
      assert.ok(await stillChoosing(),mode+' accepted a stale Go after cycling back')
    }
    await tap('.travelGo')
    assert.ok(await page.evaluate(spell=>{
      const v=(spell?game.player.teleport:game.portal.channel)?.v
      return v?.kind==='tower'&&v.lane===1&&v.tier===1&&document.querySelector('#portalMap').hidden
    },spell),mode+' missed a fresh Go')
    await page.keyboard.press('Escape')
    console.log(width,height,mode,'held Go invalidated and fresh Go accepted')
  }
  assert.deepEqual(errors,[])
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,1280,720)
    await check(browser,740,320)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
