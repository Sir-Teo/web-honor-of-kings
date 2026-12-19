const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,team] of [[1280,720,1],[320,568,0],[740,320,1]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=sel=>width<1000?p.tap(sel):p.click(sel)
      p.setDefaultTimeout(8000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async team=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=300
          const killer=this.heroes.find(h=>h.team!==team)
          for(const v of this.heroes.filter(h=>h.team===team))this.hurt(killer,v,1e6)
        }
      },team)
      await press('.confirm button')
      await p.waitForSelector('.defeatNotice')
      assert.equal(await p.textContent('#announcement strong'),'Penta Kill')
      await p.evaluate(()=>game.time+=1.7)
      await p.waitForSelector('.aceNotice')
      await p.waitForTimeout(300)
      const banner=p.locator('.aceNotice')
      assert.equal(await banner.locator('img').count(),5)
      assert.match(await banner.innerText(),team?/Enemy team down/:/Allied team down/)
      assert.equal(await banner.locator('time').textContent(),'20s')
      assert.ok(await banner.evaluate(el=>{
        const a=el.getBoundingClientRect(),b=el.querySelector('small').getBoundingClientRect()
        const controls=['#score','#status','#mini','#quick','#pause','#allies']
        return b.left>=0&&b.right<=innerWidth&&controls.every(s=>{
          const c=document.querySelector(s).getBoundingClientRect()
          return !c.height||c.left>=a.right||c.right<=a.left||c.top>=b.bottom||c.bottom<=a.top
        })
      }),width+' overlapping Ace')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ace'+width+'.jpg'})
      await p.evaluate(()=>{window.notice=document.querySelector('.aceNotice');game.time++})
      await p.waitForFunction(()=>notice.querySelector('time').textContent==='19s')
      assert.ok(await p.evaluate(()=>notice.isConnected))
      await p.evaluate(()=>game.time+=1.2)
      await p.waitForSelector('#announcement:empty',{state:'attached'})
      await press('#score')
      await press('[data-panel="3"]')
      assert.match(await p.locator('.combat-log li').first().innerText(),team?/Ace · Red team down/:/Ace · Blue team down/)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Penta Kill, Ace countdown and combat report OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
