// Order the two physical releases between controlled draws. The movement
// thumb steers away from an enemy while the other thumb taps a skill.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({
    spells:{105:'flash'},dashAim:'move',flashAim:'move',holdSkillInfo:false
  })))
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>frame(last)
        window.reset=empty=>{
          Object.assign(p,{x:50,y:50,face:{x:1,y:0},ranks:[1,1,1],level:4,cd:[0,0,0],
            commonReady:0,sweepDash:null,tremor:null,busy:0,action:'Idle',mana:p.maxMana})
          Object.assign(g.heroes[5],{x:empty?85:54,y:50,revealed:100})
          g.time=10
          draw()
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Lian Po")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>window.draw)
  await page.evaluate(()=>reset(false))
  assert.equal(await page.evaluate(()=>game.player.common),'flash')
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await center('#stick',1),left={...stick,x:stick.x-32}
  const heading=key=>page.evaluate(key=>{
    if(game.input.move.x||game.input.move.y||game.input.preview)throw Error('Stuck controls')
    const p=game.player
    if(key==='g')return Math.sign(p.x-50)
    if(key==='r')return Math.sign(p.tremor?.goal.x-50)
    return Math.sign(p.sweepDash?.dir.x)
  },key)
  const cases={together:-1,quick:-1,'skill first':-1,wait:1,manual:1,turn:1,recenter:1,fresh:1}
  for(const [key,skill] of [['q','.spell.s0'],['g','#common'],['r','.spell.s2']]){
    const button=await center(skill,2)
    for(const [kind,expected] of Object.entries(cases)){
      await page.evaluate(empty=>reset(empty),key==='r')
      await send('touchStart',stick)
      await send('touchMove',left)
      if(kind==='fresh'){
        // A later tap in the same frame never owned the released stick.
        await send('touchEnd')
        await send('touchStart',button)
      }else await send('touchStart',left,button)
      if(kind!=='quick'&&kind!=='fresh'){
        const preview=await page.evaluate(()=>{draw();return game.input.preview})
        assert.ok(preview?.x<-.99,skill+' '+JSON.stringify(preview))
      }
      if(kind==='manual')await send('touchMove',left,{...button,x:button.x+25})
      if(kind==='turn')await send('touchMove',{...stick,x:stick.x+32},button)
      if(kind==='recenter')await send('touchMove',stick,button)
      if(kind==='skill first')await send('touchEnd',button)
      if(kind==='wait'){
        await send('touchEnd',left)
        const preview=await page.evaluate(()=>{draw();return game.input.preview})
        assert.ok(preview?.x>.99,skill+' neutral '+JSON.stringify(preview))
      }
      await send('touchEnd')
      assert.equal(await heading(key),expected,skill+' '+kind)
    }
  }
  // Keyboard releases use the same tap rules when the cursor is off the field.
  for(const key of ['q','g','r']){
    await page.evaluate(empty=>reset(empty),key==='r')
    await page.keyboard.down('a')
    await page.keyboard.down(key)
    const x=await page.evaluate(()=>{draw();return game.input.preview?.x})
    assert.ok(x<-.99,key+' preview '+x)
    await page.keyboard.up('a')
    await page.keyboard.up(key)
    assert.equal(await heading(key),-1,key+' simultaneous release')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'simultaneous lifts, quick taps, separate lifts and manual aim OK')
  await page.close()
}
async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const size of [[844,390],[390,844],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
