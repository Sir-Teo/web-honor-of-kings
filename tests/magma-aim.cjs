const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>touch?p.tap(s):p.click(s)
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
        Object.assign(p,{x:50,y:48,level:4,ranks:[1,1,1],nextShop:100})
        Object.assign(g.heroes[5],{x:57,y:50.2,hp:5000,max:5000,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(Center|Middle|Edge) · /.test(text)){
            window.labels.push(text)
            const cancel=document.querySelector('#cancelQueued').getBoundingClientRect()
            const half=this.measureText(text).width/2+5
            if(x-half<0||x+half>innerWidth||y-9<0||y+9>innerHeight||
              cancel.width&&x+half>cancel.left&&x-half<cancel.right&&y+9>cancel.top&&y-9<cancel.bottom)
              window.occluded=text
          }
          return draw.call(this,text,x,y,...args)
        }
        window.draw=n=>{window.labels=[];frame(last+n*1000/tickRate)}
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await press('.roster button:has-text("Lian Po")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(async n=>{
    const {castAreas}=await import('./ground-aim.js')
    const {skillRing}=await import('./skill-indicators.js')
    draw(n)
    const button=document.querySelector('.spell.s1')
    return {labels,occluded:window.occluded,queued:button.hasAttribute('data-queued'),hint:button.getAttribute('aria-description'),
      centers:castAreas(game)?.map(area=>area.point.x),outer:skillRing(game)?.origin?.x,
      active:game.player.magma?.x,ram:game.player.cd[0]}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/magma-'+name+'-'+width+'.png'})
  }
  const gesture=touch&&await skillGesture(p,p.locator('.spell.s1'),true)
  const hold=()=>touch?gesture.down():p.keyboard.down('e')
  const release=()=>touch?gesture.up():p.keyboard.up('e')
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  assert.ok(await p.evaluate(()=>game.cast(game.player,0,{x:1,y:0})))
  await hold()
  const held=await step(1)
  assert.equal(held.outer,55,JSON.stringify(held))
  assert.deepEqual(held.centers,[55,55])
  assert.match(held.hint,/Ram resets/)
  assert.deepEqual(held.labels,['Middle · ≈1.5×'])
  await snap('hold')
  await release()
  const queued=await step(1)
  assert.ok(queued.queued,JSON.stringify(queued))
  assert.deepEqual(queued.centers,[55,55])
  assert.equal(queued.outer,55)
  assert.equal(queued.occluded,undefined)
  assert.deepEqual(queued.labels,['Middle · ≈1.5×'])
  assert.match(queued.hint,/Queued.*Ram resets/)
  await snap('queued')
  if(touch)await press('#cancelQueued')
  else await p.keyboard.press('Escape')
  const canceled=await step(1)
  assert.ok(!canceled.queued&&!canceled.outer&&!canceled.centers&&!canceled.labels.length)
  await hold()
  await step(1)
  await release()
  assert.ok((await step(1)).queued)
  const landed=await step(7)
  assert.equal(landed.active,55)
  assert.equal(landed.ram,0)
  assert.ok(!landed.queued&&!landed.outer)
  assert.match(landed.hint,/Slam · 1.0s/)
  assert.ok(await p.evaluate(()=>game.cast(game.player,0,{x:-1,y:0})))
  await step(6)
  const returned=await step(6)
  assert.equal(returned.active,55)
  assert.equal(await p.evaluate(()=>game.player.x),50)
  assert.deepEqual(returned.labels,['Middle · ≈1.5×'])
  await snap('return')
  await step(7)
  await step(7)
  const done=await step(4)
  assert.ok(!done.active&&!done.labels.length)
  assert.doesNotMatch(done.hint??'',/Slam · |Ram resets/)
  assert.ok(await p.evaluate(()=>game.heroes[5].hp<5000))
  assert.equal(done.occluded,undefined)
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Ram, Slam rings, cancel, reset, return and hit passed')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
