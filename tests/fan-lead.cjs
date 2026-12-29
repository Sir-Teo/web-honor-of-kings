const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode='tap'){
  const flash=mode==='flash',pair=mode==='pair'
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+mode+'.jpg'}):null
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    const stroke=c.stroke
    c.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.guide=true
      return stroke.apply(this,args)
    }
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(/^(Both|Out|Return) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  if(flash)await p.selectOption('[name=flashAim]','smart')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Xiao Qiao")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=strafe]')
  await press(pair?'[data-formation=pair]':'[data-formation=solo]')
  await p.getByText(pair?'2 targets · Mid Lane':'Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s0'),touch)
  const sample=()=>p.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    labels=[]
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Map(labels.map(v=>[v.x+','+v.y,v])).values()]
  })
  async function checkLayout(markers){
    const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')]
      .map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
    for(const {x,y,half} of markers){
      assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
      assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
    }
  }
  await down()
  await p.waitForFunction(()=>labels.length)
  const initial=await sample()
  await capture('fan-lead-')
  assert.ok(await p.evaluate(()=>window.guide))
  assert.equal(initial.length,pair?2:1,JSON.stringify(initial))
  await checkLayout(initial)
  if(pair){
    const [a,b]=initial
    assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
    assert.deepEqual(initial.map(m=>m.text.split(' ')[0]).sort(),['Both','Out'])
  }
  let text=initial[0].text
  if(!pair)assert.ok(text.startsWith('Both · '),text)
  await move(42)
  assert.deepEqual(await sample(),[])
  if(flash){
    await up()
    await step(2)
    assert.deepEqual(await sample(),[])
    const blink=await skillGesture(p,p.locator('#common'),touch)
    await blink.down()
    const turned=await sample()
    await capture('fan-flash-')
    assert.equal(turned.length,1,JSON.stringify(turned))
    await checkLayout(turned)
    text=turned[0].text
    await blink.move(42)
    assert.deepEqual(await sample(),[])
    await blink.move(0)
    assert.equal((await sample())[0].text,text)
    await blink.up()
    await step(3)
  }else{
    await move(0)
    assert.equal((await sample())[0].text,text)
    await up()
    await step(5)
  }
  assert.equal((await sample())[0].text,text)
  if(!pair&&!flash){
    await step(15)
    assert.match((await sample())[0].text,/^Return · −\d+ HP$/)
    await capture('fan-return-')
    await step(40)
  }else await step(55)
  assert.deepEqual(await sample(),[])
  await press('#training')
  await press('#damageToggle')
  await press(pair?'#targetDamage':'#actionDamage')
  const row=p.locator('#damageStats .practiceDamage tbody tr')
  const amounts=await row.locator('strong').allInnerTexts()
  const expected=pair?initial.map(m=>m.text):[text]
  assert.deepEqual(amounts.map(a=>a.replace(/\D/g,'')).sort(),expected.map(t=>t.match(/−(\d+) HP/)[1]).sort())
  assert.deepEqual((await row.locator('small').allInnerTexts()).sort(),
    expected.map(t=>t.startsWith('Both')?'2 hits':'1 hit').sort())
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',mode,expected)
  await p.close()
}


async function staffCrossing(browser,width,height,steer=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[],mode=steer?'steer':'staff'
  await p.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){','$& window.barBoxes=targets;window.pickBar=pickBar')
      .replace('return entries.reverse()','window.foeBar=entries.find(b=>b.u===window.foe);$&')
    await route.fulfill({response,body})
  })
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('drawFanGuide(trace.legs,false)','window.fan=trace;$&')
      .replace('ring(...screen(p),s*1.45,color,2)','if(target===window.foe)window.ringAt={point:screen(p),rx:1.45*s,ry:1.45*s*aspect};$&')
    await route.fulfill({response,body})
  })
  await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,166,169],[167,112,193,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:true,groupAim:false,autoBuy:false,autoAttack:false,edgeCancel:false,skillIndicator:"precise"})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:50,level:4,ranks:[1,1,1],silence:20.2})
        window.foe=Object.assign(g.heroes[5],{x:52,y:${steer?46:50},empowered:24,revealed:50,hp:5000,max:5000})
        g.attack(foe,g.add(0,'minion',{x:52,y:foe.y+5.5},5000,1,1))
        if(!foe.staffDash)throw Error('Staff did not start')
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(url)
  await p.tap('#play')
  await p.tap('.roster button:has-text("Xiao Qiao")')
  await p.tap('.confirm button')
  await p.waitForFunction(()=>!!window.step)
  await p.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  async function sample(tag,n=0){
    const r=await p.evaluate(n=>{
      window.fan=null
      step(n)
      const entry=fan.contacts.get(foe)
      return {origin:fan.legs[0].y,curve:fan.legs.at(-1).curve?.length,
        queued:!!game.input.bufferedSkill,point:entry?.point?.y,ticks:entry?.hits.map(h=>Math.round((h.at-20)*30)),
        aria:document.querySelector('.spell.s0').getAttribute('aria-description')}
    },n)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/fan-'+mode+'-'+tag+'-'+width+'.png'})
    return r
  }
  let hit,endWalk
  if(steer){
    const session=await p.context().newCDPSession(p)
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const stick=await p.locator('#stick').boundingBox(),box=await p.locator('.spell.s0').boundingBox()
    const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
    const press={x:box.x+box.width/2,y:box.y+box.height/2,id:2}
    const south={...center,y:center.y+34},aim={...press,x:press.x+32}
    await send('touchStart',center)
    await send('touchStart',center,press)
    await send('touchMove',center,aim)
    await p.waitForSelector('#skillWheel:not(.tapAim):visible')
    assert.match((await sample('still')).aria,/Wukong · Both · −[0-9]+ HP/)
    await send('touchMove',south,aim)
    await p.waitForFunction(()=>game.input.move.y>.9)
    hit=await sample('held')
    assert.match(hit.aria,/Wukong · Out · −[0-9]+ HP/)
    assert.ok(hit.origin>51.5&&hit.curve>25)
    assert.deepEqual(hit.ticks,[25])
    await send('touchEnd',aim)
    endWalk=()=>send('touchEnd')
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('.spell.s0'),true)
    await down()
    await move(32)
    await p.waitForSelector('#skillWheel:not(.tapAim):visible')
    const miss=await sample('miss')
    assert.match(miss.aria,/Wukong dashes clear/)
    assert.equal(miss.ticks,undefined)
    await move(0)
    await p.waitForSelector('#skillWheel.tapAim:visible')
    hit=await sample('held')
    assert.match(hit.aria,/Wukong · Both · −[0-9]+ HP/)
    assert.equal(hit.point,54)
    await up()
  }
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  assert.match(queued.aria,steer?/Wukong · Out · −[0-9]+ HP/:/Wukong · Both · −[0-9]+ HP/)
  assert.equal(queued.point,hit.point)
  assert.ok(Math.abs(queued.origin-hit.origin)<1e-7)
  assert.deepEqual(queued.ticks,hit.ticks)
  const placement=await p.evaluate(()=>{
    const button=document.querySelector('#cancelQueued')
    const b=button.getBoundingClientRect()
    const range=document.createRange()
    range.selectNodeContents(button)
    const text=range.getBoundingClientRect()
    const {point:[x,y],rx,ry}=ringAt
    const mark=getComputedStyle(button,'::before')
    const left=b.left+button.clientLeft+parseFloat(mark.left)
    const right=left+parseFloat(mark.width)
    return {top:button.parentElement.classList.contains('upperCaption'),
      markClearance:mark.position==='absolute'?Math.max(x-rx-right,left-x-rx):Math.max(x-rx-b.right,b.left-x-rx),
      clickable:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===button,
      clearance:Math.max(y-ry-text.bottom,text.top-y-ry,text.left-x-rx,x-rx-text.right)}
  })
  assert.ok(placement.clickable&&placement.clearance>0&&placement.markClearance>0,JSON.stringify(placement))
  if(!steer)assert.equal(placement.top,width===320)
  const live=await sample('live',4)
  if(!steer){
    const layout=await p.evaluate(()=>{
      const {x,y,u,body,compact,bounds}=foeBar
      const bar=barBoxes.find(b=>b.u===foe)
      const {left,right,top,bottom}=bar
      const point=pickBar((left+right)/2,(top+bottom)/2,true)
      return {x,y,action:u.action,compact,bounds,left,right,top,bottom,head:body?.top,tap:point?.u===foe}
    })
    assert.ok(layout.tap&&layout.bottom<=layout.head,JSON.stringify(layout))
  }
  assert.deepEqual(live.ticks,hit.ticks)
  assert.ok(Math.abs(live.origin-hit.origin)<1e-7)
  const contacts=await p.evaluate(([out,back])=>{
    let n=7
    function advance(until){
      while(n<until){
        const delta=Math.min(5,until-n)
        step(delta)
        n+=delta
      }
      return foe.hp
    }
    return [advance(out-1),advance(out),advance(back?back-1:65),advance(back??80)]
  },hit.ticks)
  assert.equal(contacts[0],5000)
  if(endWalk)await endWalk()
  assert.ok(contacts[0]>contacts[1]&&contacts[1]===contacts[2])
  assert.ok(steer?contacts[2]===contacts[3]:contacts[2]>contacts[3])
  assert.equal(Math.round(5000-contacts[3]),Number(hit.aria.match(/−([0-9]+) HP/)[1]))
  assert.deepEqual(errors,[])
  console.log(width,height,mode,hit.ticks,contacts,placement)
  await p.close()
}

;(async()=>{
  const b=await launch()
  try{
    if(!process.argv[3]||process.argv[3]==='staff'){
      await staffCrossing(b,320,568)
      await staffCrossing(b,844,390)
      if(process.argv[3]==='staff')return
    }
    if(!process.argv[3]||process.argv[3]==='steer'){
      await staffCrossing(b,320,568,true)
      await staffCrossing(b,844,390,true)
      if(process.argv[3]==='steer')return
    }
    for(const viewport of [[320,568,'pair'],[844,390,'pair'],[568,320,'pair'],[844,390],
      [320,568,'flash'],[1280,720,'flash'],[568,320],[320,568],[844,390,'flash']])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
