const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Hold the first background transfer. A visible monster must still get
// its own slot, a targetable marker and one retry for a failed texture.
async function run(){
  const browser=await launch()
  let unblockCamp,unblockBoss
  const campGate=new Promise(resolve=>unblockCamp=resolve)
  const bossGate=new Promise(resolve=>unblockBoss=resolve)
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
    const errors=[],models=[]
    let attempts=0
    p.on('pageerror',error=>errors.push(error.message))
    p.on('request',r=>{
      // The vision spirit independently requests the shared sprite rig.
      if(/\/(azure|crimson|bear|falcon|overlord|tyrant)\.json$/.test(r.url()))models.push(r.url().split('/').pop())
    })
    p.setDefaultTimeout(15000)
    await p.route('**/assets/azure.json',async route=>{
      await campGate
      await route.continue()
    })
    await p.route('**/assets/tyrant-toubu.png',async route=>{
      if(++attempts===1)return route.fulfill({status:503,body:'Unavailable'})
      await bossGate
      await route.continue()
    })
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('renderer.render(scene,camera)',`
        window.posed=Array.from(models.keys()).filter(u=>u.buff)
        window.shown=models.get(window.boss)?.visible
        window.drawAt=game.time
        renderer.render(scene,camera)`)
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {riverTick}=await import('./river.js')
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=1
        window.boss=g.bosses.find(b=>b.buff==='tyrant')
        window.enterPit=()=>{
          g.time=241
          riverTick(g,boss,0)
          Object.assign(g.player,boss.spawn,{x:boss.spawn.x-4})
          g.input.camera={...boss.spawn}
        }
      }
      const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
      ctx.drawImage=function(image,...args){
        if(image.src?.endsWith('/notify-tyrant.png'))window.markedAt=game.time
        return draw.call(this,image,...args)
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.drawAt===1&&document.querySelector('#score b'))
    assert.deepEqual(models,[])
    const start=p.waitForRequest('**/assets/azure.json')
    await p.evaluate(()=>game.time=2)
    await start
    let textures=0
    const retry=p.waitForRequest(r=>r.url().endsWith('/tyrant-toubu.png')&&++textures===2)
    await p.evaluate(()=>enterPit())
    await retry
    await p.waitForFunction(()=>window.markedAt===241)
    assert.equal(attempts,2)
    assert.deepEqual(models,['azure.json','tyrant.json','tyrant.json'])
    const before=await p.evaluate(()=>[boss.hp,game.canFocus(boss),posed.includes(boss)])
    assert.ok(before[0]>0&&before[1]&&!before[2])
    unblockBoss()
    await p.waitForFunction(()=>window.shown)
    assert.deepEqual(await p.evaluate(()=>[boss.hp,game.canFocus(boss),posed.includes(boss)]),[before[0],true,true])
    unblockCamp()
    await p.waitForFunction(()=>[...game.camps,game.sprite,game.falcon,...game.bosses,game.storm].every(u=>posed.includes(u)))
    assert.equal(attempts,2)
    assert.deepEqual(errors,[])
    console.log('Live HUD before monsters, visible priority, failed texture retry, marker and full roster passed')
  }finally{
    unblockCamp()
    unblockBoss()
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
