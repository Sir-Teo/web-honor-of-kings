// A concealed target can reappear between two paints, or while a lift
// catches up on pending simulation steps. Keep that loss until fresh aim.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(webgl?95000:20000)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        Object.assign(g.settings,{holdSkillInfo:false,autoAttack:false,quickCast:false,clickCast:false,skillIndicator:'precise'})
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
    await page.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({targetInfo:true})))
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Daji")')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    const step=n=>page.evaluate(n=>advance(n),n)
    await step(2)
    const send=touch&&await sendTouch(page)
    const button=page.locator('.spell.s1')
    const box=await button.boundingBox()
    const start={id:1,x:box.x+box.width/2,y:box.y+box.height/2}
    const aim=async direction=>{
      if(touch){
        await send('touchMove',{...start,x:start.x+direction*28})
        await page.waitForSelector('#skillWheel')
      }else await page.mouse.move(...await page.evaluate(d=>point(50+6*d),direction))
    }
    // A visible lock can come back into reach without a new press.
    await page.evaluate(()=>{game.lockTarget(marked);marked.x=40})
    if(touch)await send('touchStart',start)
    else{await page.mouse.move(start.x,start.y);await page.mouse.down()}
    await step(1)
    assert.equal(await button.getAttribute('data-target-hint'),'Out of range')
    await page.evaluate(()=>{marked.x=44;marked.invulnerable=game.time+1;advance(1)})
    assert.equal(await button.getAttribute('data-target-hint'),'Target immune')
    await page.evaluate(()=>{marked.invulnerable=0;advance(1)})
    assert.equal(await button.getAttribute('data-target-hint'),null)
    assert.ok(await page.evaluate(()=>game.input.castTarget===marked))
    if(touch)await send('touchCancel')
    else{await page.keyboard.press('Escape');await page.mouse.up()}
    for(const exit of ['hidden','brush','press','lift','queued','life','drag','redirect']){
      const drag=exit==='drag'||exit==='redirect'
      if(!touch){
        if(drag)await aim(1)
        else await page.mouse.move(start.x,start.y)
      }
      const mana=await page.evaluate(exit=>{
        game.until=0
        game.bot=()=>{}
        game.settings.skillIndicator=exit==='drag'?'fan':'precise'
        // Move across the edge of terrain patch 226 while still
        // inside Charm's eight-unit reach and next to another hero.
        const origin=exit==='brush'?48.5:50
        Object.assign(game.player,{x:origin,y:origin})
        Object.assign(marked,{x:44,y:exit==='brush'?44:50,hiddenUntil:0})
        other.x=55
        game.player.stun=exit==='queued'?game.time+.4:0
        advance(1)
        if(!game.lockTarget(marked))throw Error('Lock failed')
        if(exit==='press'){hideOnce();window.at=2}
        return game.player.mana
      },exit)
      if(touch){
        await send('touchStart',start)
        if(drag)await aim(1)
      }else if(drag)await page.keyboard.down('e')
      else await page.mouse.down()
      if(exit!=='press'){
        await step(1)
        assert.ok(await page.evaluate(()=>game.input.castTarget===marked),exit)
        await page.evaluate(exit=>{
          if(exit==='brush')Object.assign(marked,{x:43,y:43})
          else if(exit==='life')marked.life++
          else if(exit==='lift'){hideOnce();window.at=2}
          else marked.hiddenUntil=game.time+1
        },exit)
        if(exit!=='lift'){
          await step(1)
          assert.ok(await page.evaluate(()=>!game.input.castTarget&&!game.input.skillIndicator&&
            game.input.castError==='Target lost · Aim again'),exit)
          if(exit==='brush')assert.ok(await page.evaluate(()=>!game.canFocus(marked)&&game.canFocus(other)&&
            Math.hypot(marked.x-game.player.x,marked.y-game.player.y)<8))
          assert.match(await button.getAttribute('aria-description'),/Target lost · Aim again/)
          assert.ok(await page.isHidden('#targetInfo'))
          if(!touch&&drag)assert.match(await page.innerText('#castHint'),/Target lost · Aim again/)
          if(process.env.CAPTURE&&exit==='drag')await page.screenshot({path:'.work/lock-loss-'+width+'.png'})
        }
      }
      if(exit==='redirect'){
        if(touch){
          await page.evaluate(()=>{
            window.moved=false
            addEventListener('pointermove',()=>window.moved=true,{once:true,capture:true})
          })
          await send('touchMove',{...start,x:start.x+40})
          await page.waitForFunction(()=>window.moved)
        }else await page.mouse.move(...await page.evaluate(()=>point(55)))
        await step(1)
        assert.ok(await page.evaluate(()=>game.input.castTarget===other&&!game.input.castError))
        assert.equal(await button.getAttribute('data-target-hint'),null)
      }
      if(touch)await send('touchEnd')
      else if(drag)await page.keyboard.up('e')
      else await page.mouse.up()
      assert.equal(await button.getAttribute('data-target-hint'),null)
      if(exit==='redirect'){
        assert.ok(await page.evaluate(()=>game.dajiShots[0]?.target===other))
        await page.evaluate(()=>{game.dajiShots.length=0;game.player.cd[1]=0;marked.hiddenUntil=0})
      }else{
        assert.ok(await page.evaluate(mana=>!game.player.cd[1]&&!game.dajiShots.length&&
          !game.input.order&&!game.input.bufferedSkill&&game.player.mana===mana&&
          game.message==='Target unavailable',mana),exit)
      }
      if(exit==='press'||exit==='lift')assert.deepEqual(await page.evaluate(()=>seen),[false,true])
      await page.evaluate(()=>{window.at=0;game.lockTarget(null)})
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
    console.log(width,height,webgl?'WebGL':'Canvas','held skill loss, release catch-up and fresh aim passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    await check(browser,740,320)
    if(!webgl)await check(browser,1280,720)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
