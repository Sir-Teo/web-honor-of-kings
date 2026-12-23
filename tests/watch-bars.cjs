// Move a teammate through the portions of a fight covered by the camera
// and respawn panel. Check the actual painted HP targets and combat labels.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    })
    await page.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function clearBars(){','$&window.boxes=targets;window.labels=[]')
      await route.fulfill({response,body})
    })
    await page.route('**/combat-text.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('if(!box)continue','$&;window.labels.push(box)')
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {battleProjection}=await import('./battle-projection.js')
      const {combatNumber}=await import('./combat-text.js')
      window.hit=combatNumber
      window.project=battleProjection
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=180
        Object.assign(g.player,{x:50,y:50,gold:3000})
        Object.assign(g.heroes[1],{x:50,y:50})
      }
    })
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.game?.time>0)
    await page.evaluate(()=>{
      game.hurt(game.heroes[5],game.player,1e6)
      game.player.deadUntil=game.time+180
    })
    await page.tap('#watchNext')
    await page.waitForSelector('#spectate[data-mode=manual]')
    await page.evaluate(()=>game.time+=5)
    for(const [width,height] of [[390,320],[740,320],[320,568],[844,390],[320,260],[390,844]]){
      await page.setViewportSize({width,height})
      const result=await page.evaluate(async()=>{
        const frame=()=>new Promise(requestAnimationFrame)
        const delay=async()=>{for(let n=0;n<5;n++)await frame()}
        const w=innerWidth,h=innerHeight,s=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
        const projection=project(w,h,s,!!document.querySelector('[data-layer=ground]'))
        const hero=game.heroes[2],issues=[]
        const rect=id=>document.getElementById(id).getBoundingClientRect()
        const overlap=(r,b)=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&
          Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1
        let count=0,hits=0
        for(const crowded of [false,true]){
          for(const [i,u] of game.heroes.entries())if(i>=3){
            Object.assign(u,crowded?{x:48+(i-4)*1.5,y:52-i%4*1.8,revealed:500}:{x:10,y:10})
          }
          game.scoreMessage=crowded?{text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:500}:null
          await delay()
          const camera=rect('watchNext'),panel=rect('status')
          for(const r of [camera,panel])for(const fx of [.15,.5,.85])for(const fy of [.2,.6,.95]){
            const x=r.x+fx*r.width,y=Math.min(h-2,r.y+fy*r.height+s*2.55+8)
            const offset=projection.offset(x,y)
            Object.assign(hero,{x:50+offset.x,y:50+offset.y})
            game.fx.length=0
            hit(game,hero,432,'physical')
            game.time+=.21
            await frame()
            const b=boxes.find(b=>b.u===hero)
            if(!b)throw Error('Missing teammate bar')
            count++
            if(b.left<0||b.right>w||b.top<0||b.bottom>h)issues.push('off screen')
            if(overlap(b,camera)||overlap(b,panel))issues.push('bar behind controls')
            for(const {x,y,width,height} of labels){
              hits++
              const box={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2}
              if(overlap(box,camera)||overlap(box,panel)||overlap(box,rect('scoreMessage')))issues.push('covered damage')
            }
          }
        }
        return {issues,count,hits}
      })
      assert.deepEqual(result.issues,[],width+'x'+height)
      assert.equal(result.count,36)
      assert.ok(result.hits>0)
      console.log(width,height,result.count,'spectator positions and',result.hits,'damage labels clear')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
