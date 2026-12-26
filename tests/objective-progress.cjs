const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/objective-progress-'+state+'-'+width+'.png'})
  }
  const active=p.locator('#status > span[data-walk="active"]')
  const ended=p.locator('#status > span[data-walk="ended"]')
  const pending=p.locator('#scoreMessage[data-walk]')
  async function walk(index){
    await press('#score')
    await press('[data-panel="2"]')
    const selector='[data-pit="'+index+'"] [data-walk="'+index+'"]'
    const eta=(await p.innerText(selector)).match(/~\d+s/)[0]
    await press(selector)
    await p.waitForSelector('dialog[open]',{state:'hidden'})
    return eta
  }
  async function readout(label,name,eta){
    await label.waitFor()
    const text=await label.innerText()
    assert.ok(text.includes(name)&&text.includes(eta),text)
    assert.ok(await label.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
    }),'route status within viewport')
  }
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    // Leave the HUD and commands running against a stationary simulation.
    // Advance real ticks at spawn, defeat, and expiry of the public banner.
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.settings.battleGuide=false
        window.step=()=>tick.call(g,1/30)
        window.at=t=>{g.time=t-1/30;step()}
        window.take=index=>{
          g.hurt(g.heroes[5],g.bosses[index],1e6,false,true)
          step()
        }
        at(216)
        g.until=0
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.game?.time===216)
    const early=await walk(0)
    await readout(active,'Overlord',early)
    assert.match(await active.innerText(),/Spawns in 24s/)
    if(width===320)assert.equal(await active.innerText(),'Overlord · '+early+' away\nSpawns in 24s')
    await capture('active')
    await p.evaluate(()=>at(217))
    await active.filter({hasText:'Spawns in 23s'}).waitFor()
    if(touch)await press('#routeStop')
    else await p.keyboard.press('x')
    await p.waitForFunction(()=>!game.input.order&&!document.querySelector('#status > span[data-walk]'))

    await p.evaluate(()=>{at(245);game.until=0})
    const live=await walk(0)
    await readout(active,'Overlord',live)
    await p.evaluate(()=>game.notice('Retreat!'))
    await p.waitForFunction(()=>document.querySelector('#status > span').textContent==='Retreat!')
    assert.ok(await p.evaluate(()=>!!game.input.order))
    await p.evaluate(()=>{game.until=0})
    await readout(active,'Overlord',live)
    await p.evaluate(()=>take(0))
    await p.waitForSelector('#announcement .objective')
    await p.waitForFunction(()=>!game.input.order)
    assert.equal(await active.count(),0)
    assert.equal(await ended.count(),0,'the public boss announcement takes priority')
    await p.evaluate(()=>at(game.time+2))
    await ended.waitFor()
    assert.match(await ended.innerText(),/Overlord/)
    assert.match(await ended.innerText(),/stopped/i)
    await capture('ended')

    await p.evaluate(()=>{
      at(252)
      Object.assign(game.player,{x:50,y:50})
      game.hurt(game.heroes[5],game.player,1e6,false,true)
      at(257)
      game.until=0
    })
    await p.waitForSelector('#spawnRoute')
    const route=await walk(1)
    await readout(pending,'Tyrant',route)
    assert.equal(await pending.getAttribute('aria-live'),'off')
    await p.waitForSelector('#spawnRoute.planned')
    assert.match(await p.getAttribute('#spawnRoute','aria-label'),/Tyrant/)
    assert.match(await p.innerText('#status > span'),/Respawn in/)
    assert.ok(await p.evaluate(()=>!!game.input.respawnRoute&&!game.input.order))
    await capture('pending')
    await p.evaluate(()=>take(1))
    await p.waitForFunction(()=>!game.input.respawnRoute&&!document.querySelector('#spawnRoute.planned'))
    assert.doesNotMatch(await p.getAttribute('#spawnRoute','aria-label'),/Tyrant/)
    await p.evaluate(()=>at(game.player.deadUntil))
    await p.waitForSelector('#spawnRoute',{state:'hidden'})
    assert.equal(await p.getAttribute('#scoreMessage','aria-live'),'polite')
    assert.ok(await p.evaluate(()=>game.player.hp&&!game.input.order&&!game.input.respawnRoute))
    assert.deepEqual(errors,[])
    console.log(width,height,'objective status, notice priority, Stop, defeat and canceled respawn route passed')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
