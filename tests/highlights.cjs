const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[740,320],[844,390],[390,844]]){
      const hasTouch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(5000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(async()=>{
        const {scoreboard}=await import('./match-ui.js')
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {snapshot,restoreReport}=await import('./history.js')
        const dialog=document.createElement('dialog')
        document.body.appendChild(dialog)
        const g=new Match(heroes[0]),u=g.player
        scoreboard(dialog,g,{})
        if(dialog.querySelector('.toggleHighlights'))throw Error('live medals')
        for(const v of g.heroes.slice(5)){
          g.time++
          g.hurt(u,v,1e6)
        }
        for(const d of g.defenses.filter(t=>t.team&&t.lane===1).reverse())g.hurt(u,d,1e6)
        g.hurt(u,g.bases[1],1e6)
        g.heroes[2].assists=5
        g.heroes[3].taken=3456
        g.heroes[6].damage=300
        g.heroes[8].gold=13566
        g.heroes[9].assists=7
        u.bag=[0,1,2,3,4,5]
        window.historyReport=()=>scoreboard(dialog,restoreReport(JSON.parse(JSON.stringify(snapshot(g)))),{back:()=>{}})
        scoreboard(dialog,g,{reveal:true})
        const animate=Element.prototype.animate
        window.motion=[]
        Element.prototype.animate=function(...args){
          const a=animate.apply(this,args)
          if(this.closest('.medalHighlight,.noMedals')){
            motion.push(a)
            a.pause();a.currentTime=0
          }
          return a
        }
      })
      const key=k=>page.keyboard.press(k)
      const toggle='.board:first-child .toggleHighlights'
      if(hasTouch)await press(toggle)
      else{
        await key('ArrowDown')
        await key('h')
        assert.equal(await page.locator('.you:focus').count(),1)
      }
      assert.equal(await page.locator('.toggleHighlights:text-is("Equipment")').count(),2)
      assert.match(await page.innerText('.you .medalLabel'),/Penta Kill\s*00:05/)
      const motion=await page.evaluate(()=>window.motion.filter(a=>a.effect.target.closest('.you')).map(a=>[
        a.effect.target.tagName,a.effect.getKeyframes().length,Math.round(a.effect.getTiming().duration)
      ]))
      assert.deepEqual(motion,[['SPAN',18,283],['SPAN',18,283],['IMG',18,283],['IMG',18,283]])
      const start=await page.evaluate(()=>{
        const poses=[...document.querySelectorAll('.you .medalIcons img')].map(el=>{
          const style=getComputedStyle(el),m=new DOMMatrix(style.transform)
          return [m.a,m.e/parseFloat(style.width),m.f/parseFloat(style.height)]
        })
        motion.forEach(a=>a.play())
        return poses
      })
      for(const [i,[scale,x,y]] of start.entries()){
        assert.ok(Math.abs(scale-1.71588)<.001)
        assert.ok(Math.abs(x-(i?1:-1)*13.281/34)<.01)
        assert.ok(Math.abs(y-17.182/34)<.01)
      }
      await page.evaluate(()=>Promise.all(motion.map(a=>a.finished)))
      await page.waitForFunction(()=>[...document.querySelectorAll('.medalHighlight img')].every(i=>i.naturalWidth))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/highlights-'+width+'.jpg'})
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.board,.board header,.board [data-player],.medalHighlight')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className))
      assert.deepEqual(overflow,[],String(width)+' overflow '+overflow)
      if(hasTouch)await press('.you .medalHighlight')
      else await key('Enter')
      await page.waitForSelector('.heroReport .matchAwards')
      assert.match(await page.innerText('.matchAwards'),/Penta Kill\s*00:05/)
      await press('.heroReport [aria-label="Close hero report"]')
      await press('.board:last-child .toggleHighlights')
      assert.equal(await page.locator('.medalHighlight').count(),0)
      assert.equal(await page.locator('.you .gear img:visible').count(),6)
      await press('[data-panel="1"]')
      await key('h')
      assert.equal(await page.locator('.toggleHighlights').count(),0)
      await page.evaluate(()=>{motion.length=0;historyReport()})
      await press(toggle)
      const history=await page.evaluate(()=>{
        const group=document.querySelector('.you .medalIcons')
        const transform=new DOMMatrix(getComputedStyle(group).transform)
        const icon=group.querySelector('img')
        return {
          scale:transform.a,shift:transform.e/parseFloat(getComputedStyle(icon).width),
          child:getComputedStyle(icon).transform,empty:getComputedStyle(document.querySelector('.noMedals')).opacity
        }
      })
      assert.ok(Math.abs(history.scale-1.3977)<.001,JSON.stringify(history))
      assert.ok(Math.abs(history.shift+19.6/34)<.01,JSON.stringify(history))
      assert.equal(history.child,'none')
      assert.equal(history.empty,'0')
      await press(toggle)
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.evaluate(()=>{motion.length=0})
      await press(toggle)
      assert.match(await page.innerText('.you .medalLabel'),/Penta Kill\s*00:05/)
      assert.equal(await page.evaluate(()=>motion.length),0)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'result highlights and history passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
