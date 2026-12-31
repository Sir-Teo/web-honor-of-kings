const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1366,768,false],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.addInitScript(()=>{
        const animate=Element.prototype.animate
        window.lobbyClips=[]
        Element.prototype.animate=function(...args){
          const a=animate.apply(this,args)
          if(this.closest('.lobby')){a.pause();window.lobbyClips.push(a)}
          return a
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.waitForSelector('.launchSweep i')
      const at=ms=>p.evaluate(ms=>{
        for(const anim of lobbyClips)if(anim.playState==='paused')anim.currentTime=ms
        const el=s=>document.querySelector(s)
        const rect=s=>el(s).getBoundingClientRect()
        const width=rect('.launchSweep').width
        return {
          y:rect('.profile span').y,nav:rect('nav span').y,opacity:+getComputedStyle(el('#play')).opacity,
          position:(rect('.launchSweep i').left-rect('.launchSweep').left)/width,
          buttons:['.profile','#solo','#play','#heroes'].map(s=>{
            const r=rect(s)
            return [r.left,r.top,el(s).contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))]
          })
        }
      },ms)
      const petals=()=>p.locator('.lobbySky[aria-hidden=true] i').count()
      assert.equal(await petals(),18)
      const first=await at(0),last=await at(400)
      assert.equal(first.opacity,0)
      assert.equal(last.opacity,1)
      assert.ok(first.y<last.y&&first.nav>last.nav)
      assert.deepEqual(first.buttons,last.buttons)
      assert.ok(first.buttons.every(([, ,hit])=>hit))
      assert.ok(last.position<0)
      const middle=await at(1500)
      assert.ok(middle.position>0&&middle.position<.5)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/launch-'+width+'.jpg'})
      assert.ok((await at(3500)).position>.98)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForSelector('.launchSweep',{state:'hidden'})
      assert.equal(await petals(),0)
      assert.ok(await p.evaluate(()=>lobbyClips.every(a=>a.playState==='idle')))
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForSelector('.launchSweep',{state:'visible'})
      await press('#settings')
      await p.selectOption('[name=quality]','eco')
      await press('.settings .gold')
      assert.ok(await p.isHidden('.launchSweep'))
      assert.equal(await petals(),0)
      await press('#settings')
      await p.selectOption('[name=quality]','standard')
      await press('.settings .gold')
      await p.waitForSelector('.launchSweep',{state:'visible'})
      assert.equal(await petals(),18)
      await press('#solo')
      await p.waitForSelector('.draft')
      assert.ok(await p.evaluate(()=>lobbyClips.every(a=>a.playState==='idle')))
      assert.deepEqual(errors,[])
      console.log(width,height,'lobby motion, stable buttons, reduction and cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
