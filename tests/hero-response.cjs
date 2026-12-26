const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[320,568,true],[740,320,true],[1280,720,false]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      page.setDefaultTimeout(18000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      async function call(type,key){
        await page.waitForSelector('#shareSkill:not(.cooling)')
        if(touch)await press('#shareSkill')
        else await page.keyboard.press('Enter')
        await page.waitForSelector('.battleChat:visible')
        if(touch)await press('[data-order="'+type+'"]')
        else await page.keyboard.press(key)
        await page.waitForSelector('.battleChat:visible',{state:'hidden'})
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await page.evaluate(async()=>{
        const {Match,dist}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const [p,a,b,c,d]=g.heroes
          g.time=60
          g.wave=Infinity
          g.settings.autoBuy=false
          // Use open ground along mid lane. The closest ally is falling back.
          for(const [i,u] of [p,a,b,c,d].entries()){
            const x=[50,49,43,41,38][i]
            Object.assign(u,{x,y:100-x,speed:4,level:4,ranks:[1,2,1],nextShop:100})
          }
          a.retreat=true
          a.hp=a.max*.1
          Object.assign(window,{b,c,d,step:n=>{while(n-->0)tick.call(g,1/30)},
            gap:()=>dist(p,b),names:()=>[...g.call.responders.keys()].map(u=>u.hero.name)})
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>!!window.g)
      await call('protect','1')
      const reply=page.locator('#scoreMessage b')
      const [one,two,three]=await page.evaluate(()=>[b,c,d].map(u=>u.hero.name))
      assert.deepEqual(await page.evaluate(()=>names()),[one,two])
      await page.waitForFunction(text=>document.querySelector('#scoreMessage b').textContent===text,one+' ~2s · '+two+' ~3s')
      await page.waitForSelector('#allies button[data-signal=gather]')
      assert.equal(await page.locator('#allies button[data-signal=gather]').count(),2)
      const start=await page.evaluate(()=>gap())
      await page.evaluate(()=>step(31))
      assert.ok(await page.evaluate(()=>gap())<start-3)
      await page.waitForFunction(text=>document.querySelector('#scoreMessage b').textContent===text,one+' ~1s · '+two+' ~2s')
      const box=await reply.boundingBox()
      assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify(box))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/backup-'+width+'.png'})
      // A responder who must fall back is replaced without a new message.
      await page.evaluate(()=>{c.hp=c.max*.1;step(1)})
      await page.waitForFunction(name=>document.querySelector('#scoreMessage b').textContent.includes(name),three)
      assert.deepEqual(await page.evaluate(()=>names()),[one,three])
      assert.equal(await page.evaluate(()=>g.teamMessages.length),1)
      const turning=await page.evaluate(()=>gap())
      await call('retreat','2')
      await page.waitForSelector('#scoreMessage',{state:'hidden'})
      assert.equal(await page.evaluate(()=>g.call.type),'retreat')
      await page.evaluate(()=>step(18))
      assert.ok(await page.evaluate(()=>gap())>turning+1)
      assert.equal(await page.locator('#allies button[data-signal=gather]').count(),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'backup, moving ETA, replacement, badges and retreat passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
