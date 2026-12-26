const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

const toggles=['targetInfo','showFps','skillLabels','skillDecimals','avatarGold']
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[740,320],[320,568],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(width===320)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:50,y:50,ranks:[1,1,1]})
            // Keep passive shield regeneration out of the damage samples.
            window.foe=Object.assign(g.heroes.slice(5).find(u=>![117,152].includes(u.hero.id)),{x:55,y:50,revealed:100})
            window.advance=n=>frame(last+n*1000/30)
          }`)
        await route.fulfill({response,body})
      })
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/battle-info-'+name+'-'+width+'.png'})
      }
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
      const options=()=>press('button[aria-controls=optionsBattle]')
      const change=key=>press('[name='+key+']')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await options()
      for(const key of toggles)await change(key)
      assert.equal(await p.isVisible('.visionStrength'),false)
      await change('visionRange')
      await p.locator('[name=visionStrength]').press('Home')
      await p.locator('[name=monsterHealth]').press('Home')
      await p.locator('.infoTitle').evaluate(el=>el.scrollIntoView())
      await capture('options')
      await press('.settings .gold')
      const settings=await saved()
      assert.ok(toggles.every(k=>settings[k]))
      assert.equal(settings.visionStrength,30)
      assert.equal(settings.monsterHealth,'hide')
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await press('#commonPick')
      await press('[data-common=execute]')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      await p.evaluate(()=>{
        advance(3)
        game.lockHero(foe)
        foe.hp=1500
        foe.shield=250
        foe.shieldUntil=100
        foe.value=1234
        game.player.cd[1]=game.time+4.5
        advance(4)
      })
      const panel=p.locator('#targetInfo')
      const step=(n=4)=>p.evaluate(n=>advance(n),n)
      await panel.waitFor()
      await panel.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
      await capture('hud')
      assert.equal(await p.textContent('.spell.s1 span'),'4.4')
      assert.deepEqual(await p.locator('.spell .skillLabel').allTextContents(),['Speed','Area','Leap'])
      assert.equal(await p.locator('#allies .avatarGold').count(),4)
      assert.equal(await p.textContent('#portraits .avatarGold'),'1.2k')
      const visible=await panel.evaluate(async el=>{
        const {defense}=await import('./mitigation.js')
        const {basePower}=await import('./strikes.js')
        const rect=el.getBoundingClientRect()
        const obstacles=['#allies','#mini','#quick','#pause','#score','#portraits','#status>span','#frameRate']
        return {
          collisions:obstacles.filter(sel=>{
            const b=document.querySelector(sel).getBoundingClientRect()
            return b.width&&b.height&&rect.left<b.right&&rect.right>b.left&&rect.top<b.bottom&&rect.bottom>b.top
          }),
          hp:el.querySelector('.info-value').textContent==='1500/'+foe.max,
          hero:el.querySelector('.info-portrait img').alt===foe.hero.name,
          shield:el.querySelector('.info-health i:nth-child(2)').getBoundingClientRect().width>0,
          expected:[basePower(foe,game.time),defense(foe,game.time,false),foe.magic||0,defense(foe,game.time,true)].map(Math.round),
          stats:Array.from(el.querySelectorAll('.info-stat b'),n=>Number(n.textContent))
        }
      })
      assert.deepEqual(visible.collisions,[])
      assert.ok(visible.hp&&visible.hero&&visible.shield,JSON.stringify(visible))
      assert.deepEqual(visible.stats,visible.expected)
      assert.equal(await panel.evaluate(el=>{
        const observer=new MutationObserver(()=>{})
        observer.observe(el,{attributes:true,childList:true,subtree:true})
        advance(0)
        const count=observer.takeRecords().length
        observer.disconnect()
        return count
      }),0)
      // One full HUD refresh with unchanged visibility should not invalidate
      // selectors on the battle controls or announce the same spectator state.
      assert.deepEqual(await p.evaluate(()=>{
        const observer=new MutationObserver(()=>{})
        observer.observe(document.body,{attributes:true,subtree:true,attributeFilter:['hidden','aria-pressed']})
        advance(4)
        const names=observer.takeRecords().map(({target})=>target.id||target.className)
        observer.disconnect()
        return names
      }),[])
      // Instant damage can land between two draws of the same simulation tick.
      const blocked=await panel.evaluate(el=>{
        const shield=el.querySelector('.info-health i:nth-child(2)')
        game.hurt(game.player,foe,100,false,true)
        advance(0)
        return {time:game.time,hp:foe.hp,shield:foe.shield,max:foe.max,fill:parseFloat(shield.style.getPropertyValue('--fill'))}
      })
      if(touch)await press('#common')
      else await p.keyboard.press('g')
      await step(0)
      const hit=await p.evaluate(()=>({time:game.time,hp:foe.hp,shield:foe.shield}))
      assert.equal(hit.time,blocked.time)
      assert.ok(hit.hp<blocked.hp&&hit.shield===0)
      assert.equal(await panel.locator('.info-value').textContent(),Math.ceil(hit.hp)+'/'+blocked.max)
      assert.equal(await panel.locator('.info-health i:nth-child(2)').evaluate(el=>el.offsetWidth),0)
      assert.equal(blocked.hp,1500)
      assert.equal(blocked.shield,150)
      assert.ok(Math.abs(blocked.fill-100*blocked.shield/blocked.max)<.01)
      await p.evaluate(()=>{
        foe.hp=1123
        foe.shield=0
        foe.ward=1000
        foe.wardEnd=game.time+10
        for(let i=0;i<34;i++)advance(1)
      })
      assert.match(await panel.locator('.info-value').textContent(),/^1123\//)
      assert.equal(await panel.locator('.info-health i:nth-child(2)').evaluate(el=>el.offsetWidth),0)
      assert.equal(Number(await panel.locator('.info-stat b').nth(1).textContent()),visible.stats[1]+1000)
      assert.ok(await panel.locator('.info-stat b').evaluateAll(nodes=>
        nodes.every(n=>n.scrollWidth<=n.clientWidth+1)))
      await capture('stats')
      assert.match(await p.textContent('#frameRate'),/^FPS [1-9][0-9]*$/)
      await p.evaluate(()=>{Object.assign(foe,{revealed:0,hiddenUntil:game.time+50})})
      await step()
      assert.equal(await panel.isVisible(),false)
      assert.equal(await p.locator('#portraits .avatarGold').count(),0)
      if(width===320){
        // All enemy portraits, effects, a target and a lane notice must
        // settle without a layout loop as the health bars shift around.
        const crowded=await p.evaluate(async()=>{
          game.message='Clash Lane · Destroy the enemy crystal'
          game.until=20
          for(const [i,u] of game.heroes.slice(5).entries())
            Object.assign(u,{x:55+i*.6,y:50+i,revealed:100})
          game.lockHero(foe)
          Object.assign(game.player,{azure:50,crimson:50,ward:40,wardEnd:50,charge:50})
          const panel=document.querySelector('#targetInfo'),status=document.querySelector('#status')
          const samples=[]
          for(let i=0;i<10;i++){
            advance(1)
            await new Promise(requestAnimationFrame)
            if(i>4)samples.push([panel.offsetTop,status.offsetTop])
          }
          const text=status.firstElementChild.getBoundingClientRect()
          const clear=text.right<document.querySelector('#portraits').getBoundingClientRect().left&&
            text.bottom<document.querySelector('#common').getBoundingClientRect().top
          return {samples,clear,visible:!!panel.offsetWidth&&!!status.offsetWidth,
            count:document.querySelectorAll('#portraits button:not([hidden])').length}
        })
        assert.equal(crowded.count,5)
        assert.ok(crowded.visible&&crowded.clear,JSON.stringify(crowded))
        for(const [info,notice] of crowded.samples){
          assert.ok(info<170&&notice>300,JSON.stringify(crowded.samples))
          assert.deepEqual([info,notice],crowded.samples[0])
        }
        await capture('crowd')
      }
      await p.evaluate(()=>{
        const camp=game.units.find(u=>u.buff==='azure')
        camp.deadUntil=0
        game.golem(camp,0)
        Object.assign(game.player,{x:camp.x-4,y:camp.y})
        if(!game.lockTarget(camp))throw Error('Azure Golem unavailable')
        window.labels=[]
        const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText
        proto.fillText=function(label,...args){
          if(String(label).includes('Azure Golem'))labels.push(label)
          return paint.call(this,label,...args)
        }
      })
      await step()
      assert.equal(await p.evaluate(()=>labels.at(-1)),'Azure Golem')
      assert.ok(await panel.isVisible())
      assert.equal(await panel.locator('.info-portrait img').getAttribute('alt'),'Azure Golem')
      assert.ok(await panel.locator('.info-health i').first().evaluate(el=>el.offsetWidth>0))
      assert.equal(await panel.locator('.info-value').textContent(),'Azure Golem')
      await panel.locator('.info-portrait img').evaluate(img=>img.decode())
      await capture('monster')
      const health=await p.evaluate(()=>{
        const camp=game.lockedTarget()
        game.settings.monsterHealth='display'
        advance(0)
        return Math.ceil(camp.hp)+'/'+camp.max
      })
      assert.equal(await panel.locator('.info-value').textContent(),health)
      await p.evaluate(()=>{game.settings.monsterHealth='hide';advance(0)})
      assert.equal(await panel.locator('.info-value').textContent(),'Azure Golem')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await options()
      for(const key of toggles)await change(key)
      await p.locator('[name=monsterHealth]').press('End')
      assert.equal((await saved()).monsterHealth,'display')
      await press('#resume')
      await step()
      assert.match(await p.evaluate(()=>labels.at(-1)),/^Azure Golem · [0-9]+$/)
      assert.equal(await p.locator('.skillLabel,.avatarGold').count(),0)
      assert.equal(await panel.isVisible(),false)
      assert.equal(await p.isVisible('#frameRate'),false)
      assert.match(await p.textContent('.spell.s1 span'),/^[0-9]+$/)
      // Hold each teammate in a distinct state through a complete HUD
      // refresh. Gold and ordinary respawn must not replace an in-place revive.
      await p.evaluate(()=>{
        const [,a,b,c,d]=game.heroes
        game.settings.avatarGold=true
        a.ranks[2]=1
        a.cd[2]=game.time+8.2
        a.cdDuration[2]=16
        Object.assign(b,{hp:0,deadUntil:game.time+2,sanctuary:{x:b.x,y:b.y,hp:b.max}})
        Object.assign(c,{hp:0,deadUntil:game.time+42})
        d.ranks[2]=1
        d.cd[2]=0
        advance(6)
      })
      const strip=p.locator('#allies'),team=strip.locator('button.teammate')
      assert.deepEqual(await team.evaluateAll(nodes=>nodes.map(b=>b.dataset.state)),['cooldown','reviving','dead','ready'])
      assert.equal(await strip.locator('.avatarGold').count(),2)
      assert.equal(await team.first().locator('small').textContent(),'8')
      assert.equal(await team.first().evaluate(b=>b.style.getPropertyValue('--empty-rows')),'50%')
      assert.equal(await team.nth(1).locator('b').textContent(),'2')
      assert.match(await team.nth(1).getAttribute('aria-label'),/Revives here/)
      assert.equal(await team.nth(2).locator('b').textContent(),'42')
      assert.equal(await team.nth(2).locator('b').evaluate(b=>getComputedStyle(b).color),'rgb(255, 76, 88)')
      await capture('team')
      await p.evaluate(()=>{
        game.heroes[1].cd[2]=game.time+.1
        for(let i=0;i<10;i++)advance(6)
      })
      assert.equal(await team.first().getAttribute('data-state'),'ready')
      assert.equal(await team.first().locator('small').textContent(),'')
      assert.equal(await team.nth(1).locator('b').textContent(),'')
      assert.equal(await strip.locator('.avatarGold').count(),3)
      console.log(width,height,'Target, stats, shields, visibility, skill labels, FPS, gold, monster health and live settings passed')
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
