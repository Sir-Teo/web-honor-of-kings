const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const {observeBars}=require('./bar-anchors.cjs')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const capture=async state=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/objective-bars-'+state+'-'+width+'.png'})
  }
  try{
    await observeBars(page)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#settings')
    await page.tap('[aria-controls=optionsAttack]')
    assert.equal(await page.isChecked('[name=tapHealthBars]'),false)
    await page.tap('[name=tapHealthBars]')
    await page.tap('.settings .gold')
    await page.tap('#play')
    await page.tap('.roster button:has-text("Hou Yi")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.settings,{autoAttack:false,portraits:false,stickMode:'fixed',battleGuide:false})
        window.advance=(n=1)=>{while(n-->0)tick.call(g,1/30)}
        g.time=245
        advance()
        g.until=0
        const b=window.boss=g.bosses[0]
        window.foe=g.heroes[5]
        Object.assign(g.player,{x:b.x-3,y:b.y-1})
        Object.assign(foe,{x:b.x-5,y:b.y-1,revealed:360,hp:240})
      }
    })
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.g&&window.bars&&bars.has(boss)&&bars.has(foe))
    assert.ok(await page.evaluate(()=>g.settings.tapHealthBars&&g.attackTarget()===foe))
    const point=()=>page.evaluate(()=>{
      const {x,y}=bars.get(boss)
      return {x,y,id:1}
    })
    const tap=async()=>{
      const {x,y}=await point()
      await page.touchscreen.tap(x,y)
    }
    const state=()=>page.evaluate(()=>{
      const name=u=>!u?null:u===boss?'boss':u===foe?'hero':'other'
      return [name(g.lockedTarget()),name(g.input.bufferedAttack?.target)]
    })
    await tap()
    assert.deepEqual(await state(),['boss','boss'])
    await capture('locked')
    await tap()
    assert.deepEqual(await state(),[null,null])

    // Aim the hero's own painted bar over the higher monster bar. Read
    // draw coordinates independently of the game's contact rectangles.
    const name=await page.evaluate(async()=>{
      Object.assign(foe,{x:boss.x,y:boss.y-5.75})
      for(let i=0;i<5;i++){
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const a=bars.get(boss),b=bars.get(foe)
        if(Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<4)return foe.hero.name
        // Perspective also shifts the shorter hero's horizontal anchor.
        foe.x+=(a.x-b.x)/16
        foe.y+=(a.y-b.y)/10
      }
      throw Error('Unable to align the two health bars')
    })
    assert.ok(await page.evaluate(()=>g.attackTarget()===foe))
    await tap()
    assert.deepEqual(await state(),['hero','hero'],'quick tap keeps the front hero')
    await tap()
    assert.deepEqual(await state(),[null,null])

    const session=await page.context().newCDPSession(page)
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const picker=page.locator('#barPicker'),slots=picker.locator('span')
    const select=async action=>{
      await send('touchStart',await point())
      await picker.waitFor()
      assert.deepEqual(await slots.locator('img').evaluateAll(all=>all.map(el=>el.alt)),[name,'Overlord'])
      const rect=await picker.boundingBox()
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height)
      const b=await slots.nth(1).boundingBox()
      await send('touchMove',{id:1,x:b.x+b.width/2,y:b.y+b.height/2})
      await picker.locator('span.chosen').waitFor()
      assert.ok((await picker.innerText()).includes(action+' Overlord'))
    }
    const release=async()=>{
      await send('touchEnd')
      await picker.waitFor({state:'hidden'})
      assert.ok(await page.evaluate(()=>!g.input.camera&&!g.input.move.x&&!g.input.move.y))
    }
    await select('Lock')
    assert.match(await picker.locator('b').innerText(),/Overlord · [0-9]+%$/)
    await capture('picker')
    await page.evaluate(()=>g.settings.monsterHealth='hide')
    await picker.getByText('Lock Overlord',{exact:true}).waitFor()
    assert.equal(await picker.locator('em').innerText(),'Attack on release')
    await release()
    assert.deepEqual(await state(),['boss','boss'])
    assert.deepEqual(await page.evaluate(()=>{
      const hp=boss.hp,taken=foe.taken
      advance()
      const exact=g.player.lastStrike?.target===boss
      advance(18)
      return [exact,boss.hp<hp,foe.taken===taken]
    }),[true,true,true])
    await select('Unlock')
    assert.equal(await picker.locator('b').innerText(),'Unlock Overlord')
    assert.equal(await picker.locator('em').innerText(),'Release to unlock')
    await release()
    assert.deepEqual(await state(),[null,null])

    // A defeat during the drag leaves an empty slot. Lifting there
    // must never send the attack to the surviving low-health hero.
    await select('Lock')
    const heroBox=await slots.first().boundingBox()
    await page.evaluate(()=>{g.hurt(foe,boss,1e6,false,true)})
    await picker.locator('span.lost').waitFor()
    await capture('lost')
    assert.deepEqual(await slots.first().boundingBox(),heroBox)
    await release()
    assert.deepEqual(await state(),[null,null])
    assert.deepEqual(errors,[])
    console.log(width,height,'objective tap, mixed picker, exact hit, unlock and lost selection passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[320,568],[740,320]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
