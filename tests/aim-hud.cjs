// Hold Shark Cannon on a distant fifth opponent with four enemies nearby.
// Exercise the actual aim camera, touch wheel and painted HP targets.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function inspect(){
  const frame=()=>new Promise(requestAnimationFrame)
  await frame()
  await frame()
  const r=document.querySelector('#aimInset').getBoundingClientRect()
  const safe=document.querySelector('#battleControls').getBoundingClientRect()
  const issues=[]
  const covers=b=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&
    Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1
  if(r.width<59||r.left<safe.left||r.top<safe.top||r.right>safe.right||r.bottom>safe.bottom)
    issues.push('preview size or position')
  const controls='#mini,#expandMap,#allies button,#score,#pause,#buffs [data-effect],#shop,#quick,#quickAlt,'+
    '#stick,#portraits button,#cancelCast,#combat button,#directSignals button,#recall,#recovery,#common,'+
    '#status>span,#scoreMessage,#vote'
  for(const el of document.querySelectorAll(controls)){
    if(covers(el.getBoundingClientRect()))issues.push(el.id||el.dataset.effect||el.parentNode.id)
  }
  const heroes=bars.filter(b=>b.u.hero)
  if(heroes.length!==9)issues.push(heroes.length+' hero bars')
  for(const b of heroes)if(covers(b))issues.push(b.u.hero.name+' HP')
  const v=document.querySelector('#vote').getBoundingClientRect()
  const c=document.querySelector('#cancelCast').getBoundingClientRect()
  if(v.width){
    if(c.left<v.right&&c.right>v.left&&c.top<v.bottom&&c.bottom>v.top)issues.push('vote over Cancel')
    for(const el of document.querySelectorAll('#status>span,#scoreMessage')){
      const b=el.getBoundingClientRect()
      if(b.left<v.right&&b.right>v.left&&b.top<v.bottom&&b.bottom>v.top)issues.push('vote over message')
    }
    for(const name of ['yes','no']){
      const button=document.querySelector('[data-vote='+name+']')
      const b=button.getBoundingClientRect()
      if(b.width<31||b.height<32||document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)!==button)
        issues.push('unreachable '+name)
    }
  }
  return {issues,rect:[r.x,r.y,r.width,r.height],cancel:[c.x,c.y,c.width,c.height]}
}

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:740,height:320},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    p.setDefaultTimeout(6500)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      await route.fulfill({response,body:(await response.text()).replace('function clearBars(){','$& window.bars=targets')})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Luban No.7")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=425
        Object.assign(g.settings,{autoBuy:false,holdSkillInfo:false,edgeCancel:false,cancelDelay:0})
        Object.assign(g.player,{x:40,y:50,level:4,ranks:[1,1,1],gold:575,preorder:1124})
        g.heroes.forEach((u,i)=>{
          if(i)Object.assign(u,{x:i===5?76:40+(i%5-2)*1.7,y:i===5?50:i<5?46:54,revealed:450})
        })
        g.notice('Shadow Overlord and Dark Tyrant have arrived')
        g.scoreMessage={text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:450}
        window.effects=on=>{
          const end=on?450:0
          Object.assign(g.player,{azure:end,crimson:end,recoverUntil:end,dewUntil:end})
        }
        effects(true)
      }
    })
    await p.tap('.confirm button')
    await p.waitForSelector('#quickAlt')
    const cdp=browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
    async function send(type,point){
      if(cdp)return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[point]})
      // Playwright WebKit only exposes single taps. Dispatch the same
      // three pointer events directly on the captured skill button.
      await p.locator('.spell.s1').evaluate((el,[type,point])=>{
        const action={touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup'}[type]
        el.setPointerCapture=()=>{}
        try{
          el.dispatchEvent(new PointerEvent(action,{bubbles:true,pointerType:'touch',pointerId:42,isPrimary:true,
            clientX:point.x,clientY:point.y}))
        }finally{delete el.setPointerCapture}
      },[type,point])
    }
    for(const [width,height,inset=0,bottom=0] of [[740,320],[568,320],[568,260,32,21],[450,320],[320,260],[360,300],[390,320],
      [466,260],[480,260],[510,290],[580,260],[740,320,60,21],[844,390],[844,390,47,21],[320,568],[390,844],[640,740],[720,600],[832,560]]){
      const label=[width,height,inset,bottom].join(' ')
      await p.setViewportSize({width,height})
      await p.evaluate(([side,bottom])=>{
        const style=document.documentElement.style
        style.setProperty('--safe-insets','0 '+side+'px '+bottom+'px')
        style.setProperty('--safe-width','calc(100vw - '+2*side+'px)')
        style.setProperty('--safe-height','calc(100dvh - '+bottom+'px)')
        return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      },[inset,bottom])
      const b=await p.locator('.spell.s1').boundingBox()
      const point={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      await send('touchStart',point)
      await send('touchMove',{...point,x:point.x+35})
      await p.waitForSelector('#aimInset')
      const first=await p.evaluate(inspect)
      assert.deepEqual(first.issues,[],label)
      await p.evaluate(()=>effects(false))
      await p.waitForSelector('#buffs [data-effect=azure]',{state:'hidden'})
      assert.deepEqual(await p.evaluate(inspect),first,label+' effect expired')
      await p.evaluate(()=>{
        effects(true)
        game.vote={start:game.time,ballots:[true],initiator:'Arthur',bots:[],nextBot:0}
      })
      await p.waitForSelector('#vote.question')
      const during=await p.evaluate(inspect)
      assert.deepEqual(during.issues,[],label+' vote')
      assert.deepEqual(during.cancel,first.cancel,label+' Cancel moved')
      if(width>=390||height>width){
        await p.evaluate(()=>game.vote=null)
        await p.waitForSelector('#vote',{state:'hidden'})
        assert.deepEqual(await p.evaluate(inspect),first,label+' vote ended')
      }
      const [x,y,w,h]=first.cancel
      const cancel={...point,x:x+w/2,y:y+h/2}
      await send('touchMove',cancel)
      await p.waitForSelector('#cancelCast.active')
      await send('touchEnd',cancel)
      await p.waitForSelector('#aimInset',{state:'hidden'})
      assert.ok(await p.evaluate(()=>!game.input.preview&&!game.player.cd[1]))
      if(width<390&&width>height){
        await p.waitForSelector('#vote [data-vote=more]')
        await p.waitForSelector('#vote [data-vote=rally]')
        await p.evaluate(()=>game.vote=null)
        await p.waitForSelector('#vote',{state:'hidden'})
      }
      console.log(label,'aim preview, effects, vote, health bars and cancellation passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
