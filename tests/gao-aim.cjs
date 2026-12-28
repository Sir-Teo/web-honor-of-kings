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
        Object.assign(g.heroes[5],{x:56,y:48,hp:5000,max:5000,shield:0,nextShop:100,bonus:{},baseDefense:null,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(In tower range|Crosses tower range|Leaves tower range|Stun · |−)/.test(text)){
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
          }
          if(/^(Sling · |(Stun · )?−)/.test(text)){
            window.labels.push(text)
            const cancel=document.querySelector('#cancelCast').getBoundingClientRect()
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
  await press('.roster button:has-text("Gao")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const button=document.querySelector('.spell.s2')
    const enemy=game.heroes[5]
    const sling=document.querySelector('.spell.s1')
    return {labels,occluded:window.occluded,queued:button.hasAttribute('data-queued'),hint:button.getAttribute('aria-description'),
      slingQueued:sling.hasAttribute('data-queued'),slingHint:sling.getAttribute('aria-description'),
      faded:document.querySelector('#cancelCast').classList.contains('overEnemy'),
      x:game.player.x,y:game.player.y,end:game.input.dashPath?.end,hp:enemy.hp}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/gao-aim-'+name+'-'+width+'.png'})
  }
  const drag=await skillGesture(p,p.locator('.spell.s2'),touch)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  await p.evaluate(()=>{
    const u=game.player,e=game.heroes[5]
    u.silence=game.time+.3
    e.dagger={owner:u,life:u.life,until:game.time+2,heal:10,base:140,rate:.12}
  })
  await drag.down()
  await drag.move(48)
  const held=await step(1)
  assert.match(held.hint,/Silenced · Stun in 0\.8s/)
  assert.equal(held.labels.length,1)
  assert.match(held.labels[0],/^Stun · −[1-9]\d* HP$/)
  await snap('hold')
  await drag.move(-48)
  const miss=await step(1)
  assert.match(miss.hint,/Dash only/)
  assert.deepEqual(miss.labels,[])
  await drag.move(48)
  await step(1)
  await drag.up()
  const queued=await step(1)
  assert.ok(queued.queued)
  assert.match(queued.hint,/Queued.*Stun in 0\.7s/)
  assert.deepEqual(queued.labels,held.labels)
  await snap('queued')
  await step(5)
  await step(6)
  const retreat=await step(6)
  assert.ok(retreat.x<held.x-1)
  assert.match(retreat.hint,/Stun in 0\.13s/)
  await snap('retreat')
  const near=await step(3)
  assert.match(near.hint,/Stun in 0\.03s/)
  assert.deepEqual(near.labels,held.labels)
  assert.ok(near.x>held.x)
  await snap('near')
  const done=await step(1)
  assert.deepEqual(held.labels,['Stun · −'+Math.round(near.hp-done.hp)+' HP'])
  assert.doesNotMatch(done.hint??'',/Stun in/)
  assert.deepEqual(done.labels,[])
  assert.ok(await p.evaluate(()=>game.heroes[5].stun>game.time&&game.heroes[5].dagger.triggered))
  assert.equal((await step(1)).x,held.end.x)
  assert.equal(done.occluded,undefined)
  // A second Strike leaves the old target behind. Only a throw
  // measured from the landing can reach this new target.
  await step(8)
  await p.evaluate(()=>{
    const u=game.player,e=game.heroes[5]
    Object.assign(u,{x:50,y:48,mana:u.maxMana})
    u.cd[2]=0
    Object.assign(e,{x:59.5,y:48,stun:0,dagger:null,hp:5000})
    if(!game.cast(u,2,{x:1,y:0}))throw Error('Strike was unavailable')
  })
  await step(6)
  await step(3)
  const sling=await skillGesture(p,p.locator('.spell.s1'),touch)
  await sling.down()
  await sling.move(48)
  const aiming=await step(1)
  assert.ok(aiming.x<50)
  await snap('sling-hold')
  assert.equal(aiming.labels.length,1)
  assert.match(aiming.labels[0],/^Sling · 0\.50s · −\d+ HP$/)
  await sling.move(-48)
  assert.deepEqual((await step(1)).labels,[])
  await sling.move(48)
  await step(1)
  await sling.up()
  const order=await step(1)
  await snap('sling-queued')
  assert.ok(order.slingQueued)
  assert.ok(order.slingHint.includes(order.labels[0]))
  if(width===320)assert.ok(order.faded)
  assert.deepEqual(order.labels,[aiming.labels[0].replace('0.50s','0.40s')])
  const landed=await step(4)
  assert.equal(landed.x,55)
  assert.ok(!landed.slingQueued)
  assert.deepEqual(landed.labels,[aiming.labels[0].replace('0.50s','0.27s')])
  const before=await step(7)
  await snap('sling-near')
  assert.deepEqual(before.labels,[aiming.labels[0].replace('0.50s','0.03s')])
  const marked=await step(1)
  assert.deepEqual(aiming.labels,['Sling · 0.50s · −'+Math.round(before.hp-marked.hp)+' HP'])
  assert.deepEqual(marked.labels,[])
  assert.doesNotMatch(marked.slingHint??'',/Sling ·/)
  assert.equal(marked.occluded,undefined)
  assert.ok(await p.evaluate(()=>!!game.heroes[5].dagger))
  assert.deepEqual(errors,[])
  console.log(width,height,'Strike hold, miss, queued release, retreat, Sling stun and queued dagger')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[320,568],[740,320]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
