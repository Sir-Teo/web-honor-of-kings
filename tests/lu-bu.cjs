const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/i.test(m.text()))errors.push(m.text())})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(11)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:55,y:50,hp:20000,max:20000})
          }
          if(!window.hold)tick.call(this,dt)
          if(window.pauseAt==='windup'&&this.player.halberdSlash?.at-this.time<.04)window.hold=true
          if(this.fx.some(f=>f.halberd===window.pauseAt&&this.time-f.start>.09))window.hold=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(()=>{
        window.pauseAt='windup'
        window.shown=name=>actor.parent.getObjectByName(name)?.visible
      })
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const rect=await p.locator('.spell.s0').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',48]]){
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
        }
        await p.waitForFunction(()=>game.input.preview&&game.input.shape?.kind==='sector')
        if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+'sector.jpg'})
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.mouse.move(770,360)
        await p.keyboard.down('q')
        await p.waitForFunction(()=>game.input.preview&&game.input.shape?.kind==='sector')
        await p.keyboard.up('q')
      }
      await p.waitForFunction(()=>window.hold&&actor.last==='Spell1')
      assert.ok(await p.evaluate(()=>game.heroes[5].hp===20000&&!game.player.enchant&&!shown('ms_CPmj_ljy_008')))
      assert.ok(await p.evaluate(()=>shown('daoguang_01')&&shown('daoguang_05')))
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'windup.jpg'})
      await p.evaluate(()=>{window.pauseAt='slash';window.hold=false})
      await p.waitForFunction(()=>game.player.enchant>game.time&&window.hold&&shown('ms_CPmj_ljy_008'))
      assert.ok(await p.evaluate(()=>shown('daoguang_01')&&shown('daoguang_05')))
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'slash.jpg'})
      await p.evaluate(()=>{window.pauseAt='soul';window.hold=false})
      await p.waitForFunction(()=>game.time>game.player.busy)
      if(hasTouch)await press('.spell.s1')
      else await p.keyboard.press('e')
      await p.waitForFunction(()=>window.hold&&shown('qiu_an')&&shown('ms_CPmj_lzq_101')&&shown('ms_CPmj_pxy_083'))
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'soul.jpg'})
      const current=await p.evaluate(()=>{
        const {shield,soulUntil,soulNext}=game.player
        return {shield,left:(soulUntil-game.time).toFixed(1),wait:(soulNext-game.time).toFixed(1)}
      })
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const details=await p.locator('.skillRows article small').allTextContents()
      const guide=await p.locator('.skillRows article p').allTextContents()
      assert.match(guide[1],/200° arc after 0\.67s/)
      assert.match(guide[2],/square ahead.*4\.1s shield/)
      assert.match(details[0],/HP per enchanted attack/)
      assert.match(details[1],/HP per enchanted hit/)
      assert.ok(details[2].includes(Math.round(current.shield)+' shield per soul · 15% slow'))
      assert.match(details[3],/\+150 defenses · \d+ HP per hero/)
      if(hasTouch)await press('.rankToggle[data-slot="1"]')
      else await p.keyboard.press('e')
      await p.waitForSelector('.liveRanks table')
      assert.match(await p.locator('.liveRanks tbody tr').last().innerText(),/shield per soul · 30% slow/)
      assert.ok(await p.locator('.abilityList').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'ranks.jpg'})
      const active=await stats(true)
      assert.equal(active.Souleater,Math.ceil(current.shield)+' shield · '+current.left+'s')
      assert.equal(active['Next conversion'],'Up to '+Math.round(current.shield/8)+' HP in '+current.wait+'s')
      await p.evaluate(()=>{window.pauseAt='sweep';window.hold=false})
      await p.waitForFunction(()=>game.time>game.player.busy)
      assert.ok(await p.evaluate(()=>!shown('daoguang_01')&&!shown('daoguang_05')))
      if(hasTouch)await press('.spell.s2')
      else await p.keyboard.press('r')
      await p.waitForFunction(()=>game.player.halberd&&game.time-game.player.halberdStart>.8&&shown('xuanzeyuanhuan_van_01fx')&&actor.parent.getObjectByName('ms_CPmj_lzq_101').position.y>2&&actor.parent.getObjectByName('qiu_an').position.y>2)
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'flight.jpg'})
      await p.waitForFunction(()=>game.player.arena&&game.heroes[5].launchedUntil>game.time)
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'arena.jpg'})
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Defenses +150'))
      await p.evaluate(()=>game.player.shield=0)
      await p.waitForFunction(()=>!shown('qiu_an')&&!shown('ms_CPmj_lzq_101'))
      await p.waitForFunction(()=>actor.last==='Spell3_2'&&shown('1231_LvBu_Mid004')&&!shown('xuanzeyuanhuan_van_01fx'))
      await p.waitForFunction(()=>window.hold&&shown('sweep_daoguang_01'))
      assert.ok(await p.evaluate(()=>['01','05'].every(suffix=>{
        const pair=actor.parent.getObjectsByProperty('name','sweep_daoguang_'+suffix).filter(m=>m.visible)
        return pair.length===2&&Math.abs(pair[1].parent.rotation.y-pair[0].parent.rotation.y-Math.PI)<1e-6&&
          pair[0].material.map!==pair[1].material.map&&!pair[0].material.map.offset.equals(pair[1].material.map.offset)
      })))
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'sweep.jpg'})
      await p.evaluate(()=>{window.hold=false;window.pauseAt='done'})
      await p.waitForFunction(()=>actor.last==='Idle'&&!shown('sweep_daoguang_05'))
      async function stats(paused=false){
        if(!paused)await press('#pause')
        await press('.pauseMenu nav button:nth-child(2)')
        const values=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.pauseMenu dl dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
        if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+(paused?'souls':'stats')+'.jpg'})
        await press('#resume')
        return values
      }
      const inside=await stats()
      assert.equal(inside.Souleater,undefined)
      assert.equal(inside['Next conversion'],undefined)
      assert.equal(inside['Tremble, Mortals'],'+150 defenses')
      assert.match(inside['Enchanted halberd'],/True damage/)
      await p.evaluate(()=>{game.player.x=game.player.arena.center.x-8})
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Outside ring'))
      const outside=await stats()
      assert.equal(outside['Tremble, Mortals'],undefined)
      for(const key of ['Physical defense','Magic defense'])assert.equal(inside[key]-outside[key],150)
      await p.evaluate(()=>game.time=game.player.arena.until)
      await p.waitForFunction(()=>!game.player.arena&&!shown('1231_LvBu_Mid004')&&!shown('ms_CPmj_lzq_101'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Lu Bu sector, shield, leap, launch and arena expiry OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
