const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[320,568,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>touch?p.tap(s):p.click(s)
      const tab=()=>touch?press('[data-radio-tab=objectives]'):p.keyboard.press('ArrowUp')
      const open=async()=>{
        if(touch)await press('#shareSkill')
        else await p.keyboard.press('Enter')
        await tab()
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.updateCall=(await import('./signals.js')).trackCall
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=14
          g.wave=31
          window.camp=g.camps[0]
          window.j=g.heroes.find(u=>u.team===g.player.team&&u.common==='smite')
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.g)
      await open()
      const list=p.locator('.radioObjectives')
      await list.waitFor()
      assert.equal(await list.textContent(),'Next rally in 1s')
      await p.evaluate(()=>g.time=15)
      await list.locator('button').first().waitFor()
      assert.equal(await list.locator('button').count(),5)
      if(width>=844)assert.ok(await list.evaluate(el=>el.clientHeight>=el.scrollHeight),'Five opening calls fit without scrolling')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/orders-start'+width+'.jpg'})
      if(touch)await press('.radioObjectives [data-buff=azure]:nth-child(2)')
      else await p.keyboard.press('2')
      assert.ok(await p.evaluate(()=>g.call?.objective===camp&&g.call.spawnAt===30))
      await p.evaluate(()=>{
        g.time=260
        g.wave=281
        g.call=null
        g.golem(camp,0)
        Object.assign(j,camp.spawn)
        window.helpers=g.heroes.filter(u=>u.team===g.player.team&&u!==g.player&&u!==j)
        for(const [i,u] of helpers.entries())Object.assign(u,{x:camp.x+i+1,y:camp.y})
        Object.assign(g.player,camp.spawn)
        camp.hp=1150
        g.bosses[0].hp=8000
        g.bosses[1].hp=3500
        g.falcon.hp=g.falcon.max
        g.falcon.revealed=300
        g.sprite.hp=g.sprite.max
        g.sprite.revealed=300
      })
      await open()
      const row=list.locator('[data-buff=azure]')
      await row.waitFor()
      await list.evaluate(box=>Promise.all([...box.querySelectorAll('img')].map(img=>img.decode())))
      assert.match(await row.textContent(),/1,150 HP · Smite lethal/)
      assert.ok(await list.evaluate(box=>[box,...box.querySelectorAll('button,span,small')].every(el=>el.scrollWidth<=el.clientWidth+1)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/orders-live'+width+'.jpg'})
      await p.evaluate(()=>{camp.hp=4000;j.commonReady=g.time+3})
      await p.waitForFunction(()=>document.querySelector('.radioObjectives').textContent.includes('4,000 HP · Smite 3s'))
      await p.evaluate(()=>camp.returning=true)
      await p.waitForFunction(()=>document.querySelector('.radioObjectives [data-buff=azure]').disabled)
      await p.evaluate(()=>camp.returning=false)
      assert.equal(await row.getAttribute('aria-keyshortcuts'),'5')
      await p.keyboard.press('5')
      assert.ok(await p.evaluate(()=>!g.call))
      await tab()
      await press('.radioObjectives [data-buff=azure]')
      assert.ok(await p.evaluate(()=>g.call?.objective===camp&&g.call.type==='attack'))
      await p.waitForSelector('#allies [data-icon=smite-cooldown]')
      assert.match(await p.getAttribute('#allies [data-icon=guard]','aria-label'),/Guarding the objective/)
      await p.evaluate(()=>{j.commonReady=g.time;updateCall(g)})
      await p.waitForSelector('#allies [data-icon=smite]')
      assert.match(await p.getAttribute('#allies [data-icon=smite]','aria-label'),/Smite · Ready/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/objective-team'+width+'.jpg'})
      await p.evaluate(()=>{j.retreat=true;updateCall(g)})
      await p.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent.startsWith('Assigned · '))
      assert.equal(await p.locator('#allies [data-icon=smite]').count(),0)
      assert.equal(await p.locator('#allies [data-signal=attack]').count(),2)
      await p.evaluate(()=>{for(const u of helpers)u.retreat=true;updateCall(g)})
      await p.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent==='No allies available')
      assert.equal(await p.locator('#allies [data-signal]').count(),0)
      await p.evaluate(()=>{g.time+=2;g.call=null;for(const u of [j,...helpers])u.retreat=false})
      await press('#score')
      await press('[data-panel="2"]')
      // Keep the same pit button pressed across a phase change. The live
      // report reuses the slot while updating the name, art and handler.
      const pit=p.locator('[data-rally="0"]')
      await pit.evaluate(b=>{
        b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))
        g.bosses=[g.storm]
        g.time+=1
        g.storm.spawn=g.pits[0]
        g.storm.hp=g.storm.max
      })
      await p.waitForFunction(()=>document.querySelector('[data-rally="0"]')?.ariaLabel?.includes('Tempest Dragon'))
      await pit.evaluate(b=>b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})))
      assert.ok(await p.evaluate(()=>!g.call))
      const button=p.locator('[data-rally=camp-0]')
      await button.evaluate(b=>{camp.returning=true;b.click()})
      assert.ok(await p.evaluate(()=>!g.call))
      await p.evaluate(()=>camp.returning=false)
      await press('[data-rally=camp-0]')
      assert.ok(await p.evaluate(()=>g.call?.objective===camp))
      assert.deepEqual(errors,[])
      console.log(width,height,'objective chat, Smite, stale rows and scoreboard passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
