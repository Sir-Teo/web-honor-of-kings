const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,deviceScaleFactor:2})
    const errors=[]
    p.on('pageerror',error=>errors.push(error.message))
    p.setDefaultTimeout(12000)
    // Observe final draw positions, independently of the hit rectangles.
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function drawHealth(ctx,u,x,y,width,selection,smiteAim,hideName,cover){',
        '$& (window.drawnBars??=new Map()).set(u,{x,y:y+3,width})')
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Hou Yi")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.game){
          if(this.input.attack)this.playerActions(1/30)
          return
        }
        window.game=this
        this.time=100
        Object.assign(this.player,{x:50,y:50})
        for(const h of this.heroes.slice(5,7))Object.assign(h,{x:54,y:50})
        window.creep=Object.assign(this.add(1,'minion',{x:46,y:50},500,10,2),{skin:'warrior1'})
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.game&&window.drawnBars?.has(game.heroes[6]))
    const point=i=>p.evaluate(i=>drawnBars.get(i?game.heroes[i]:creep),i)
    const mouse=async i=>{
      const {x,y}=await point(i)
      await p.mouse.move(x,y)
      await p.waitForFunction(i=>game.input.hover===(i?game.heroes[i]:creep),i)
      return {x,y}
    }
    const a=await point(5),b=await point(6)
    assert.ok(Math.abs(a.y-b.y)>15)
    await p.touchscreen.tap(b.x,b.y)
    assert.ok(await p.isVisible('#stick'))
    assert.ok(await p.evaluate(()=>!game.input.order&&!game.input.hover&&!game.lockedTarget()))
    await mouse(6)
    await p.mouse.click(b.x,b.y,{button:'right'})
    await p.waitForFunction(()=>game.input.order?.target===game.heroes[6])
    await p.keyboard.press('x')
    await mouse(5)
    await p.keyboard.down('Shift')
    await p.mouse.click(a.x-a.width*.64,a.y) // Level badge, left of the HP strip.
    await p.keyboard.up('Shift')
    await p.waitForFunction(()=>game.lockedTarget()===game.heroes[5])
    await p.keyboard.press('x')
    await p.mouse.move(640,360)
    // Reach the same zoom cap when Chromium scales wheel input at 2x DPR.
    await p.mouse.wheel(0,-700)
    await p.waitForFunction(x=>drawnBars.get(game.heroes[5]).x>x+30,a.x)
    await mouse(6)
    await p.keyboard.press('Space')
    await p.waitForFunction(()=>game.player.lastStrike?.target===game.heroes[6])
    await p.setViewportSize({width:740,height:360})
    await p.waitForFunction(()=>drawnBars.get(creep).x<370)
    const m=await mouse(0)
    await p.mouse.click(m.x,m.y,{button:'right'})
    await p.waitForFunction(()=>game.input.order?.target===creep)
    await p.keyboard.press('x')
    await p.evaluate(()=>{creep.hp=0})
    await p.waitForFunction(()=>!game.input.hover)
    await p.mouse.click(m.x,m.y,{button:'right'})
    assert.ok(await p.evaluate(()=>!game.input.order?.target))
    await p.keyboard.press('Escape')
    await p.click('.pauseMenu nav button:last-child')
    assert.match(await p.innerText('.keyList'),/health bar/)
    assert.deepEqual(errors,[])
    console.log('Stacked enemy bars, touch, pursuit, lock, attack, zoom, resize and despawn passed')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
