// Cooldown expiry and mana recovery can happen on different frames.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  const errors=[]
  page.setDefaultTimeout(webgl?45000:20000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.time=60
        g.until=0
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(settings,{autoAttack:false,skillDecimals:true,quality:'high',holdSkillInfo:false})
        Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4,cd:[60.4,0,0],cdDuration:[5,0,0],mana:29.5})
        window.draw=(t=g.time,mana=p.mana)=>{g.time=t;p.mana=mana;frame(last)}
      }`)
    await route.fulfill({response,body})
  })
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const tap=s=>touch?page.tap(s):page.click(s)
    await tap('#play')
    await tap('.roster button:has-text("Angela")')
    await tap('.confirm button')
    await page.waitForFunction(()=>!!window.draw)
    const paint=(t,mana)=>page.evaluate(([t,mana])=>draw(t??undefined,mana??undefined),[t,mana])
    await paint()
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    const send=touch&&await sendTouch(page)
    const down=async(key='q')=>{
      if(!touch)return page.keyboard.down(key)
      const b=await page.locator(key==='q'?'.spell.s0':key==='e'?'.spell.s1':'#common').boundingBox()
      await send('touchStart',{id:1,x:b.x+b.width/2,y:b.y+b.height/2})
    }
    const up=(key='q')=>touch?send('touchEnd'):page.keyboard.up(key)
    const button=page.locator('.spell.s0'),burst=button.locator('.skillReady')
    const caption=page.locator('#status span')
    const hint=async()=>{
      if(!touch)return page.locator('#castHint').textContent()
      const strip=page.locator('#buffs [data-effect="castLock"].caption')
      const el=await strip.count()?strip:caption
      const box=await el.boundingBox()
      if(box)assert.ok(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=height)
      return el.textContent()
    }
    const capture=async name=>{
      if(process.env.CAPTURE)await page.screenshot({path:'.work/skill-mana-'+name+'-'+width+'.png'})
    }
    const noCast=async()=>assert.ok(await page.evaluate(()=>game.player.cd[0]===60.4&&!game.input.bufferedSkill))
    await down()
    await paint()
    assert.match(await hint(),/Cooling down · 0.4s/)
    await page.evaluate(()=>{game.settings.skillDecimals=false;draw()})
    assert.match(await hint(),/Cooling down · 1s/)
    await page.evaluate(()=>{game.settings.skillDecimals=true;draw(60.4)})
    assert.match(await hint(),/Need 11 more MP/)
    assert.match(await button.getAttribute('aria-description'),/Need 11 more MP/)
    assert.equal(await burst.count(),0)
    assert.equal(await button.evaluate(b=>b.firstChild.textContent),'MP')
    await capture('held')
    await page.evaluate(()=>{game.player.azure=68;draw(60.5,39.75)})
    assert.match(await hint(),/Need 1 more MP/)
    await up()
    await paint()
    await noCast()
    assert.match(await caption.textContent(),/Cast blocked · Need 1 more MP/)
    await capture('blocked')
    await paint(60.6,40)
    await page.waitForFunction(()=>{draw();return !!document.querySelector('.spell.s0 .skillReady')})
    await noCast()
    assert.doesNotMatch(await caption.textContent(),/blocked|mana|more MP/i)
    assert.doesNotMatch(await button.getAttribute('aria-description'),/more MP/)
    await paint(60.7,39)
    assert.equal(await burst.count(),0)
    await paint(60.8,40)
    assert.equal(await burst.count(),0,'no second burst for the same cooldown')
    await paint(60.9,39)
    await down()
    await paint()
    assert.match(await hint(),/Need 1 more MP/)
    await paint(61,40)
    assert.doesNotMatch(await hint(),/more MP/)
    await up()
    await paint()
    assert.ok(await page.evaluate(()=>game.player.mana===0&&game.player.cd[0]>game.time))
    await down()
    await up()
    await paint()
    assert.match(await caption.textContent(),/Cast blocked · Cooling down/)
    await page.evaluate(()=>{game.player.azure=0;game.player.commonReady=61.2;draw()})
    await down('g')
    await paint()
    assert.match(await hint(),/Cooling down · 0.2s/)
    await up('g')
    await paint()
    assert.match(await caption.textContent(),/Cast blocked · Cooling down · 0.2s/)
    await paint(61.2)
    assert.doesNotMatch(await caption.textContent(),/Cast blocked/)
    assert.equal(await page.evaluate(()=>game.player.commonReady),61.2)
    // Inspect a skill while it regains mana. No combat step is
    // needed to repaint the summary or the accessible description.
    await page.evaluate(()=>{
      game.player.cd[0]=0
      game.settings.holdSkillInfo=true
      draw(62,38.75)
    })
    if(touch){
      await page.evaluate(()=>{window.at=-31})
      await down()
      await page.evaluate(()=>{window.at=0})
    }else{
      await page.keyboard.press('F4')
      await page.keyboard.press('ArrowRight')
    }
    await paint()
    const tip=page.locator('#skillTip small')
    assert.match(await tip.textContent(),/40 MP · Need 2 more MP$/)
    await paint(62,40)
    assert.match(await tip.textContent(),/40 MP · Ready$/)
    if(touch)await up()
    else await page.keyboard.press('Escape')
    await paint()
    assert.ok(await page.locator('#skillTip').isHidden())
    assert.equal(await page.evaluate(()=>game.player.cd[0]),0)
    // A higher skill rank can make a previously affordable cast fail.
    await page.evaluate(()=>{
      game.settings.holdSkillInfo=false
      Object.assign(game.player,{level:15,ranks:[6,6,3]})
      draw(63,109.75)
    })
    await down('e')
    await paint()
    assert.match(await hint(),/Need 1 more MP/)
    await up('e')
    await paint()
    assert.ok(await page.evaluate(()=>game.player.cd[1]===0&&game.player.mana===109.75))
    await paint(63.1,110)
    await down('e')
    await paint()
    await up('e')
    await paint()
    assert.ok(await page.evaluate(()=>game.player.cd[1]>game.time&&game.player.mana===0))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','cooldown, MP deficit, delayed burst, release, retry and common spell passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
