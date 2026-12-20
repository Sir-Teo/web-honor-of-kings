const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const sizes=touch?[[320,568],[390,844],[568,320],[844,390]]:[[960,540],[1280,720]]
      const p=await browser.newPage({hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(6500)
      await p.clock.install()
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
        const reset=BanPick.prototype.resetPositions
        BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
        const {Match}=await import('./game.js'),{snapshot}=await import('./history.js')
        const games=[0,1].map(team=>{
          const g=new Match(heroes.find(h=>h.id===166))
          g.time=300
          g.winner=team
          return snapshot(g,Date.now())
        })
        localStorage.setItem('hok.history.v1',JSON.stringify(games))
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const open=()=>touch?press('.selectChatOpen'):p.keyboard.press('j')
      const close=()=>touch?press('.chatBar button'):p.keyboard.press('Escape')
      const quick='[data-chat-tab=quick]',history='[data-chat-tab=history]'
      const choose=text=>press('.selectionQuick button:has-text("'+text+'")')
      async function fit(name){
        for(const [width,height] of sizes){
          await p.setViewportSize({width,height})
          await p.evaluate(()=>document.fonts.ready)
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          const bad=await p.evaluate(()=>{
            const visible=[...document.querySelectorAll('.selectionLeft button,.browse,.heroTools button,.bpBar h1,#bpSide,#bpTurn,.selectionChat,.selectionChat button,.selectionChat input,.selectionHistory,.selectionQuick')].filter(b=>b.offsetWidth)
            return visible.filter(b=>{
              const r=b.getBoundingClientRect()
              if(b.scrollWidth>b.clientWidth+1||r.left<-.2||r.right>innerWidth+.2)return true
              if(b.closest('.selectionQuick,.selectionHistory'))return false
              if(r.top<-.2||r.bottom>innerHeight+.2)return true
              if(!b.closest('dialog')&&!document.querySelector('dialog[open]')&&b.matches('button')){
                const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
                return !b.contains(hit)
              }
              return false
            }).map(b=>[b.className||b.id,b.clientWidth,b.scrollWidth])
          })
          assert.deepEqual(bad,[],width+' '+name+' '+JSON.stringify(bad))
          if(name==='history')assert.ok(await p.evaluate(()=>{
            const end=document.querySelector('.selectionLog li:last-child').getBoundingClientRect()
            return end.bottom<=document.querySelector('.selectionHistory').getBoundingClientRect().bottom+1
          }),width+' latest message')
          if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'chat-'+name+width+'.jpg'})
        }
      }
      await press('#play')
      await p.waitForSelector('.draft .selectChatOpen')
      await fit('normal')
      await open()
      await fit('quick')
      assert.match(await p.textContent('.selectionQuick'),/Arthur · 1 win in 2 matches/)
      await choose('take')
      assert.equal(await p.locator('.selectionLog li').count(),5)
      assert.ok((await p.textContent('.selectionLog')).includes((await p.textContent('#lanePick')).split(' ▾')[0]))
      await press(quick)
      await choose('use')
      assert.equal(await p.locator('.selectionLog li').count(),10)
      const spells=await p.locator('.draftSpell').evaluateAll(badges=>badges.map(b=>b.style.backgroundImage.match(/common-([^.]+)/)[1]))
      const replies=await p.locator('.selectionLog li:nth-child(n+6) img').evaluateAll(imgs=>imgs.map(i=>i.src.match(/common-([^.]+)/)[1]))
      assert.deepEqual(replies,spells)
      const text='j/iQWE <img src=x> '+('a'.repeat(80))
      await p.fill('.selectionChat input',text)
      if(touch)await press('.selectionChat [type=submit]')
      else await p.keyboard.press('Enter')
      assert.equal(await p.textContent('.selectionLog li:last-child span'),text)
      assert.equal(await p.locator('img[src=x]').count(),0)
      await fit('history')
      if(touch){
        // Simulate a landscape software keyboard that pans the visual
        // viewport while leaving the layout viewport unchanged.
        const bounds=await p.evaluate(()=>{
          const v=visualViewport
          Object.defineProperty(v,'height',{value:154,configurable:true})
          Object.defineProperty(v,'offsetTop',{value:50,configurable:true})
          v.dispatchEvent(new Event('resize'))
          const rects=['.chatTabs','.chatBar button','.selectionChat input','.selectionChat [type=submit]'].map(q=>{
            const r=document.querySelector(q).getBoundingClientRect()
            return r.top>=50&&r.bottom<=204&&r.width>0&&r.height>0
          })
          delete v.height
          delete v.offsetTop
          v.dispatchEvent(new Event('resize'))
          return rects
        })
        assert.deepEqual(bounds,[true,true,true,true])
      }
      await close()
      await open()
      await press(history)
      assert.equal(await p.textContent('.selectionLog li:last-child span'),text)
      await press(quick)
      await choose('want to play')
      await p.waitForSelector('.selectionBubble')
      await press('.back')
      await press('#banPick')
      await fit('draft')
      await open()
      await press(history)
      assert.equal(await p.locator('.selectionLog li:not(.chatEmpty)').count(),0)
      await press(quick)
      await choose('Ask for pick')
      assert.equal(await p.getAttribute('#bpHelp','aria-pressed'),'true')
      await press('#bpConfirm')
      await press('[data-hero="153"]')
      await open()
      await press(quick)
      await choose('Ask to ban')
      await open()
      await press(quick)
      await fit('requests')
      if(touch){
        await press(history)
        await fit('review')
        await press('.selectionLog .chatHelp')
      }else await choose('Help ban')
      assert.equal(await p.textContent('#bpConfirm'),'Help ban')
      await press('#bpConfirm')
      await p.waitForSelector('.banPick[data-phase=pick]')
      await open()
      await press(history)
      const thread=await p.textContent('.selectionLog')
      assert.match(thread,/Please pick Arthur/)
      assert.match(thread,/Please ban Gao Changgong/)
      assert.match(thread,/AlliesBanned/)
      assert.equal(await p.locator('.selectionLog .chatHelp:has-text("Help ban")').count(),0)
      assert.ok(!thread.includes(text))
      await close()
      await press('#bpExit')
      await press('#banPick')
      await press('[data-side="0"] [data-seat="0"]')
      await press('#bpConfirm')
      await press('[data-hero="169"]')
      await press('#bpConfirm')
      await open()
      await press(history)
      await press('.selectionLog .chatHelp:has-text("Help pick")')
      assert.equal(await p.textContent('#bpConfirm'),'Help pick')
      const offer=await p.textContent('#bpChoice b')
      await press('#bpConfirm')
      await open()
      await press(history)
      assert.ok((await p.textContent('.selectionLog')).includes('Locked in '+offer))
      assert.equal(await p.locator('.selectionLog .chatHelp:has-text("Help pick")').count(),0)
      await close()
      await press('#bpExit')
      await press('#banPick')
      await press('#bpConfirm')
      await open()
      await press(quick)
      assert.match(await p.textContent('.selectionTime'),/^\d+s$/)
      await p.fill('.selectionChat input','Still here')
      await p.clock.fastForward(21000)
      assert.equal(await p.getAttribute('.banPick','data-phase'),'pick')
      assert.equal(await p.inputValue('.selectionChat input'),'Still here')
      assert.doesNotMatch(await p.textContent('.selectionQuick'),/Help ban/)
      await close()
      await press('#bpExit')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(touch?'Touch':'Desktop','5v5 selection chat, messages, requests and live timeout passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
