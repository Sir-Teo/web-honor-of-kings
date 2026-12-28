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
          if(/^(Enters tower range|In tower range|Crosses tower range|Leaves tower range|−|×)/.test(text)){
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
          }
          if(/^(−|×)/.test(text)){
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
  await press('.roster button:has-text("Ying")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const button=document.querySelector('.spell.s2')
    const enemy=game.heroes[5]
    return {labels,occluded:window.occluded,hint:button.getAttribute('aria-description'),
      x:game.player.x,hp:enemy.hp}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/star-aim-'+name+'-'+width+'.png'})
  }
  const drag=await skillGesture(p,p.locator('.spell.s2'),touch)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  await drag.down()
  await drag.move(48)
  const held=await step(1)
  assert.equal(held.occluded,undefined)
  assert.match(held.hint,/Launch in 0\.5s.*×6/)
  await snap('hold')
  await drag.move(-48)
  const miss=await step(1)
  assert.match(miss.hint,/No visible contact/)
  assert.deepEqual(miss.labels,[])
  await drag.move(48)
  await step(1)
  await drag.up()
  await step(5)
  await step(5)
  const near=await step(4)
  assert.match(near.hint,/Launch in 0\.03s/)
  assert.deepEqual(near.labels,held.labels)
  const first=await step(1)
  assert.match(first.hint,/Stab in 0\.20s.*×5/)
  assert.ok(first.hp<near.hp)
  await snap('stabs')
  await step(5)
  await step(5)
  const back=await step(4)
  assert.match(back.hint,/Return in 0\.13s/)
  await snap('return')
  const done=await step(4)
  assert.ok(done.hp<back.hp)
  assert.deepEqual(near.labels,['×6 · −'+Math.round(near.hp-done.hp)+' HP'])
  assert.doesNotMatch(done.hint??'',/(Hit|Launch|Stab|Return) in/)
  assert.deepEqual(done.labels,[])
  assert.equal(done.occluded,undefined)
  assert.deepEqual(errors,[])
  console.log(width,height,'Starburn held, miss, launch, stabs and return')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[320,568],[740,320]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
