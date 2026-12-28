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
        Object.assign(g.heroes[5],{x:55,y:48,hp:5000,max:5000,shield:0,nextShop:100,bonus:{},baseDefense:null,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(In tower range|Crosses tower range|Leaves tower range|−)/.test(text)){
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
          }
          if(/^−/.test(text)){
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
  await press('.roster button:has-text("Devara")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const button=document.querySelector('.spell.s0')
    const enemy=game.heroes[5]
    return {labels,occluded:window.occluded,queued:button.hasAttribute('data-queued'),hint:button.getAttribute('aria-description'),
      x:game.player.x,y:game.player.y,end:game.input.dashPath?.end,hp:enemy.hp}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/thunder-aim-'+name+'-'+width+'.png'})
  }
  const drag=await skillGesture(p,p.locator('.spell.s0'),touch)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  await p.evaluate(()=>{game.player.silence=game.time+.3})
  await drag.down()
  await drag.move(48)
  const held=await step(1)
  assert.match(held.hint,/Silenced · Hit in 0\.4s/)
  assert.deepEqual(held.labels,['−240 HP'])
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
  assert.match(queued.hint,/Queued.*Hit in 0\.3s/)
  assert.deepEqual(queued.labels,held.labels)
  await snap('queued')
  assert.match((await step(5)).hint,/Hit in 0\.10s/)
  const near=await step(2)
  assert.match(near.hint,/Hit in 0\.03s/)
  assert.deepEqual(near.labels,held.labels)
  assert.ok(near.x>held.x)
  await snap('near')
  const done=await step(1)
  assert.equal(near.hp-done.hp,240)
  assert.doesNotMatch(done.hint??'',/Hit in/)
  assert.deepEqual(done.labels,[])
  assert.equal(done.occluded,undefined)
  // A fast crossing misses the final two boxes on a straight cast.
  // Dragging off center overrides the tap. Re-centering restores it.
  for(let n=0;n<6;n++)await step(5)
  await p.evaluate(()=>{
    const u=game.player,e=game.heroes[5]
    Object.assign(u,{x:50,y:48})
    u.cd[0]=0
    Object.assign(e,{x:56.4,y:48})
    Object.assign(game.settings,{leadAim:true,groupAim:false})
    e.observed={x:e.x,y:e.y,at:game.time,dx:0,dy:1,speed:14,life:e.life}
    game.bot=(v,dt)=>{
      if(v!==e)return
      e.y+=14*dt
      e.moving=true
    }
  })
  await drag.down()
  const lead=await step(0)
  assert.match(lead.hint,/Hit in 0\.17s/)
  assert.ok(lead.end.y>48)
  await snap('lead')
  await drag.move(48)
  const manual=await step(0)
  assert.match(manual.hint,/Dash only/)
  assert.equal(manual.end.y,48)
  assert.deepEqual(manual.labels,[])
  await snap('manual')
  await drag.move(0)
  assert.deepEqual((await step(0)).end,lead.end)
  await drag.up()
  const last=await step(4)
  assert.equal(last.hp,lead.hp)
  assert.deepEqual(last.labels,lead.labels)
  assert.match(last.hint,/Hit in 0\.03s/)
  await snap('crossing')
  const contact=await step(1)
  assert.equal(lead.hp-contact.hp,240)
  assert.equal((await step(1)).y,lead.end.y)
  assert.equal(contact.occluded,undefined)
  assert.deepEqual(errors,[])
  console.log(width,height,'Thunderblaze aim, miss, queue, lead, drag override and impact')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[320,568],[740,320]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
