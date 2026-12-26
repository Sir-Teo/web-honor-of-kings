const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(20000)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        g.settings.autoAttack=g.settings.autoBuy=false
        g.bot=g.defend=()=>{};g.wave=Infinity
        window.g=g;window.field=view
        window.advance=()=>frame(last+200)
      }`)
    await route.fulfill({response,body})
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.advance)
    await p.evaluate(async()=>{
      const {rememberMessage}=await import('./team-messages.js')
      Object.assign(g.player,{x:46,y:50})
      window.addMessage=i=>rememberMessage(g,['Protect Mid Lane','Enemy missing!','On my way!','Defend the crystal!'][i%4],
        'assets/signal-'+['gather','missing','coming','attack'][i%4]+'.png',g.heroes[1+i%4])
      for(let i=0;i<60;i++){g.time=2*i;addMessage(i)}
      g.time=120
      advance()
    })
    const capture=name=>process.env.CAPTURE&&p.screenshot({path:'.work/team-chat-'+width+'-'+name+'.png'})
    const center=async(s,id=2,x=.5,y=.5)=>{
      const b=await p.locator(s).boundingBox()
      return {id,x:b.x+b.width*x,y:b.y+b.height*y}
    }
    const send=touch&&await sendTouch(p)
    let thumb
    const tap=async s=>{
      const target=await center(s)
      await send('touchStart',thumb,target)
      await send('touchEnd',target)
    }
    const key=k=>p.keyboard.press(k)
    if(touch){
      const stick=await center('#stick',1)
      thumb={...stick,x:stick.x+30}
      await send('touchStart',stick)
      await send('touchMove',thumb)
      await p.waitForFunction(()=>g.input.move.x>.9)
      await tap('#shareSkill')
      await tap('[data-radio-tab=history]')
    }else{
      await p.keyboard.down('d')
      await key('Enter')
      await key('ArrowRight')
    }
    const clock='[data-radio-tab=history]'
    await p.waitForSelector('.radioHistory')
    const history=p.locator('.radioHistory')
    // Keep the same row on screen while the oldest messages are trimmed.
    await key('PageUp')
    const reading=await history.evaluate(box=>{
      const y=box.getBoundingClientRect().top
      window.reading=[...box.children].find(el=>el.getBoundingClientRect().top>=y)
      return reading.getBoundingClientRect().top
    })
    await p.evaluate(()=>{addMessage(60);addMessage(61);advance()})
    assert.ok(Math.abs(await p.evaluate(()=>reading.getBoundingClientRect().top)-reading)<=1)
    assert.equal(await history.locator('div').count(),60)
    assert.equal(await p.getAttribute(clock,'data-new'),'2')
    await capture('history')
    if(touch)await tap(clock)
    else await key('End')
    assert.equal(await p.getAttribute(clock,'data-new'),null)
    await p.evaluate(()=>{addMessage(62);advance()})
    assert.ok(await history.evaluate(b=>b.scrollTop+b.clientHeight>=b.scrollHeight-1))
    assert.equal(await p.getAttribute(clock,'data-new'),null)
    await p.evaluate(()=>{
      window.tower=g.defenses.find(d=>d.team===0&&d.tier===3)
      tower.underAttackUntil=g.time+4
    })
    const orders=()=>touch?tap('[data-radio-tab=orders]'):key('ArrowLeft')
    if(touch){
      await tap('[data-radio-tab=objectives]')
      assert.ok(await p.isVisible('.radioObjectives'))
    }
    await orders()
    const defend=p.locator('.radioList [data-order=objective]').first()
    assert.ok(await defend.isEnabled())
    await p.evaluate(()=>{
      tower.underAttackUntil=g.time
      advance()
      tower.underAttackUntil=g.time+4
      advance()
    })
    assert.ok(await defend.isDisabled())
    await key('4')
    assert.ok(await p.isVisible('.radioList'))
    await orders()
    assert.ok(await defend.isEnabled())
    const before=await p.evaluate(()=>g.player.x)
    await p.evaluate(()=>window.at=6)
    if(touch)await tap('[data-order=protect]')
    else await key('1')
    assert.ok(await p.evaluate(x=>g.call?.heroTarget===g.player&&g.input.move.x>.9&&
      g.call.x===g.player.x&&g.call.x>x&&g.teamMessages.at(-1).text.startsWith('Protect '),before))
    assert.ok(await p.isHidden('#shareLayer'))
    if(touch)await send('touchEnd')
    else{
      // Both cooldowns just ended between renders. Opening chat and
      // placing a keyboard call here must behave like a physical tap.
      await p.evaluate(()=>{
        window.at=0
        advance()
        g.time=g.shareReady-2/30
        window.at=3.5
      })
      await key('Enter')
      assert.ok(await p.isVisible('.radioList'))
      await key('Escape')
      const chat=await center('#shareSkill')
      await p.mouse.move(chat.x,chat.y)
      const startX=await p.evaluate(()=>{window.at=6;return g.player.x})
      await key('i')
      assert.ok(await p.evaluate(x=>g.call.type==='gather'&&g.call.local&&g.call.x===g.player.x&&g.player.x>x,startX))
      await p.keyboard.up('d')
    }
    await p.evaluate(()=>{
      window.at=0
      g.time+=2
      window.prior=g.call
      window.message=g.teamMessages.at(-1)
      window.enemy=g.heroes[5]
      window.other=g.heroes[6]
      Object.assign(g.player,{x:46,y:50})
      Object.assign(enemy,{x:53,y:50,revealed:300})
      window.swap=()=>{
        Object.assign(other,{x:enemy.x,y:enemy.y,revealed:300})
        Object.assign(enemy,{x:74,y:27})
        advance()
      }
      advance()
    })
    const mini=await center('#mini',2,.53,.5)
    const move=point=>touch?send('touchMove',point):p.mouse.move(point.x,point.y)
    const start=async point=>{
      const from=await center('#shareSkill')
      if(touch)await send('touchStart',from)
      else{await p.mouse.move(from.x,from.y);await p.mouse.down()}
      await move(point)
      await p.waitForFunction(()=>document.querySelector('.shareHint').textContent==='Attack '+enemy.hero.name)
    }
    const release=()=>touch?send('touchEnd'):p.mouse.up()
    // A different visible enemy arriving on the same pixel cannot inherit
    // a held ping. No extra cooldown, chat entry or redirected order.
    await start(mini)
    await p.evaluate(()=>swap())
    assert.match(await p.textContent('.shareHint'),/Target changed/)
    await capture('changed')
    await release()
    assert.ok(await p.evaluate(()=>g.call===prior&&g.shareReady<g.time&&g.teamMessages.at(-1)===message))
    // Explicit movement after a change renews the choice.
    await p.evaluate(()=>{
      Object.assign(enemy,{x:53,y:50})
      Object.assign(other,{x:74,y:27})
      advance()
    })
    await start(mini)
    await p.evaluate(()=>swap())
    await move(await center('#mini',2,.6,.5))
    await move(mini)
    await p.waitForFunction(()=>document.querySelector('.shareHint').textContent==='Attack '+other.hero.name)
    await release()
    assert.ok(await p.evaluate(()=>g.call?.heroTarget===other))
    if(!touch){
      // On the field the projected point under a still cursor can change.
      const point={x:width*.6,y:height*.5}
      await p.evaluate(({x,y})=>{
        g.time+=2
        window.prior=g.call
        Object.assign(other,{x:74,y:27})
        Object.assign(enemy,field.groundPoint(x,y))
        advance()
      },point)
      await start(point)
      await p.evaluate(()=>swap())
      await release()
      assert.ok(await p.evaluate(()=>g.call===prior))
    }
    assert.deepEqual(errors,[])
    console.log(width,height,'team history, steering, backup at release, swapped targets and re-aim passed')
  }finally{await p.close()}
}
;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[740,320,true],[320,568,true],[1280,720,false]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
