const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const [width,height]=webgl?[844,390]:[740,320]
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      reducedMotion:webgl?'no-preference':'reduce'})
    p.setDefaultTimeout(webgl?55000:18000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/game.js',async route=>{
      const response=await route.fetch()
      const teams=[[112,110,174,166,118],[167,152,153,105,142]]
      const body=(await response.text()).replace('matchTeams(pick,pool)',
        JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
      await route.fulfill({response,body})
    })
    await require('./flight-fixture.js').serveFlightFixture(p)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Luban No.7")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {lateFlight}=await import('./flight-fixture.js')
      const {supportAim}=await import('./support-aim.js')
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=80
        g.bot=g.defend=g.playerActions=()=>{}
        g.wave=Infinity
        g.settings.leadAim=true
        const u=g.player,v=window.rider=g.heroes[5]
        Object.assign(u,{x:48,y:52,level:4,ranks:[1,1,1]})
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
        if(!g.cast(u,2,{x:1,y:0}))throw Error('Air Support')
        step(12)
        // Place the rider under the centered caption, crossing the
        // scan center just as the next bomb fixes its destination.
        const {center}=supportAim(g,new Set())
        const d=32*10/30,r=Math.hypot(center.x-v.spawn.x,center.y-v.spawn.y)
        Object.assign(v,{x:center.x+(center.x-v.spawn.x)*d/r,y:center.y+(center.y-v.spawn.y)*d/r,revealed:99,recall:85})
        lateFlight(v,g.time,10)
        step(3)
      }
    })
    await p.tap('.confirm button')
    const caption=p.locator('#status>span')
    const capture=async phase=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+phase+'-'+width+'.jpg'})
    }
    await p.waitForFunction(()=>document.querySelector('.spell.s2')?.getAttribute('aria-description')?.includes('Wukong'))
    await p.waitForFunction(()=>document.querySelector('#status>span')?.getBoundingClientRect().left>innerWidth*.475)
    const box=await caption.boundingBox()
    assert.equal(await caption.innerText(),'Scan 2/19 · 1 eligible')
    assert.ok(box.x+box.width<width*.75&&box.y>height*.55&&box.y+box.height<height*.69)
    await capture('scan-clear')
    await p.evaluate(()=>step(8))
    await p.waitForFunction(()=>{
      const text=document.querySelector('#status>span'),r=text.getBoundingClientRect()
      return text.innerText==='Scan 3/19 · 0 eligible'&&Math.abs(r.left+r.width/2-innerWidth/2)<1
    })
    await capture('scan-center')
    assert.ok(await p.evaluate(()=>{
      const hp=rider.hp
      step(21)
      return hp===rider.hp&&!!rider.nimbus
    }))
    assert.deepEqual(errors,[])
    console.log(width,height,'scan clears rider, recenters and preserves shell destination')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
