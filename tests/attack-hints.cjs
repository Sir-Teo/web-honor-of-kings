// Run the real battle controls with half-tick samples of the 60 Hz APK clip.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[844,390],[320,568]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(12000)
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            window.turret=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
            window.place=distance=>Object.assign(p,{x:turret.x-distance,y:turret.y})
            place(9)
            window.advance=n=>frame(last+n*1000/tickRate)
            const target=g.auxiliaryTarget.bind(g)
            window.scans=0
            g.auxiliaryTarget=(...args)=>{scans++;return target(...args)}
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wang Zhaojun")')
      await press('.confirm button')
      await page.waitForFunction(()=>!!window.advance)
      const step=n=>page.evaluate(n=>{
        const b=document.querySelector('#attackTower'),s=b.querySelector('.attackLight')
        const observer=new MutationObserver(()=>{})
        observer.observe(b,{attributes:true,childList:true,subtree:true})
        const before=scans
        advance(n)
        const count=observer.takeRecords().length
        observer.disconnect()
        const style=getComputedStyle(s),rect=b.getBoundingClientRect()
        const center=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
        return {hot:b.classList.contains('empowered'),visible:style.display!=='none',
          layers:[...s.children].map(el=>Number(el.style.opacity)),
          image:style.backgroundImage,size:style.backgroundSize,count,scans:scans-before,
          hit:center?.closest('button')===b,width:rect.width,angle:s.querySelector('.spin')?.style.transform,
          shot:game.shots.some(x=>x.u===game.player&&x.v===turret),time:game.time}
      },n)
      const idle=await step(1)
      assert.equal(idle.hot,false)
      assert.deepEqual(idle.layers,[])
      await page.evaluate(()=>{place(4)})
      const start=await step(1)
      assert.ok(start.hot&&start.visible&&start.hit)
      assert.equal(start.width,idle.width)
      assert.match(start.image,/attack-light.png/)
      assert.match(start.size,/92\.42\d*% 93\.93\d*%/)
      assert.deepEqual(start.layers,[0,0,0,0])
      const half=await step(.5)
      assert.equal(half.time,start.time)
      assert.equal(half.scans,0)
      assert.deepEqual(half.layers,[.1057,0,0,.1095])
      const lit=await step(5.5)
      assert.deepEqual(lit.layers,[.981,.4761,.4673,.9055])
      assert.match(lit.angle,/rotate\(-97\.5/)
      assert.equal((await step(0)).count,0)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/tower-hint-'+width+'.jpg'})
      if(touch)await press('#pause')
      else await page.keyboard.press('Escape')
      const frozen=await step(6)
      assert.deepEqual(frozen.layers,lit.layers)
      assert.equal(frozen.time,lit.time)
      await press('#resume')
      if(touch)await press('#attackTower')
      else await page.keyboard.press('c')
      const sent=await step(1)
      assert.ok(sent.shot&&sent.hot)
      assert.notDeepEqual(sent.layers,start.layers)
      for(let i=0;i<4;i++)await step(7)
      const last=await step(.5)
      assert.deepEqual(last.layers,[0,.0646,.0643,0])
      const steady=await step(.5)
      assert.ok(steady.hot&&steady.visible)
      assert.deepEqual(steady.layers,[0,0,0,0])
      assert.equal((await step(2)).count,0)
      await page.evaluate(()=>{turret.invulnerable=game.time+2})
      assert.equal((await step(1)).hot,false)
      await page.evaluate(()=>{turret.invulnerable=0})
      assert.ok((await step(1)).hot)
      assert.deepEqual((await step(6)).layers,lit.layers)
      await page.evaluate(()=>{place(9)})
      assert.equal((await step(1)).hot,false)
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.evaluate(()=>{place(4)})
      const reduced=await step(1)
      assert.ok(reduced.hot&&reduced.visible)
      assert.deepEqual((await step(6)).layers,[0,0,0,0])
      for(const key of ['advanced','lastHitHints']){
        await page.evaluate(k=>game.settings[k]=false,key)
        assert.equal((await step(0)).hot,false)
        await page.evaluate(k=>game.settings[k]=true,key)
        assert.ok((await step(0)).hot)
      }
      await page.evaluate(()=>{turret.hp=0})
      assert.equal((await step(1)).hot,false)
      assert.deepEqual(errors,[])
      console.log(width,height,'Targeting, highlight timing, hit area, pause, range, reduced motion and settings passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
