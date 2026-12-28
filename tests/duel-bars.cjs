const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    })
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('const y=b.compact?.y??b.y',
        '$&;if(u.hero)(window.plates??=new Map()).set(u,b)')
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Hou Yi")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        g.time=60
        Object.assign(g.settings,{tapHealthBars:true,portraits:false,autoAttack:false})
        Object.assign(g.player,{x:50,y:50})
        window.foe=g.heroes[5]
        Object.assign(foe,{x:54,y:50,hp:foe.max*.08,exposed:90})
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.foe&&window.plates&&plates.has(foe))
    await p.waitForSelector('.loading',{state:'detached'})
    await p.waitForFunction(()=>plates.get(foe)?.rightLevel)
    const pos=await p.evaluate(()=>{
      const {y,rightLevel,bounds}=plates.get(foe)
      return {y,rightLevel,bounds,player:plates.get(g.player).bounds}
    })
    assert.ok(pos.rightLevel&&pos.bounds.left>pos.player.right)
    const {left,k}=pos.rightLevel
    const badge=()=>p.touchscreen.tap(left+212*k,pos.y+13*k)
    await badge()
    await p.waitForFunction(()=>g.lockedHero()===foe)
    await p.waitForFunction(()=>plates.get(foe).selection)
    assert.deepEqual(await p.evaluate(()=>plates.get(foe).rightLevel),pos.rightLevel)
    await badge()
    await p.waitForFunction(()=>!g.lockedHero())
    console.log("Enemy HP, badge lock and second-tap release passed at 320 × 568")
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
