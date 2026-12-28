const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,burst=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>p.tap(s)
  await p.addInitScript(()=>{
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    c.fillText=function(label,...args){
      if(/^(Volley|Burst|In volley|In Burst|Clears arrows)/.test(label))window.guides?.push(label)
      return fillText.call(this,label,...args)
    }
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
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
        Object.assign(p,{x:50,y:50,hp:15000,max:15000,common:'flash',nextShop:100})
        const a=g.heroes[1]
        Object.assign(a,{x:40,y:50,revealed:100,nextShop:100,ranks:[1,1,1]})
        const burst=${burst}
        // Stop launching after the first five shots or all three radial waves.
        if(!g.cast(a,2,burst?{x:0,y:1}:{x:1,y:0}))throw Error('launch')
        const tick=n=>{while(n-->0)g.tick(1/tickRate)}
        if(burst){
          tick(30)
          if(!g.cast(a,2))throw Error('Burst')
        }
        tick(burst?19:32)
        a.volley=null
        window.soldier=g.add(p.team,'minion',{x:46,y:50},5000,0,0)
        Object.assign(soldier,{hp:10,skin:'warrior0',lane:1})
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
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="110"]')
  await press('.practicePicker .gold')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')

  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    window.guides=[]
    draw(n)
    return {labels:[...new Set(guides)],hp:soldier.hp,hits}
  },n)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const before=await step(0)
  const label=burst?'Burst ×7 · 0.17s':'Volley ×4 · 0.20s'
  assert.deepEqual(before,{labels:[label],hp:10,hits:[]})
  if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-cover-'+width+'.png'})
  const client=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const b=await p.locator('#common').boundingBox()
  const a={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
  await send('touchStart',a)
  await send('touchMove',{...a,y:a.y-44})
  assert.deepEqual((await step(0)).labels,[label,'Clears arrows'])
  await send('touchCancel')
  assert.deepEqual(await step(0),before)
  const after=burst?'Burst ×7 · 0.03s':'Volley ×4 · 0.07s'
  assert.deepEqual(await step(4),{labels:[after],hp:0,hits:[]})
  const hits=burst?[54,54,56,56,58,58,58]:[38,39,41,42]
  assert.deepEqual(await step(6),{labels:[],hp:0,hits})
  console.log(width,height,label,hits)
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390,true]]:[[740,320],[390,844,true],[320,568]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
