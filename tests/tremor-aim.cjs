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
        Object.assign(p,{x:50,y:48,level:4,common:'flash',ranks:[1,1,1],nextShop:100})
        Object.assign(g.heroes[5],{x:57,y:50.2,hp:5000,max:5000,shield:0,nextShop:100,bonus:{},baseDefense:null,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(In tower range|Crosses tower range|Leaves tower range|(?:Center|Edge|Launch) · )/.test(text)){
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
          }
          if(/^(Center|Edge|Launch) · /.test(text)){
            window.labels.push(text)
            const cancel=document.querySelector('#cancelQueued').getBoundingClientRect()
            const half=this.measureText(text).width/2+5
            if(x-half<0||x+half>innerWidth||y-9<0||y+9>innerHeight||
              cancel.width&&x+half>cancel.left&&x-half<cancel.right&&y+9>cancel.top&&y-9<cancel.bottom)
              window.occluded=text
          }
          return draw.call(this,text,x,y,...args)
        }
        window.draw=n=>{window.labels=[];window.badges=[];frame(last+n*1000/tickRate)}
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
    const button=document.querySelector('.spell.s2')
    return {labels,occluded:window.occluded,queued:button.hasAttribute('data-queued'),hint:button.getAttribute('aria-description'),
      points:castAreas(game)?.map(a=>a.point),origin:skillRing(game)?.origin,
      target:game.player.tremor?.goal,stage:game.player.tremor?.stage,hp:game.heroes[5].hp}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tremor-'+name+'-'+width+'.png'})
  }
  const gesture=touch&&await skillGesture(p,p.locator('.spell.s2'),true)
  const hold=()=>touch?gesture.down():p.keyboard.down('r')
  const release=()=>touch?gesture.up():p.keyboard.up('r')
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  assert.ok(await p.evaluate(()=>game.cast(game.player,0,{x:1,y:0})))
  await hold()
  const held=await step(1)
  assert.deepEqual(held.origin,{x:55,y:48})
  assert.match(held.hint,/Slam 1\/3 · 1\.2s/)
  assert.equal(held.points.length,2)
  assert.deepEqual(held.points[0],held.points[1])
  await snap('hold')
  await release()
  const queued=await step(1)
  assert.ok(queued.queued)
  assert.match(queued.hint,/Queued.*Slam 1\/3/)
  assert.deepEqual(queued.origin,held.origin)
  assert.deepEqual(queued.labels,held.labels)
  await snap('queued')
  await step(6)
  const start=await step(4)
  assert.deepEqual(start.target,queued.points[0])
  assert.ok(!start.queued&&!start.points)
  assert.equal(start.stage,0)
  assert.match(start.hint,/Slam 1\/3 · 0\.8s/)
  await snap('start')
  await step(8)
  await step(8)
  const first=await step(7)
  assert.deepEqual(start.labels,['Center · −'+Math.round(start.hp-first.hp)+' HP'])
  assert.equal(first.stage,1)
  assert.deepEqual(held.labels,start.labels)
  const stick=touch&&await skillGesture(p,p.locator('#stick'),true)
  if(touch){
    await stick.down()
    await stick.move(-38,0)
  }else await p.keyboard.down('a')
  const steer=await step(4)
  assert.match(steer.hint,/Steer 2\/3 · 0\.3s/)
  await snap('steer')
  await step(8)
  const second=await step(1)
  assert.equal(second.stage,2)
  assert.ok(await p.evaluate(()=>game.player.x<game.player.tremor.goal.x))
  if(touch)await stick.up()
  else await p.keyboard.up('a')
  assert.deepEqual(steer.labels,['Center · −'+Math.round(first.hp-second.hp)+' HP'])
  for(let i=0;i<4;i++)await step(8)
  const finish=await step(8)
  assert.match(finish.hint,/Launch 3\/3 · 0\.03s/)
  await snap('finish')
  const done=await step(1)
  assert.deepEqual(finish.labels,['Launch · −'+Math.round(second.hp-done.hp)+' HP'])
  assert.deepEqual(done.labels,[])
  assert.doesNotMatch(done.hint??'',/Slam|Steer|Launch/)
  assert.equal(done.occluded,undefined)
  assert.ok(await p.evaluate(()=>game.heroes[5].launchedUntil>game.time))
  console.log(width,height,webgl?'WebGL':'Canvas','queued jump, steering, three hits and launch passed')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
