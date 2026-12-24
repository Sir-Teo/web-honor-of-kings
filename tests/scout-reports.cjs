const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {observeMovement}=await import('./bot-combat.js')
        const {observeScouting}=await import('./scout-reports.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=80
          Object.assign(this.player,{x:48,y:50})
          const enemy=this.heroes[5]
          window.sight=(n,x,y,visible)=>{
            Object.assign(enemy,{x,y,revealed:visible?500:0,hiddenUntil:visible?0:500})
            for(let i=0;i<n;i++){
              this.time+=1/30
              observeMovement(this,1/30)
              observeScouting(this)
            }
          }
          sight(25,50,50,true)
          sight(18,80,10,false)
        }
      })
      await press('.confirm button')
      const button=p.locator('#castReport')
      async function check(icon,pattern){
        await p.waitForSelector('#castReport img[src$="signal-'+icon+'.png"]')
        await button.evaluate(b=>Promise.all([...b.querySelectorAll('img')].map(i=>i.decode())))
        assert.match(await button.getAttribute('aria-label'),pattern)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/scout-'+icon+width+'.jpg'})
        assert.deepEqual(await button.evaluate(b=>{
          const r=b.getBoundingClientRect(),errors=[]
          if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)errors.push('bounds')
          if(b.scrollWidth>b.clientWidth)errors.push('overflow')
          for(const el of document.querySelectorAll('#battleControls button,#score,#mini,#stick,#directSignals')){
            if(el===b||getComputedStyle(el).visibility==='hidden')continue
            const q=el.getBoundingClientRect()
            if(q.width&&q.height&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top)
              errors.push(el.id||el.className)
          }
          return errors
        }),[],String(width))
      }
      await check('missing',/missing from Mid Lane/)
      if(!hasTouch){
        const r=await button.boundingBox()
        await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
        await p.mouse.down()
        await p.evaluate(()=>sight(1,50,50,true))
        await button.waitFor({state:'hidden'})
        await p.mouse.up()
        assert.equal(await p.evaluate(()=>!!game.signalReport),false)
        await p.evaluate(()=>{sight(460,50,50,true);sight(17,72,11,false)})
        await check('missing',/missing from Mid Lane/)
      }
      const send=async()=>{
        if(hasTouch)await press('#castReport')
        else await p.keyboard.press('Shift+Enter')
        await button.waitFor({state:'hidden'})
      }
      await send()
      const marker=()=>p.evaluate(()=>{
        const {x,y,label}=game.signalReport
        return [x,y,label]
      })
      const first=await marker()
      assert.deepEqual(first.slice(0,2),[50,50])
      assert.match(first[2],/missing from Mid Lane/)
      await p.evaluate(()=>sight(32,80,10,false))
      if(hasTouch){
        await press('#shareSkill')
        await press('[data-radio-tab=history]')
      }else{
        await p.keyboard.press('Enter')
        await p.keyboard.press('ArrowRight')
      }
      assert.ok((await p.innerText('.radioHistory')).includes(first[2]))
      if(hasTouch)await press('.radioClose')
      else await p.keyboard.press('Escape')
      await p.evaluate(()=>sight(36,27.91,47.63,true))
      await check('invade',/in our Azure jungle/)
      await send()
      assert.deepEqual((await marker()).slice(0,2),[27.91,47.63])
      await p.evaluate(()=>{sight(450,44,43,true);sight(17,80,10,false)})
      await check('brush',/last seen in brush/)
      await send()
      assert.deepEqual((await marker()).slice(0,2),[44,43])
      assert.deepEqual(errors,[])
      console.log('Scouting reports passed',width,height)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
