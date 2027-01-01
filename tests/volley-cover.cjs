const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,mode='volley'){
  const walking=mode==='walk',feather=mode==='ride-feather'
  const riding=mode.startsWith('ride'),burst=mode==='burst'||mode==='ride-burst',sprint=mode==='sprint'
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>p.tap(s)
  await p.addInitScript(()=>{
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png')&&args[0]===32&&args[1]===51){
        const {a,b,e,f}=this.getTransform(),scale=Math.hypot(a,b)
        window.tips?.push({x:e/scale,y:f/scale,r:args[6]/1.52,dx:b/scale,dy:-a/scale})
      }
      return drawImage.call(this,img,...args)
    }
    c.fillText=function(label,...args){
      if(/^(Volley|Burst|Feather|In volley|In Burst|Clears arrows)/.test(label))window.guides?.push(label)
      if(/^(Volley ×|Feather · )/.test(label)){
        const [x,y]=args,m=this.measureText(label)
        window.warning={left:x-m.actualBoundingBoxLeft-2,right:x+m.actualBoundingBoxRight+2,
          top:y-m.actualBoundingBoxAscent-2,bottom:y+m.actualBoundingBoxDescent+2}
      }
      return fillText.call(this,label,...args)
    }
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  if(walking)await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick,...[166,112,174,118].map(id=>heroes.find(h=>h.id===id))],[110,152,153,105,142].map(id=>heroes.find(h=>h.id===id))]')
    await route.fulfill({response,body})
  })
  if(feather)await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('const startBars=occupied.length',
      'window.diamonds=markers;const startBars=occupied.length')
    await route.fulfill({response,body})
  })
  if(sprint)await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('const exitArrow=new Image()',
      'const exitArrow=window.testArrow=new Image()').replace('for(const exit of exits){',`
      const rect=({left,right,top,bottom})=>({left,right,top,bottom})
      window.layout={px,py,blocks:blocks.map(rect),safe:rect(safeField),
        hero:rect(bars.find(b=>b.u===player).body)}
      for(const exit of exits){`)
    await route.fulfill({response,body})
  })
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.time=30
        g.wave=Infinity
        g.settings.autoBuy=g.settings.autoAttack=g.settings.holdSkillInfo=false
        Object.assign(p,{x:50,y:${sprint?49.4:50},hp:15000,max:15000,common:'flash',nextShop:100})
        const a=g.heroes.find(h=>h.hero.id===110)
        Object.assign(a,{x:40,y:50,revealed:100,nextShop:100,ranks:[1,1,1]})
        const burst=${burst}
        // Stop launching after the first five shots or all three radial waves.
        if(${feather}){
          Object.assign(a,{baseSpeed:0,swing:2,attackAt:g.time-.5})
          const target=g.add(p.team,'minion',{x:43,y:50},5000,0,0)
          Object.assign(target,{skin:'warrior0',lane:1})
          g.attack(a,target)
        }else if(!g.cast(a,2,burst?{x:0,y:1}:{x:1,y:0}))throw Error('launch')
        const tick=n=>{while(n-->0)g.tick(1/tickRate)}
        if(burst){
          tick(30)
          if(!g.cast(a,2))throw Error('Burst')
        }
        tick(${feather}?6:${walking}?29:burst?19:32)
        if(${walking}){
          const ally=g.heroes[1],dir={x:0,y:1}
          Object.assign(ally,{x:48,y:48.23,nextShop:100})
          ally.y-=3*g.walkSpeed(ally,dir)/tickRate
          g.bot=(e,dt)=>{if(e===ally)g.walk(e,dir,dt)}
          tick(3)
        }
        a.volley=null
        if(${feather})Object.assign(p,{y:46,recall:g.time+6})
        else if(${riding})Object.assign(p,{x:48,y:48,recall:g.time+6})
        else if(${sprint})p.sprintUntil=60
        else if(!${walking}){
          window.soldier=g.add(p.team,'minion',{x:46,y:50},5000,0,0)
          Object.assign(soldier,{hp:10,skin:'warrior0',lane:1})
        }
        window.hits=[]
        const hurt=g.hurt
        g.hurt=function(source,target,...args){
          const before=p.hp,result=hurt.call(this,source,target,...args)
          if(target===p&&p.hp<before)hits.push(Math.round((g.time-30)*tickRate))
          return result
        }
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await require('./flight-fixture.js').serveFlightFixture(p)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press(walking?'#play':'#solo')
  await press('.roster button:has-text("'+(riding?'Wukong':'Arthur')+'")')
  if(walking)await press('.confirm button')
  else{
    await press('#practice')
    await press('.opponents [value="110"]')
    await press('.practicePicker .gold')
  }
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  if(sprint)await p.evaluate(()=>testArrow.decode())
  if(riding)await p.evaluate(async()=>{
    const {linearFlight}=await import('./flight-fixture.js')
    linearFlight(game.player,game.time)
  })

  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    window.guides=[]
    window.tips=[]
    window.warning=null
    draw(n)
    return {labels:[...new Set(guides)],hp:window.soldier?.hp,hits}
  },n)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const client=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const b=await p.locator(sprint?'#stick':'#common').boundingBox()
  const a={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
  const before=await step(0)
  if(walking){
    // The ally crosses in time to catch the first and fourth shots.
    assert.deepEqual(before.labels,['Volley ×3 · 0.20s'])
    if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-walk-'+width+'.png'})
    const first=await step(6)
    assert.deepEqual(first.labels,['Volley ×2 · 0.03s'])
    assert.deepEqual(first.hits,[38])
    const last=await step(5)
    assert.deepEqual(last.labels,[])
    assert.deepEqual(last.hits,[38,39,42])
    console.log(width,height,before.labels,last.hits)
  }else if(riding){
    const status=p.locator('#status>span')
    const label=feather?'Feather · Entering · 0.20s':burst?'Burst ×8 · Entering · 0.10s':'Volley · Entering · 0.07s'
    assert.deepEqual(before.labels,[label])
    assert.match(await status.textContent(),new RegExp('^Nimbus Cloud .*Hit in 0\\.'+(feather?2:1)+'s$'))
    assert.equal(await status.getAttribute('data-recall'),'danger')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(feather?'feather-nimbus':'volley-flight')+'-'+width+'.png'})
    if(feather){
      const {tips,caption,label}=await p.evaluate(()=>({tips:diamonds,label:warning,
        caption:document.querySelector('#status>span').getBoundingClientRect().toJSON()}))
      assert.equal(tips.length,1)
      for(const box of [caption,label]){
        const tip=tips[0]
        assert.ok(box.right<=tip.left||box.left>=tip.right||box.bottom<=tip.top||box.top>=tip.bottom,
          JSON.stringify({width,tip,box}))
      }
      // Once inside the strip, cancelling the flight no longer avoids the hit.
      assert.deepEqual((await step(5)).labels,['Feather · 0.03s'])
    }
    const first=await step(feather?1:burst?3:2)
    assert.deepEqual(first.hits,feather?[12]:burst?[52,52,52]:[34])
    assert.match(await status.textContent(),/Flight interrupted/)
    const last=await step(6)
    assert.deepEqual(last.hits,feather?[12]:burst?[52,52,52,53,53,55,55,55]:[34])
    assert.deepEqual(last.labels,[])
    console.log(width,height,label,last.hits)
  }else if(sprint){
    // Crossing the lane at full speed would clear one more arrow.
    const down={...a,y:a.y+44}
    await send('touchStart',a)
    await send('touchMove',down)
    const aimed=await step(0)
    assert.deepEqual(aimed.labels,['Volley ×5 · 0.13s'])
    const {tips,layout}=await p.evaluate(()=>({tips,layout}))
    assert.equal(tips.length,2,JSON.stringify({width,height,layout}))
    assert.deepEqual(tips[0],tips[1])
    const {x,y,r,dx,dy}=tips[0],{px,py,blocks,safe,hero}=layout
    assert.ok(dy<0&&y+r<hero.top)
    assert.ok(Math.abs((x-px)*dy-(y-py)*dx)<.01)
    assert.ok(x-r>=safe.left&&x+r<=safe.right&&y-r>=safe.top&&y+r<=safe.bottom)
    for(const box of blocks)assert.ok(x+r<=box.left||x-r>=box.right||y+r<=box.top||y-r>=box.bottom,
      JSON.stringify({x,y,r,box}))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-sprint-'+width+'.png'})
    // Move the shooter under the timer after release. The warning
    // must clear the visible model without changing the five hits.
    await p.evaluate(()=>{Object.assign(game.heroes[1],{x:50,y:53})})
    assert.deepEqual(await step(0),aimed)
    const crowded=await p.evaluate(()=>({warning,blocks:layout.blocks}))
    const row=crowded.warning
    assert.ok(row&&row.left>=safe.left&&row.right<=safe.right&&row.top>=safe.top&&row.bottom<=safe.bottom)
    for(const b of crowded.blocks)assert.ok(row.left>=b.right||row.right<=b.left||row.top>=b.bottom||row.bottom<=b.top,
      JSON.stringify({row,b}))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-crowded-'+width+'.png'})
    const first=await step(4)
    assert.deepEqual(first.hits,[36])
    assert.deepEqual(first.labels,['Volley ×4 · 0.07s'])
    const last=await step(6)
    assert.deepEqual(last.hits,[36,38,39,41,42])
    assert.deepEqual(last.labels,[])
    assert.equal(await p.evaluate(()=>tips.length),0)
    await send('touchEnd')
    console.log(width,height,aimed.labels,last.hits)
  }else{
    const label=burst?'Burst ×7 · 0.17s':'Volley ×4 · 0.20s'
    assert.deepEqual(before,{labels:[label],hp:10,hits:[]})
    if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-cover-'+width+'.png'})
    await send('touchStart',a)
    await send('touchMove',{...a,y:a.y-44})
    assert.deepEqual((await step(0)).labels,[label,'Clears arrows'])
    assert.equal(await p.evaluate(()=>tips.length),0)
    await send('touchCancel')
    assert.deepEqual(await step(0),before)
    const after=burst?'Burst ×7 · 0.03s':'Volley ×4 · 0.07s'
    assert.deepEqual(await step(4),{labels:[after],hp:0,hits:[]})
    const hits=burst?[54,54,56,56,58,58,58]:[38,39,41,42]
    assert.deepEqual(await step(6),{labels:[],hp:0,hits})
    console.log(width,height,label,hits)
  }
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390,'ride-feather'],[844,390,'walk'],[844,390,'ride-burst'],[844,390,'burst'],[844,390,'sprint']]:
      [[320,568,'ride-feather'],[740,320,'ride-feather'],
       [740,320,'walk'],[320,568,'ride'],[740,320,'ride-burst'],
       [740,320],[390,844,'burst'],[320,568],[740,320,'sprint'],[320,568,'sprint'],[390,844,'sprint']])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
