const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const prefix=process.env.BOW_CAPTURE
async function run(){
  const browser=await launch()
  try{
    for(const touch of [true,false]){
      const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch})
      page.setDefaultTimeout(12000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      const choose=key=>press('[data-vote='+key+']')
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{considerSurrender,advanceVote}=await import('./surrender.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(window.game)return
          tick.call(this,dt)
          window.game=this
          this.score=[1,17]
          this.time=425
          this.message='';this.until=0
          const enemy=this.heroes.find(u=>u.team===1)
          for(const tier of [3,2,1])this.hurt(enemy,this.defenses.find(d=>!d.team&&d.lane===1&&d.tier===tier),1e7)
          window.elapse=t=>{game.time+=t;advanceVote(game)}
          window.again=()=>considerSurrender(game,0)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#vote.question')
      const sizes=touch?[[844,390],[466,260],[466,300],[466,320],[568,320],[740,320],[320,568],[390,844],[768,1024]]:[[1280,720],[960,540]]
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(130)
        if(prefix)await page.screenshot({path:prefix+'question'+width+'.jpg'})
        const violations=await page.evaluate(()=>{
          const v=document.getElementById('vote'),r=v.getBoundingClientRect()
          const errors=[]
          if(v.scrollWidth>v.clientWidth+1||r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)errors.push('bounds')
          for(const b of v.querySelectorAll('button:not([hidden])')){
            const box=b.getBoundingClientRect()
            if(box.width<34||box.height<34||document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)!==b)errors.push(b.dataset.vote)
          }
          if(navigator.maxTouchPoints&&!document.querySelector('#directSignals button').getClientRects().length)errors.push('signals hidden')
          for(const id of ['mini','pause','allies','score','quick','quickAlt','shop','attack','recall','recovery','shareSkill','directSignals']){
            const box=document.getElementById(id)?.getBoundingClientRect()
            if(box?.width&&r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top)errors.push(id)
          }
          return errors
        })
        assert.deepEqual(violations,[],String(width)+' '+violations)
      }
      if(touch)await choose('rally')
      else await page.keyboard.press('Shift+p')
      await page.waitForSelector('#scoreMessage:has-text("Keep fighting")')
      assert.deepEqual(await page.evaluate(()=>game.vote.ballots),[true])
      if(touch){
        await choose('more')
        await page.waitForSelector('[data-vote=auto]')
        await page.emulateMedia({reducedMotion:'reduce'})
        await page.waitForFunction(()=>document.querySelector('#vote').getAnimations({subtree:true}).length===0)
        await choose('more')
        await choose('more')
        if(prefix)await page.screenshot({path:prefix+'options.jpg'})
        assert.ok(await page.locator('[data-vote=auto]').evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1))
        await page.emulateMedia({reducedMotion:'no-preference'})
        await page.setViewportSize({width:320,height:568})
        await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
      }
      await page.evaluate(touch=>{
        const node=document.querySelector('#vote')
        window.questionBounds=node.getBoundingClientRect()
        function freeze(e){
          if(!touch&&e.key.toLowerCase()!=='n')return
          window.removeEventListener(e.type,freeze)
          for(const a of node.getAnimations({subtree:true})){a.pause();a.currentTime=0}
        }
        window.addEventListener(touch?'click':'keydown',freeze)
      },touch)
      if(touch)await choose('auto')
      else await page.keyboard.press('Shift+n')
      const delta=await page.evaluate(()=>{
        const r=document.querySelector('.voteFrame').getBoundingClientRect()
        return Math.max(...['left','top','width','height'].map(k=>Math.abs(r[k]-questionBounds[k])))
      })
      if(prefix)await page.screenshot({path:prefix+'collapse'+touch+'.jpg'})
      assert.ok(delta<1,'panel jumped '+delta+'px on response')
      if(touch)assert.ok(await page.evaluate(()=>document.querySelector('#scoreMessage').getBoundingClientRect().top>=questionBounds.bottom))
      assert.equal(await page.locator('.voteChoices[inert]').count(),1)
      await page.evaluate(()=>document.querySelector('#vote').getAnimations({subtree:true}).forEach(a=>a.play()))
      await page.waitForSelector('.voteChoices',{state:'hidden'})
      await page.waitForSelector('#vote:has-text("Declined")')
      assert.deepEqual(await page.evaluate(()=>game.vote.ballots),[true,false])
      assert.equal(await page.evaluate(()=>!!game.autoRejectVote),touch)
      await page.evaluate(()=>elapse(6))
      await page.waitForSelector('#vote:has-text("Vote failed")')
      await page.evaluate(()=>elapse(122))
      await page.waitForSelector('#vote',{state:'hidden'})
      await page.evaluate(()=>again())
      if(touch){
        await page.waitForSelector('#vote:has-text("Declined")')
        assert.equal(await page.evaluate(()=>game.settings.autoReject),false)
        assert.deepEqual(await page.evaluate(()=>game.vote.ballots),[true,false])
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
        await page.locator('.liveSettings [name=autoReject]').check()
        assert.ok(await page.evaluate(()=>game.settings.autoReject&&JSON.parse(localStorage.getItem('hok.preferences')).autoReject))
        await press('#resume')
      }else{
        await page.waitForSelector('#vote.question')
        await page.evaluate(()=>elapse(6))
        await page.keyboard.press('Shift+y')
        await page.waitForSelector('#lobby')
        assert.match(await page.innerText('.results header'),/Surrender/)
      }
      assert.deepEqual(errors,[])
      console.log(touch?'touch':'keyboard','vote after a high-ground loss, rally, voting controls and next proposal passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
