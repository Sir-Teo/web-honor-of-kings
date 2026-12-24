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
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=85
          Object.assign(this.player,{x:50,y:50})
          const enemy=this.heroes[5]
          Object.assign(enemy,{x:54,y:50,level:4,common:'flash',exposed:95})
          this.useCommon(enemy,{x:-1,y:0})
          this.time+=1.25
          window.secondCast=()=>{
            const other=this.heroes[6]
            Object.assign(other,{x:52,y:51,common:'heal',exposed:95})
            this.useCommon(other)
          }
        }
      })
      await press('.confirm button')
      const button=p.locator('#castReport')
      await button.waitFor()
      await button.evaluate(b=>Promise.all([...b.querySelectorAll('img')].map(i=>i.decode())))
      assert.match(await button.getAttribute('aria-label'),/Report .* used Flash/)
      assert.equal(await p.evaluate(()=>!!game.scoreMessage||!!game.spellReports),false)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cast'+width+'.jpg'})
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
      if(hasTouch)await press('#castReport')
      else{
        const rect=await button.boundingBox()
        await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
        await p.mouse.down()
        await p.evaluate(()=>secondCast())
        await p.waitForTimeout(200)
        await p.mouse.up()
      }
      await button.waitFor({state:'hidden'})
      assert.deepEqual(await p.evaluate(()=>[game.spellReports.get(game.heroes[5]),game.teamMessages.length,
        game.focusCall.target===game.heroes[5],game.scoreMessage.icon]),[205,1,true,'flash'])
      await p.evaluate(()=>{if(!game.heroes[6].commonReady)secondCast();game.time+=1})
      await button.waitFor()
      assert.match(await button.getAttribute('aria-label'),/used Heal/)
      if(hasTouch){
        await p.evaluate(()=>game.time+=3)
        await button.waitFor({state:'hidden'})
        assert.equal(await p.evaluate(()=>game.teamMessages.length),1)
      }else{
        await p.keyboard.press('Shift+Enter')
        await button.waitFor({state:'hidden'})
        assert.equal(await p.evaluate(()=>game.scoreMessage.icon),'heal')
        assert.ok(await p.locator('#shareLayer').isHidden())
      }
      assert.deepEqual(errors,[])
      console.log('Cast report passed',width,height)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
