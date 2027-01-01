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
  await p.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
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
        Object.assign(g.heroes[6],{x:47.8,y:48,hp:4500,max:5000,nextShop:100,revealed:100})
        Object.assign(g.heroes[5],{x:52.7,y:48,hp:5000,max:5000,shield:0,nextShop:100,bonus:{},baseDefense:null,revealed:100})
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(text,x,y,...args){
          if(/^(×2 · |Shadow · |−)/.test(text)){
            const cancel=document.querySelector('#cancelCast').getBoundingClientRect()
            const half=this.measureText(text).width/2+5
            if(window.badges.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<18))window.occluded=text
            window.badges.push({x,y,half})
            window.labels.push(text)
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
    const button=document.querySelector('.spell.s0')
    return {labels,occluded:window.occluded,queued:button.hasAttribute('data-queued'),hint:button.getAttribute('aria-description'),
      stunned:game.heroes[5].stun>game.time,hp:game.heroes.slice(5,7).map(v=>v.hp),name:game.heroes[6].hero.name}
  },n)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/split-aim-'+name+'-'+width+'.png'})
  }
  const drag=await skillGesture(p,p.locator('.spell.s0'),touch)
  assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
  await step(1)
  const report=async (name,n)=>{
    const state=await step(n)
    if(process.env.CAPTURE)console.log(name,state.labels,state.hint,state.hp)
    assert.equal(state.occluded,undefined)
    await snap(name)
    return state
  }
  await drag.down()
  const hold=await report('hold',1)
  await drag.up()
  const release=await report('release',1)
  const cut=await report('cut',5)
  const lock=await report('lock',2)
  const end=await report('end',5)
  const loss=(before,i)=>'−'+Math.round(before.hp[i]-end.hp[i])+' HP'
  const both='×2 · '+loss(hold,1),shadow='Shadow · '+loss(cut,1)
  assert.deepEqual(hold.labels,[loss(hold,0),both])
  assert.deepEqual(release.labels,hold.labels)
  assert.deepEqual(cut.labels,[shadow])
  assert.deepEqual(lock.labels,[shadow])
  assert.deepEqual(end.labels,[])
  assert.ok(hold.hint.startsWith('Hit in 0.20s · '+hold.name+' · '+both))
  assert.ok(release.hint.startsWith('Hit in 0.17s'))
  assert.ok(cut.hint.startsWith('Shadow in 0.20s'))
  assert.ok(lock.hint.startsWith('Shadow in 0.13s'))
  assert.doesNotMatch(end.hint,/Shadow|Hit in| HP/)
  // The dagger changes which hero has less HP. Queue Split before
  // release and verify that both the selected hero and stun persist.
  await p.evaluate(()=>{
    game.player.cd[0]=0
    game.heroes[5].hp=5000
    game.heroes[6].hp=4900
    if(!game.cast(game.player,1,{x:1,y:0}))throw Error('Sling failed')
  })
  await drag.down()
  const combo=await report('combo',1)
  await drag.up()
  const queued=await report('queued',1)
  const marked=await report('marked',5)
  const stun=await report('stun',2)
  const chase=await report('chase',7)
  assert.match(chase.hint,/Shadow in 0\.07s/)
  assert.equal(chase.hp[0],stun.hp[0])
  const done=await report('done',2)
  assert.ok(queued.queued)
  assert.match(queued.hint,/Queued.*Stun in/)
  assert.deepEqual(combo.labels,queued.labels)
  assert.deepEqual(marked.labels,combo.labels)
  assert.ok(stun.stunned)
  assert.deepEqual(done.labels,[])
  assert.equal(combo.labels[0],'×2 · −'+Math.round(marked.hp[0]-done.hp[0])+' HP')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[320,568],[740,320]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
