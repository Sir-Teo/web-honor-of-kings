const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[844,390],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(11000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/items-'+name+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {purchase,indexOf}=await import('./equipment.js')
        const {useActive}=await import('./active-items.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=1210
          const hero=this.player,foe=this.heroes[5]
          Object.assign(hero,{x:50,y:50,gold:30000,common:'flash'})
          Object.assign(foe,{x:54,y:50,gold:30000,exposed:1500,roamClock:this.time})
          for(const id of [1242,1127,1227,1112,1311,1114]){
            if(!purchase(foe,indexOf(id)))throw Error('Could not equip '+id)
          }
          if(!purchase(hero,indexOf(1239))||!purchase(hero,indexOf(1724)))throw Error('Player build')
          this.roaming[hero.team].ready=this.time+30
          if(!useActive(this,foe))throw Error('Failed to use Moon Goddess')
          this.time+=2
          window.lethal=()=>this.hurt(hero,foe,1e6,false,true)
        }
      })
      await press('.confirm button')
      const cast=p.locator('#castReport')
      await cast.waitFor()
      assert.match(await cast.getAttribute('aria-label'),/used Moon Goddess/)
      await cast.evaluate(b=>Promise.all([...b.querySelectorAll('img')].map(i=>i.decode())))
      await capture('ping')
      assert.ok(await cast.evaluate(b=>b.scrollWidth<=b.clientWidth+1))
      const ping=()=>touch?press('#castReport'):p.keyboard.press('Shift+Enter')
      await ping()
      await p.waitForSelector('#scoreMessage img[data-icon="1242"]')
      assert.ok(await p.evaluate(()=>game.moonReports.get(game.heroes[5])===1285))
      await p.evaluate(()=>{game.time+=1;lethal()})
      await p.waitForSelector('#castReport[aria-label$="used Destiny"]')
      await ping()
      await p.waitForSelector('#scoreMessage img[data-icon="1127"]')
      await p.evaluate(()=>game.time++)
      await p.waitForSelector('#castReport[aria-label$="used Ardent Dominion"]')
      assert.ok(await cast.evaluate(b=>b.scrollWidth<=b.clientWidth+1))
      const checkMessage=async()=>{
        await p.waitForSelector('#scoreMessage:not([hidden])')
        assert.deepEqual(await p.evaluate(()=>{
          const r=document.querySelector('#scoreMessage').getBoundingClientRect()
          const conflicts=[]
          for(const button of document.querySelectorAll('#moon,#roam,#recall,#recovery,#common,#stick,#combat button')){
            const b=button.getBoundingClientRect()
            if(b.width&&b.height&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)
              conflicts.push(button.id||button.className)
          }
          return conflicts
        }),[],width+'×'+height+' report overlaps controls')
      }
      await checkMessage()
      await capture('ardent')
      await ping()
      await p.waitForSelector('#scoreMessage img[data-icon="1227"]')
      await checkMessage()
      await capture('reported')
      if(width===568){
        // Toolbar, home indicator and camera cutouts leave a narrow gap
        // between Rescue and the first skill for a long report.
        const original=await p.evaluate(()=>{
          const text=game.scoreMessage.text
          game.scoreMessage.text='Enemy Wang Zhaojun used Ardent Dominion'
          return text
        })
        const insets=await p.addStyleTag({content:':root{--safe-insets:0px 60px 21px;--safe-width:448px;--safe-height:261px}'})
        await p.setViewportSize({width,height:282})
        await p.waitForSelector('#battleControls.compactScore')
        await p.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent===game.scoreMessage.text)
        await checkMessage()
        await capture('cutouts')
        await insets.evaluate(el=>el.remove())
        await p.setViewportSize({width,height})
        await p.evaluate(text=>game.scoreMessage.text=text,original)
        await p.waitForSelector('#battleControls:not(.portraitRow)')
      }
      assert.ok(await p.evaluate(()=>game.manaShieldReports.get(game.heroes[5])===1303))
      await p.keyboard.down('Tab')
      await p.waitForSelector('#liveScore:visible')
      const timers='#liveScore section:nth-of-type(2) .liveHero:first-of-type .liveSlots i b'
      assert.deepEqual((await p.locator(timers).allTextContents()).slice(0,3),['~71','~119','~89'])
      await capture('live')
      await p.keyboard.up('Tab')
      await p.waitForSelector('#liveScore',{state:'hidden'})
      await press('#score')
      const gear=p.locator('.board [data-player="5"] .gearTimer')
      await gear.first().scrollIntoViewIfNeeded()
      assert.deepEqual(await gear.allTextContents(),['~71s','~119s','~89s'])
      assert.ok(await gear.first().evaluate(el=>{
        const row=el.closest('[data-player]').getBoundingClientRect()
        return [...el.parentElement.children].every(c=>{
          const box=c.getBoundingClientRect()
          return box.top>=row.top&&box.bottom<=row.bottom+1
        })
      }))
      await capture('overview')
      await press('.board [data-player="5"] .gear img[data-slot="1"]')
      assert.equal(await p.innerText('.gearInfo h3'),'Destiny')
      await press('.heroReport [aria-label="Close hero report"]')
      await press('#scoreSignals')
      const target=p.locator('[data-sender="5"] .pingGear [data-ping=curtain]')
      await target.scrollIntoViewIfNeeded()
      assert.equal(await target.innerText(),'~119')
      assert.equal(await p.innerText('[data-sender="5"] [data-ping=manaShield]'),'~89')
      await capture('signals')
      await press('[data-sender="5"] [data-ping=curtain]')
      await p.waitForFunction(()=>!game.curtainReports.has(game.heroes[5]))
      assert.ok(await p.evaluate(()=>game.moonReports.has(game.heroes[5])))
      assert.ok(await p.evaluate(()=>game.manaShieldReports.has(game.heroes[5])))
      await p.evaluate(()=>game.time++)
      for(const [key,text] of [['n','Moonguard · Ready'],['y','Rescue · 24s']]){
        if(touch){
          await press('#shareSkill')
          await p.waitForSelector('[data-share='+key+']')
          await capture('share')
          await press('[data-share='+key+']')
        }else{
          await p.keyboard.press('Enter')
          await p.keyboard.press(key)
        }
        await p.waitForFunction(text=>game.scoreMessage.text.endsWith(text),text)
        assert.ok(await p.evaluate(()=>!game.player.moonReady&&game.roaming[0].ready===1240))
        await p.evaluate(()=>game.time++)
      }
      if(!touch){
        // An upgrade can replace the active skill while chat has capture.
        const chat=await p.locator('#shareSkill').boundingBox(),active=await p.locator('#moon').boundingBox()
        await p.mouse.move(chat.x+chat.width/2,chat.y+chat.height/2)
        await p.mouse.down()
        await p.mouse.move(active.x+active.width/2,active.y+active.height/2)
        await p.waitForSelector('[data-share=n].selected')
        const count=await p.evaluate(async()=>{
          const {purchase,indexOf}=await import('./equipment.js')
          game.player.roamClock=game.time
          if(!purchase(game.player,indexOf(1242)))throw Error('Upgrade failed')
          return game.teamMessages.length
        })
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent.includes('cancel'))
        await p.mouse.up()
        assert.equal(await p.evaluate(()=>game.teamMessages.length),count)
        assert.ok(await p.evaluate(()=>!game.player.moonReady))
      }
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Item reports',width,height,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
