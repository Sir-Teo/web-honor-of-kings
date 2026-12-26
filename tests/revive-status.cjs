const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:width===320?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(webgl?50000:20000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const shot=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/return-status-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
  }
  const read=async text=>{
    const label=page.locator('#status > span')
    await page.waitForFunction(text=>document.querySelector('#status > span').textContent===text,text)
    const box=await label.boundingBox()
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify(box))
    const covered=await label.evaluate(el=>{
      const a=el.getBoundingClientRect()
      return [...document.querySelectorAll('#common,#recall,#recovery,#attack,#shop,#mini,#pause,#score')].filter(other=>{
        const b=other.getBoundingClientRect()
        return b.width&&b.left<a.right&&a.left<b.right&&b.top<a.bottom&&a.top<b.bottom
      }).map(el=>el.id)
    })
    assert.deepEqual(covered,[])
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Arthur")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {purchase,indexOf}=await import('./equipment.js')
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this,p=g.player
        g.wave=Infinity;g.bot=g.defend=()=>{};g.time=91;g.until=0
        g.settings.autoAttack=g.settings.autoBuy=false
        Object.assign(p,{x:50,y:50,gold:3000})
        if(!purchase(p,indexOf(1337)))throw Error('Missing revival item')
        Object.assign(g.heroes[1],{x:48,y:50})
        Object.assign(g.heroes[5],{x:52,y:50})
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
        window.defeat=()=>g.hurt(g.heroes[5],p,1e6,false,true)
        defeat()
        step(27)
      }
    })
    await press('.confirm button')
    await page.waitForSelector('.reviving #status span[data-risk]')
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    const revival='Reviving here in 1.1s\n+2,000 HP'
    await read(revival+' · 1 visible enemy')
    if(touch)assert.ok(await page.isHidden('#stick'))
    assert.ok(await page.isHidden('#spawnRoute')&&await page.isHidden('#deathRecap'))
    await shot('revive')
    await page.evaluate(()=>Object.assign(game.heroes[5],{hiddenUntil:110,revealed:0,exposed:0}))
    await read(revival)
    assert.equal(await page.getAttribute('#status > span','data-risk'),null)
    await page.evaluate(()=>{Object.assign(game.heroes[1],game.heroes[1].spawn);step(32)})
    await read('Reviving here in 0.1s\n+2,000 HP · In fog')
    await page.evaluate(()=>step(1))
    await page.waitForSelector('.reviving',{state:'detached'})
    assert.ok(await page.evaluate(()=>game.player.hp>0&&!game.player.sanctuary))
    if(touch)assert.ok(await page.isVisible('#stick'))
    await page.evaluate(()=>{
      defeat()
      game.time=game.player.deadUntil-1.5
    })
    await page.waitForSelector('#deathRecap')
    await read('Respawn in 1.5s')
    await shot('spawn')
    await press('#deathRecap')
    await page.waitForSelector('.liveRecap')
    assert.equal(await page.innerText('.liveRecap header span'),'Respawn in 1.5s')
    await page.evaluate(()=>step(15))
    await read('Respawn in 1.0s')
    assert.equal(await page.innerText('.liveRecap header span'),'Respawn in 1.0s')
    await press('.liveRecap button[aria-label=Close]')
    await press('#spawnRoute')
    const timer='[data-map-tab=route] time'
    await page.waitForSelector(timer)
    assert.equal(await page.innerText(timer),'1.0s')
    await page.evaluate(()=>step(29))
    await page.waitForFunction(s=>document.querySelector(s).textContent==='0.1s',timer)
    await page.evaluate(()=>step(1))
    await page.waitForSelector('#signalMap',{state:'hidden'})
    await page.waitForSelector('.respawning',{state:'detached'})
    assert.ok(await page.evaluate(()=>game.player.hp>0&&!document.querySelector('#status').style.getPropertyValue('--remaining')))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','in-place revival, vision, respawn timer, recap and route clock passed')
  }finally{await page.close()}
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
