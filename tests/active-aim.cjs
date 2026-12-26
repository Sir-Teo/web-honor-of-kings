// Steer and hold a skill while a third contact uses an equipment skill.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(20000)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.u=p
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        g.settings.autoBuy=g.settings.autoAttack=g.settings.holdSkillInfo=false
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const center=async(s,id)=>{
    const {x,y,width,height}=await p.locator(s).boundingBox()
    return {id,x:x+width/2,y:y+height/2}
  }
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Arthur")')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.draw)
    await p.evaluate(async()=>{
      const {purchase,indexOf}=await import('./equipment.js')
      const {selectActive}=await import('./item-skills.js')
      Object.assign(u,{x:50,y:50,gold:20000,level:3,ranks:[1,1,0],points:0})
      for(const id of [11311,1141,1239,1724]){
        if(!purchase(u,indexOf(id)))throw Error('Failed to buy '+id)
      }
      window.prepare=id=>{
        if(!selectActive(u,id))throw Error('Failed to select '+id)
        u.cd[1]=u.whirlUntil=u.busy=0
        draw(5)
      }
      draw(5)
    })
    const send=touch&&await sendTouch(p)
    let right,skill,aim
    if(touch){
      const stick=await center('#stick',1)
      right={...stick,x:stick.x+32}
      skill=await center('.spell.s1',2)
      aim={...skill,x:skill.x-26}
      await send('touchStart',stick)
      await send('touchMove',right)
    }else await p.keyboard.down('d')
    const start=async id=>{
      await p.evaluate(id=>prepare(id),id)
      if(touch){
        await send('touchStart',right,skill)
        await send('touchMove',right,aim)
      }else await p.keyboard.down('e')
      await p.evaluate(()=>draw(1))
      assert.ok(await p.evaluate(()=>game.input.aiming&&game.input.move.x>.9))
      if(touch)assert.ok(await p.isVisible('#skillWheel'))
    }
    const release=()=>touch?send('touchEnd',aim):p.keyboard.up('e')
    for(const [id,effect] of [[11311,'skyUntil'],[1141,'daybreakUntil'],[1141,'rescueUntil'],[1239,'moonUntil']]){
      await start(id)
      const roam=effect==='rescueUntil',locked=effect==='moonUntil'
      if(touch){
        const item=await center(roam?'#roam':'#moon',3)
        await send('touchStart',right,aim,item)
        await send('touchEnd',item)
      }else await p.keyboard.press(roam?'y':'n')
      assert.ok(await p.evaluate(key=>u[key]>game.time,effect),effect)
      assert.equal(await p.evaluate(()=>game.input.aiming),!locked,effect)
      if(touch)assert.equal(await p.isVisible('#skillWheel'),!locked,effect)
      assert.ok(await p.evaluate(()=>!(u.whirlUntil>game.time)&&game.input.move.x>.9))
      await release()
      assert.equal(await p.evaluate(()=>u.whirlUntil>game.time),!locked,effect)
      assert.ok(await p.evaluate(()=>!game.input.aiming))
    }
    if(touch){
      // Defeat between contact and lift cancels both pending actions.
      await p.evaluate(()=>{u.invulnerable=u.moonUntil=u.skyReady=0})
      await start(11311)
      const item=await center('#moon',3)
      await send('touchStart',right,aim,item)
      await p.evaluate(()=>{game.hurt(game.heroes[5],u,1e6,false,true);draw(1)})
      assert.ok(await p.evaluate(()=>!u.hp&&!game.input.aiming))
      await send('touchEnd',item)
      await release()
      await send('touchEnd')
      assert.ok(await p.evaluate(()=>!(u.skyReady>game.time)&&!(u.whirlUntil>game.time)))
    }else await p.keyboard.up('d')
    assert.deepEqual(errors,[])
    console.log(width,height,'steering, item use during aim and Moonguard cancellation passed')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
