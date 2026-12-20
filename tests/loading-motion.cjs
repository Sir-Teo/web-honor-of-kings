const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {loadingScreen}=await import('./loading.js')
      const {loading}=await import('./match-ui.js')
      const {Match}=await import('./game.js')
      const {heroes}=await import('./heroes.js')
      const main=document.querySelector('main')
      main.className='battle'
      window.mount=(quality='standard',id=153)=>{
        window.abort?.abort()
        const g=new Match(heroes.find(h=>h.id===id))
        main.innerHTML=loading(g)
        window.abort=new AbortController()
        window.form=main.firstElementChild
        window.dispose=loadingScreen(form,g,{quality},abort.signal)
        window.animations=()=>form.getAnimations({subtree:true})
      }
    })
    for(const [width,height] of [[1280,720],[320,568],[740,320]]){
      await p.setViewportSize({width,height})
      const frames=await p.evaluate(()=>{
        mount()
        function pose(el,frame,rate){
          const animation=el.getAnimations()[0]
          animation.pause()
          animation.currentTime=frame*1000/rate
          const css=getComputedStyle(el)
          const dy=new DOMMatrixReadOnly(css.transform==='none'?undefined:css.transform).m42
          return [dy*312/el.getBoundingClientRect().height,+css.opacity]
        }
        const [blue,red]=form.querySelectorAll('.lineup')
        return [pose(blue,22,60),pose(red,22,60),pose(form.querySelector('.vsMark'),23,30),
                pose(blue,30,60),pose(red,30,60)]
      })
      for(const [i,[y,a]] of [[-73.117,.450],[92.088,.450],[0,.5],[0,1],[0,1]].entries()){
        assert.ok(Math.abs(frames[i][0]-y)<.05,JSON.stringify(frames))
        assert.ok(Math.abs(frames[i][1]-a)<.001,JSON.stringify(frames))
      }
      await p.evaluate(()=>{
        document.querySelector('.loadingHint').click()
        for(const anim of heroHint.getAnimations({subtree:true})){
          anim.pause()
          anim.currentTime=100
        }
      })
      const matrices=await p.evaluate(()=>[...heroHint.children].map(node=>{
        const m=new DOMMatrixReadOnly(getComputedStyle(node).transform)
        return [m.a,m.d]
      }))
      assert.ok(Math.abs(matrices[0][0]-.65971)<.0001&&Math.abs(matrices[1][1]-.66965)<.0001)
      assert.equal(await p.locator('.hintIcons button').count(),5)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>animations().length===0)
      await p.locator('.hintIcons button').nth(3).click()
      assert.match(await p.textContent('.hintText b'),/Shadow/)
      await p.locator('.loadingHint').last().click()
      assert.equal(await p.evaluate(()=>animations().length),0)
      assert.ok(await p.evaluate(()=>!heroHint.hidden))
      await p.emulateMedia({reducedMotion:'no-preference'})
      assert.equal(await p.evaluate(()=>{
        mount('eco')
        document.querySelector('.loadingHint').click()
        return animations().length
      }),0)
      assert.ok(await p.evaluate(()=>{
        mount()
        document.querySelector('.loadingHint').click()
        abort.abort()
        return heroHint.hidden&&animations().length===0
      }))
      console.log(width,height,'APK card positions, VS opacity, hint scale, Eco and motion cancellation passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
