const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchBrowser()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {organizeRiver}=await import('./river-team.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=80
          const j=this.heroes.find(u=>!u.team&&u.hero.lane==='Jungle')
          const friend=this.heroes.find(u=>!u.team&&u.lane===2)
          Object.assign(j,{level:4,ranks:[2,1,1],x:62,y:82})
          Object.assign(friend,{x:76,y:92})
          Object.assign(this.heroes[5],{x:85,y:92})
          this.bot(j,1/30)
          window.advanceToRiver=()=>{
            this.time=265
            window.ping=false
            j.gank=null
            for(const h of [friend,this.heroes[5]])Object.assign(h,h.spawn)
            const b=this.bosses[0]
            Object.assign(j,{x:b.x+5,y:b.y,camp:b})
            b.hp=b.max-3500
            this.bosses[1].hp=9000
            this.portal.open=false
            this.sprite.hp=this.sprite.max
            this.falcon.hp=this.falcon.max
            this.wave=this.time+21
            organizeRiver(this)
          }
        }
        const text=CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...rest){
          if(typeof label==='string'&&label.startsWith('Ally Smite'))window.threshold={label,x,y}
          return text.call(this,label,x,y,...rest)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.includes('signal-attack.png'))window.ping=true
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.ping&&document.querySelector('#status span')?.textContent.includes('Attack '+game.heroes[5].hero.name))
      assert.equal(await p.evaluate(()=>!!game.call),false)
      assert.match(await p.getAttribute('#allies button[data-signal=attack]','aria-label'),/Attacking /)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gank'+width+'.jpg'})
      await p.evaluate(()=>game.heroes[5].hiddenUntil=game.time+5)
      await p.waitForFunction(()=>!document.querySelector('#status span').textContent)
      assert.equal(await p.locator('#allies button[data-signal]').count(),0)
      await p.evaluate(()=>{
        game.time=237
        game.sprite.hp=0
        game.sprite.deadUntil=239
        game.portal.open=true
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.textContent('[data-rally=sprite]'),'Assemble')
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('[data-rally=sprite]')
      await p.waitForFunction(()=>game.call.spawnAt===239&&!document.querySelector('dialog[open]'))
      await p.evaluate(()=>advanceToRiver())
      await p.waitForFunction(()=>window.ping&&document.querySelector('#status span')?.textContent.includes('Attack Overlord'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/team'+width+'.jpg'})
      if(hasTouch)await press('#expandMap')
      else await p.keyboard.press('m')
      await press('[data-call="retreat"]')
      await press('#signalMap canvas')
      await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Retreat!')
      assert.equal(await p.evaluate(()=>game.call.type),'retreat')
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.locator('.river-report [data-rally]:disabled').count(),2)
      assert.equal(await p.locator('[data-rally]:enabled').count(),0)
      await press('#resume')
      await p.evaluate(async()=>{
        game.time+=2
        const {falconBusy}=await import('./falcon.js')
        const f=game.falcon
        Object.assign(f,{aggro:game.heroes[5],nextGust:game.time+.4})
        falconBusy(game,f)
        if(!f.impact)throw Error('Missing hidden gust')
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.textContent('[data-pit="0"] span'),/Your last hit · 34g · 168 XPAlly secures · 20g · 140 XP/)
      assert.match(await p.textContent('[data-pit="1"] span'),/Your last hit · 45g · 36.4 XPAlly secures · 27g · 30.8 XP/)
      assert.equal(await p.textContent('[data-pit=falcon] > b'),'Alive')
      assert.equal(await p.textContent('[data-pit=falcon] .pit-payout'),'62g solo · 187.6 XP')
      assert.match(await p.textContent('[data-pit=falcon] span'),/Team \+20g each/)
      assert.equal(await p.textContent('[data-pit=sprite] .pit-payout'),'62g solo · 208.6 XP')
      assert.equal(await p.locator('.pit-health:not(.unseen)').count(),1)
      assert.equal(await p.locator('.pit-health:not(.unseen)').textContent(),'11,136 HP')
      assert.deepEqual(await p.locator('.pit-health.unseen').allTextContents(),Array(3).fill('Out of sight'))
      assert.equal(await p.locator('[data-rally=falcon],[data-rally=sprite]').count(),0)
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/rally'+width+'.jpg'})
      const status='[data-pit="0"] .pit-smite'
      assert.equal(await p.locator('.pit-smite').count(),1)
      assert.match(await p.innerText(status),/In range/)
      const toggleHP=mode=>p.evaluate(mode=>{
        game.settings.monsterHealth=mode
        game.time+=.25
      },mode)
      await toggleHP('hide')
      const health=p.locator('[data-pit="0"] .pit-health')
      await health.locator('meter[aria-valuetext="Above half"]').waitFor()
      assert.equal(await health.textContent(),'')
      assert.equal(await health.locator('meter').evaluate(m=>m.value/m.max),11136/14636)
      assert.equal(await p.locator('.pit-health.unseen').count(),3)
      assert.match(await p.innerText(status),/In range/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/river-hide-'+width+'.jpg'})
      await toggleHP('display')
      await health.locator('meter:not([aria-valuetext])').waitFor()
      assert.equal(await health.textContent(),'11,136 HP')
      const limit=await p.evaluate(()=>{
        const b=game.bosses[0]
        window.jungler=game.heroes.find(u=>u.team===game.player.team&&u.hero.lane==='Jungle')
        Object.assign(game.player,{x:b.x-5,y:b.y})
        game.time+=.25
        jungler.primalUntil=game.time+10
        return (jungler.jungle?1900:1650)*.4
      })
      await p.waitForFunction(n=>document.querySelector('.pit-smite')?.textContent.includes('Smite '+n),limit)
      await p.evaluate(()=>{game.time+=.25;jungler.commonReady=game.time+2})
      await p.waitForFunction(()=>document.querySelector('.pit-smite b')?.textContent==='2s')
      await press('[data-rally="0"]')
      await p.waitForFunction(()=>game.call?.objective===game.bosses[0]&&!document.querySelector('dialog[open]'))
      await p.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent.includes('Smite · 2s'))
      assert.match(await p.getAttribute('#scoreMessage img','src'),/signal-smite-cooldown/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/smite-call'+width+'.jpg'})
      await p.evaluate(()=>{window.threshold=null;game.time+=2})
      await p.waitForFunction(n=>window.threshold?.label==='Ally Smite · '+n,limit)
      await p.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent.includes('Smite · Ready'))
      assert.ok(await p.evaluate(()=>threshold.y>12&&threshold.y<innerHeight))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/smite-assist'+width+'.jpg'})
      await p.evaluate(()=>{window.threshold=null;game.settings.monsterHealth='hide'})
      await p.waitForFunction(()=>window.threshold?.label==='Ally Smite')
      await p.evaluate(()=>{game.settings.monsterHealth='display';Object.assign(game.player,game.player.spawn)})
      assert.equal(await p.evaluate(()=>game.call.label),'Attack Overlord')
      await p.evaluate(()=>{
        game.time=588
        for(const b of game.bosses){b.hp=0;b.deadUntil=721}
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.textContent('[data-pit="0"] span'),/Your last hit · 51g · 504 XPAlly secures · 30g · 420 XP/)
      assert.match(await p.textContent('[data-pit="1"] span'),/Your last hit · 136g · 226.8 XPAlly secures · 80g · 189 XP.*move speed/)
      assert.match(await p.textContent('.river-report'),/Shadow OverlordSpawns in 00:12/)
      assert.equal(await p.textContent('[data-rally="0"]'),'Assemble')
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('[data-rally="0"]')
      await p.waitForFunction(()=>game.call?.spawnAt===600&&!document.querySelector('dialog[open]'))
      assert.equal(await p.evaluate(()=>game.call.label),'Assemble · Shadow Overlord in 12s')
      await p.evaluate(()=>{
        game.time=595
        const a=game.heroes[1],f=game.falcon
        Object.assign(a,f.spawn)
        Object.assign(game.player,{x:f.x-10.25,y:f.y})
        Object.assign(f,{hp:1234,aggro:a,impact:null})
      })
      await press('#score')
      await press('[data-panel="2"]')
      const payout='[data-pit=falcon] .pit-payout'
      assert.equal(await p.textContent(payout),'You get 20g · 0 XP')
      assert.match(await p.textContent('[data-pit=falcon]'),/Includes 20g team bonus/)
      await press('#resume')
      await p.evaluate(async()=>{
        const f=game.falcon
        Object.assign(game.player,f.spawn)
        const {falconBusy}=await import('./falcon.js')
        f.nextGust=game.time+.4
        falconBusy(game,f)
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.textContent(payout),'You get 58g · 110.6 XP')
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await p.locator('[data-pit=falcon]').scrollIntoViewIfNeeded()
      assert.ok(await p.locator(payout).evaluate(el=>{
        const r=el.getBoundingClientRect(),view=el.closest('.report').getBoundingClientRect()
        return r.top>=view.top-1&&r.bottom<=view.bottom+1
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/falcon-share'+width+'.jpg'})
      assert.equal(await p.textContent('[data-pit=falcon] .pit-health'),'1,234 HP')
      assert.match(await p.textContent('[data-pit=falcon]'),/Dodge the wing gust/)
      assert.equal(await p.textContent('[data-pit=falcon] > b'),'Gust in 0.4s')
      await press('[data-rally=falcon]')
      await p.waitForFunction(()=>game.call.objective===game.falcon&&!document.querySelector('dialog[open]'))
      await p.evaluate(()=>{
        game.time=597
        game.hurt(game.player,game.sprite,1e6,false,true)
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.textContent('[data-pit=sprite]'),/Portal closes in 00:03/)
      assert.equal(await p.locator('[data-rally=sprite]').count(),0)
      await press('#resume')
      await p.evaluate(()=>{
        game.time=601
        const [blue,red,other]=game.camps
        Object.assign(game.player,blue.spawn)
        Object.assign(jungler,{x:blue.spawn.x+5,y:blue.spawn.y})
        Object.assign(blue,{hp:2312,max:6000})
        Object.assign(red,{hp:0,deadUntil:611,defeat:{visible:true}})
        Object.assign(other,{hp:0,deadUntil:611,defeat:{visible:false}})
      })
      await press('#score')
      await press('[data-panel="2"]')
      const buffs=p.locator('.buff-report')
      await buffs.scrollIntoViewIfNeeded()
      assert.equal(await buffs.locator('[data-rally]').count(),2)
      assert.equal(await buffs.locator('.pit-smite').count(),1)
      assert.match(await buffs.innerText(),/In range/)
      assert.equal(await buffs.locator('td:has-text("Out of sight")').count(),2)
      assert.match(await p.textContent('[data-rally=camp-0]'),/2,312 HPAttack/)
      assert.match(await p.textContent('[data-rally=camp-1]'),/Spawns in 00:10Assemble/)
      assert.ok(await buffs.evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/buffs'+width+'.jpg'})
      await toggleHP('hide')
      const golem=buffs.locator('[data-rally=camp-0]')
      await golem.filter({hasText:'Below half'}).waitFor()
      assert.match(await golem.getAttribute('aria-label'),/Azure Golem · Below half$/)
      assert.doesNotMatch(await buffs.innerText(),/HP/)
      assert.match(await buffs.innerText(),/In range/)
      assert.equal(await buffs.locator('td:has-text("Out of sight")').count(),2)
      assert.ok(await buffs.evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/buffs-hide-'+width+'.jpg'})
      await press('[data-jungle]')
      await p.waitForSelector('.campInfo')
      assert.equal(await p.textContent('.campInfo span'),'Below half')
      await press('[data-back]')
      await toggleHP('display')
      await golem.filter({hasText:'2,312 HP'}).waitFor()
      await press('[data-rally=camp-1]')
      await p.waitForFunction(()=>game.call.objective===game.camps[1]&&game.call.spawnAt===611&&!document.querySelector('dialog[open]'))
      await p.evaluate(()=>game.time+=2)
      await press('#score')
      await press('[data-panel="2"]')
      await press('[data-rally=camp-0]')
      await p.waitForFunction(()=>game.call.objective===game.camps[0]&&game.call.type==='attack'&&!document.querySelector('dialog[open]'))
      await p.evaluate(()=>{
        game.time+=2
        Object.assign(game.player,game.camps[3].spawn)
        game.camps[3].hp=1550
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.getAttribute('[data-rally=camp-3]','aria-label'),/enemy Crimson Golem/)
      await press('[data-rally=camp-3]')
      await p.waitForFunction(()=>game.call.objective===game.camps[3]&&game.call.type==='attack')
      assert.deepEqual(errors,[])
      console.log(width,height,'Allied objective signal and player override OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
