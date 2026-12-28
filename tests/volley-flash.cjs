const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>p.tap(s)
  await p.addInitScript(()=>{
    // The tapered spread is drawn from a cached canvas in both renderers.
    const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
    ctx.drawImage=function(img,x,y,w,h){
      const ground=this.canvas.id==='overlay'||this.canvas.dataset?.layer==='ground'
      if(ground&&img.src?.endsWith('/aim-zone.png')){
        const point=this.getTransform().transformPoint({x:x+w/2,y:y+h/2})
        window.zones?.push({x:point.x,y:point.y})
      }
      if(ground&&img instanceof HTMLCanvasElement&&Math.abs(h-20.1)<1e-6){
        const t=this.getTransform()
        window.lane={up:t.d<0&&Math.abs(t.c)<1e-6,x:t.e,y:t.f}
      }
      return draw.apply(this,arguments)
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
        Object.assign(p,{x:49.5,y:50,level:4,common:'flash',ranks:[1,1,1],nextShop:100})
        Object.assign(g.heroes[5],{x:53.5,y:44,hp:5000,max:5000,nextShop:100,revealed:100})
        if(!g.cast(p,2,{x:0,y:-1,distance:6}))throw Error('launch')
        // Measure just this spread. The barrage continues after shot 15.
        const fire=p.volley.fire
        let count=0
        window.spread={hits:0,loss:0}
        p.volley.fire=(...args)=>{
          fire(...args)
          if(++count>15)return
          const arrow=g.feathers.at(-1),strike=arrow.strike
          arrow.strike=target=>{
            const hp=target.hp,result=strike(target)
            if(target===g.heroes[5]){
              spread.hits++
              spread.loss+=hp-target.hp
            }
            return result
          }
        }
        for(let i=0;i<27;i++)g.tick(1/30)
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await press('.roster button:has-text("Garuda")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')

  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    window.zones=[]
    window.lane=null
    draw(n)
    const hint=id=>document.querySelector(id).getAttribute('aria-description')
    return {x:game.player.x,volley:hint('.spell.s2'),flash:hint('#common'),lane:window.lane,
      caption:document.querySelector('#status span').textContent,zones:window.zones}
  },n)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const land=await step(0)
  assert.equal(land.flash,null)
  assert.equal(land.lane,null)
  const client=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const center=async (name,id)=>{
    const b=await p.locator(name).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const a=await center('#common',1),flash={...a,x:a.x+42}
  await send('touchStart',a)
  await send('touchMove',{...a,x:a.x-42})
  const miss=await step(0)
  assert.equal(miss.caption,'Next 15 arrows · 0 hits')
  assert.doesNotMatch(miss.flash,/Consort Yu/)
  await send('touchMove',flash)
  const aimed=await step(0)
  assert.equal(aimed.x,49.5)
  assert.equal(aimed.caption,'Next 15 arrows · 13 hits')
  assert.match(aimed.flash,/Next 15 arrows · 2 in flight · 13 after Flash · Consort Yu · 13 hits · −751 HP/)
  assert.doesNotMatch(aimed.volley,/Next 15/)
  assert.ok(aimed.zones.some(z=>Math.hypot(z.x-aimed.lane.x,z.y-aimed.lane.y)<1),JSON.stringify(aimed))
  assert.ok(aimed.lane.up&&miss.lane.up&&aimed.lane.x>miss.lane.x)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/garuda-flash-'+width+'.png'})
  await send('touchEnd',flash)
  const after=await step(0)
  assert.equal(after.x,53.5)
  assert.equal(after.flash,null)
  assert.equal(after.lane,null)
  assert.match(after.volley,/Next 15 arrows · Consort Yu · 13 hits · −751 HP/)
  for(let i=0;i<5;i++)await step(6)
  const result=await p.evaluate(()=>({hits:spread.hits,loss:Math.round(spread.loss),y:game.player.volley.direction.y}))
  assert.deepEqual(result,{hits:13,loss:751,y:-1})
  assert.deepEqual(errors,[])
  console.log(width,height,aimed.flash,result)
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[740,320],[390,844],[320,568]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
