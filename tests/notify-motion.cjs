const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

// Drive the same simulation timestamps twice. The HUD must not continue
// animating while the game clock is paused behind a menu.
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {heroes}=await import('./heroes.js')
      const {announcement}=await import('./announcements.js')
      const main=document.querySelector('main')
      main.className='battle'
      main.innerHTML='<div id="announcement"></div>'
      const el=main.firstChild
      window.mount=(quality='standard')=>{
        const g=new Match(heroes.find(h=>h.id===153),{quality})
        const draw=announcement(el,g)
        const victim=g.heroes[5]
        victim.shield=0
        for(const ally of g.heroes.slice(1,5))g.hurt(ally,victim,100)
        g.hurt(g.player,victim,1e6)
        window.game=g
        window.render=frame=>{
          g.time=frame/30
          draw()
          const root=el.querySelector('.defeatNotice')
          if(!root)return el.textContent
          const css=(s,part)=>getComputedStyle(root.querySelector(s),part)
          const slash=css('.victimHead','::after')
          const matrix=new DOMMatrixReadOnly(slash.transform)
          const name=css('.killerName')
          return {opacity:+getComputedStyle(root).opacity,assists:root.querySelector('.assistHeads')?+css('.assistHeads').opacity:null,
            killer:+name.opacity,victim:+css('.victimName').opacity,
            x:new DOMMatrixReadOnly(name.transform).m41,
            scale:Math.hypot(matrix.c,matrix.d),slash:+slash.opacity,
            label:root.querySelector('strong').textContent}
        }
      }
      mount()
    })
    const pose=i=>p.evaluate(n=>render(n),i)
    const early=await pose(3)
    assert.equal(early.opacity,.648)
    assert.equal(early.killer,0)
    assert.equal(early.slash,0)
    assert.equal(early.assists,.216)
    const names=await pose(10)
    assert.ok(names.x<0&&names.killer>.55&&names.killer<.57)
    assert.equal(names.assists,1)
    await p.waitForTimeout(150)
    assert.deepEqual(await pose(10),names)
    assert.equal((await pose(17)).slash,0)
    const slash=await pose(22)
    assert.equal(slash.slash,1)
    assert.ok(Math.abs(slash.scale-1.1)<.0001)
    assert.equal(slash.x,0)
    assert.equal((await pose(23)).victim,1)
    await p.waitForFunction(()=>[...document.querySelectorAll('#announcement img')].every(img=>img.naturalWidth))
    for(const [width,height] of [[1280,720],[320,568],[568,320],[390,844]]){
      await p.setViewportSize({width,height})
      const geometry=await p.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect()
        const parent=box('.defeatNotice'),left=box('.sourceHead'),right=box('.victimHead')
        const a=box('.killerName'),b=box('.victimName'),heads=box('.assistHeads')
        return {ring:left.width/parent.width,offset:(right.x-left.x)/parent.width,ok:left.left>=0&&right.right<=innerWidth+1&&
          a.left>=0&&a.right<heads.left&&heads.right<b.left&&b.right<=innerWidth}
      })
      assert.ok(geometry.ok&&Math.abs(geometry.ring-62/568)<.001&&Math.abs(geometry.offset-396/568)<.001,JSON.stringify(geometry))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'notice-'+width+'.jpg'})
    }
    assert.equal((await pose(55)).opacity,.5)
    const leaving=await pose(58)
    assert.ok(leaving.killer>leaving.victim&&leaving.x<0)
    await p.evaluate(()=>game.hurt(game.player,game.heroes[6],1e6))
    const next=await pose(58)
    assert.equal(next.label,'Double Kill')
    assert.equal(next.assists,null)
    assert.equal(next.opacity,0)
    assert.equal(next.slash,0)
    assert.equal(await pose(119),'')
    await p.evaluate(()=>mount('eco'))
    assert.equal((await pose(1)).opacity,1)
    assert.equal((await pose(1)).slash,1)
    await p.evaluate(()=>mount())
    await pose(3)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
    const steady=await pose(3)
    assert.equal(steady.opacity,1)
    assert.equal(steady.slash,1)
    assert.equal(steady.killer,1)
    assert.deepEqual(await pose(59),steady)
    assert.equal(await pose(60),'')
    assert.deepEqual(errors,[])
    console.log('APK kill banner timing, pause, names, four assists, replacement, Eco and reduced motion OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
