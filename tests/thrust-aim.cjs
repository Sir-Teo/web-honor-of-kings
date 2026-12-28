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
        Object.assign(g.heroes[5],{x:51.5,y:48,hp:5000,max:5000,shield:0,nextShop:100,bonus:{},baseDefense:null,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(In tower range|Crosses tower range|Leaves tower range|−)/.test(text)){
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
          }
          if(/^(−)/.test(text)){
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
  await press('.roster button:has-text("Lu Bu")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const button=document.querySelector('.spell.s0')
    const enemy=game.heroes[5]
    return {labels,occluded:window.occluded,hint:button.getAttribute('aria-description'),
      x:game.player.x,hp:enemy.hp}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/thrust-aim-'+name+'-'+width+'.png'})
  }
  const drag=await skillGesture(p,p.locator('.spell.s0'),touch)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  await p.evaluate(()=>{
    const e=game.heroes[5]
    game.settings.leadAim=true
    game.settings.groupAim=false
    e.observed={x:e.x,y:e.y,at:game.time,dx:-1,dy:0,speed:5,life:e.life}
    game.bot=(u,dt)=>{
      if(u!==e)return
      e.x-=5*dt
      e.moving=true
    }
  })
  await drag.down()
  const tap=await step(0)
  assert.match(tap.hint,/Thrust in 0\.7s/)
  assert.equal(tap.labels.length,1)
  assert.match(tap.labels[0],/^−[0-9]+ HP$/)
  await snap('lead')
  await drag.move(48)
  const straight=await step(0)
  assert.match(straight.hint,/No visible hero hit/)
  assert.deepEqual(straight.labels,[])
  await snap('manual')
  await drag.move(0)
  assert.equal((await step(0)).hint,tap.hint)
  await drag.up()
  for(let i=0;i<3;i++)await step(5)
  const late=await step(4)
  assert.equal(late.hp,tap.hp)
  assert.match(late.hint,/Thrust in 0\.03s/)
  assert.deepEqual(late.labels,tap.labels)
  await snap('contact')
  const hit=await step(1)
  assert.ok(hit.hp<tap.hp)
  assert.deepEqual(tap.labels,['−'+Math.round(tap.hp-hit.hp)+' HP'])
  assert.deepEqual(hit.labels,[])
  assert.doesNotMatch(hit.hint??'',/Thrust in/)
  assert.equal(hit.occluded,undefined)
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Thrust crossing, drag override, windup and true damage passed')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
