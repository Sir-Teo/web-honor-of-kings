const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[480,320,true],
      [568,320,true],[690,320,true],[740,320,true],[766,320,true],[844,390,true],[1194,834,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            const [player,first,second,,fourth]=this.heroes
            Object.assign(first,{x:50,y:50,hp:first.max/2,ranks:[1,1,1]})
            second.ranks[2]=1;second.cd[2]=90
            fourth.hp=0;fourth.deadUntil=65
            Object.assign(this.heroes[5],{x:player.x+6,y:player.y})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const team=p.locator('#allies button')
      assert.deepEqual(await team.evaluateAll(bs=>bs.map(b=>b.dataset.state)),['ready','cooldown','locked','dead'])
      assert.match(await team.last().textContent(),/\d+/)
      assert.ok(await team.first().evaluate(b=>parseFloat(b.style.getPropertyValue('--health'))<60))
      const tag=button=>button.evaluate(b=>getComputedStyle(b,'::after').backgroundImage)
      assert.match(await tag(team.first()),/ultimate-ready/)
      assert.match(await tag(team.nth(1)),/ultimate-bg/)
      assert.equal(await tag(team.last()),'none')
      await p.evaluate(()=>{
        const u=game.heroes[2]
        Object.assign(u,{x:45,y:45,hp:u.max*.18,mana:0})
        u.cd[2]=0
        u.hero={...u.hero,cost:[0,0,100]}
      })
      await p.waitForSelector('#allies .low-health[data-state=mana]')
      assert.match(await team.nth(1).getAttribute('aria-label'),/Low HP/)
      assert.match(await tag(team.nth(1)),/ultimate-mana/)
      if(process.env.ALLY_CAPTURE)await p.screenshot({path:process.env.ALLY_CAPTURE+width+'.jpg'})
      await p.evaluate(()=>game.heroes[2].hp=game.heroes[2].max)
      await p.waitForSelector('#allies .low-health',{state:'detached'})
      const overlap=()=>p.evaluate(()=>{
        const a=document.querySelector('#allies').getBoundingClientRect()
        return ['#mini','#expandMap','#score','#pause','#portraits button:not([hidden])','#quick','#announcement>div','#portal','#summon'].filter(sel=>{
          const b=document.querySelector(sel)?.getBoundingClientRect()
          return b?.width&&b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top
        })
      })
      assert.deepEqual(await overlap(),[],width+' HUD')
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      const center=async el=>{
        const box=await el.boundingBox()
        return {x:box.x+box.width/2,y:box.y+box.height/2}
      }
      // Keep the health, shields and seeded Time Flux steady while
      // checking the portrait and its held camera view at each size.
      await p.evaluate(()=>{
        const a=game.heroes[1]
        Object.assign(a,{hp:1000,max:5000,shield:1000,shieldUntil:game.time+60,veil:500,
          vanguardAt:game.time+60,flux:{until:game.time+60,damage:6000,rate:.25,speed:0}})
      })
      await p.waitForFunction(()=>document.querySelector('#allies .teammate').getAttribute('aria-label').includes('1500 HP expected'))
      const fractions=await team.first().locator('.allyTrack i').evaluateAll(nodes=>nodes.map(n=>
        n.getBoundingClientRect().width/n.parentNode.getBoundingClientRect().width))
      for(const [i,share] of [.2,.2,.1,.3].entries())assert.ok(Math.abs(fractions[i]-share)<.01,fractions.join(','))
      const at=await center(team.first())
      if(hasTouch)await touch('touchStart',[at])
      else await p.keyboard.down('7')
      await p.waitForFunction(()=>game.input.camera===game.heroes[1])
      await p.evaluate(()=>{game.heroes[1].x=70})
      assert.equal(await p.evaluate(()=>game.input.camera.x),70)
      assert.match(await p.textContent('#allies .watching span'),/Ult ready/)
      assert.equal(await p.isVisible('#allyPeek'),hasTouch)
      if(hasTouch)assert.equal(await p.getAttribute('#allyPeek span','data-gain'),'+1500')
      else assert.match(await p.textContent('#allies .watching span'),/1000 shield · 500 magic shield · 1500 HP expected/)
      if(process.env.ALLY_CAPTURE)await p.screenshot({path:process.env.ALLY_CAPTURE+'peek-'+width+'.jpg'})
      assert.equal(await p.isVisible('#allies .watching span'),!hasTouch)
      if(hasTouch)await touch('touchEnd',[])
      else await p.keyboard.up('7')
      await p.waitForFunction(()=>!game.input.camera)
      if(hasTouch){
        await p.evaluate(()=>{
          game.settings.avatarGold=true
          game.settings.autoBuy=false
          Object.assign(game.player,{gold:575,preorder:1124})
          game.scoreMessage={text:'Keep fighting! We can turn this around.',until:game.time+20}
          game.notice('Shadow Overlord and Dark Tyrant have arrived')
          game.defenses.find(d=>!d.team&&d.tier===3).underAttackUntil=game.time+20
        })
        await p.waitForSelector('#defendAlert')
        await p.waitForSelector('#scoreMessage')
        await p.waitForSelector('#quickAlt.ordered')
        const checkPeek=()=>p.locator('#allyPeek').evaluate(peek=>{
          const a=peek.getBoundingClientRect()
          const selectors='#allies,#score,#pause,#mini,#quick,#quickAlt,#shop,#stick,#combat button,#buffs span,#defendAlert,#status>span,#scoreMessage'
          const issues=[...document.querySelectorAll(selectors)].filter(el=>{
            const r=el.getBoundingClientRect()
            return r.width&&r.height&&a.left<r.right&&r.left<a.right&&a.top<r.bottom&&r.top<a.bottom
          }).map(el=>el.id||el.className||el.parentNode.id)
          if(!a.width||a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight||peek.scrollWidth>peek.clientWidth+1)
            issues.push('bounds')
          return issues
        })
        const stick=await center(p.locator('#stick'))
        const direction={...stick,x:stick.x+17,id:1}
        await touch('touchStart',[direction])
        await touch('touchStart',[direction,{...at,id:2}])
        await p.waitForFunction(()=>game.input.camera===game.heroes[1]&&game.input.move.x>.9)
        assert.deepEqual(await checkPeek(),[],width+' teammate details')
        const home=await p.locator('#allyPeek').boundingBox()
        await p.evaluate(()=>{
          const u=game.heroes[1]
          u.hp=u.max*.1
          u.cd[2]=game.time+45
        })
        await p.waitForSelector('#allyPeek.low-health')
        assert.match(await p.textContent('#allyPeek small'),/Ult \d+s/)
        assert.deepEqual(await p.locator('#allyPeek').boundingBox(),home)
        await p.evaluate(()=>{
          const s=document.documentElement.style
          s.setProperty('--safe-insets','8px 16px 16px 16px')
          s.setProperty('--safe-height','calc(100dvh - 24px)')
          s.setProperty('--safe-width','calc(100vw - 32px)')
        })
        assert.deepEqual(await checkPeek(),[],width+' inset teammate details')
        await touch('touchCancel',[])
        await p.waitForFunction(()=>!game.input.camera&&!game.input.move.x)
        assert.ok(await p.isHidden('#allyPeek'))
        await p.evaluate(()=>{
          for(const prop of ['--safe-insets','--safe-height','--safe-width'])document.documentElement.style.removeProperty(prop)
          game.heroes[1].cd[2]=0
          game.defenses.find(d=>!d.team&&d.tier===3).underAttackUntil=0
          game.scoreMessage=null
        })
      }else{
        await p.keyboard.down('8')
        await p.keyboard.down('9')
        await p.keyboard.up('8')
        assert.ok(await p.evaluate(()=>game.input.camera===game.heroes[3]))
        await p.keyboard.up('9')
        await p.keyboard.down('7')
        const map=await center(p.locator('#mini'))
        await p.mouse.move(map.x,map.y)
        await p.mouse.down()
        await p.keyboard.up('7')
        assert.ok(await p.evaluate(()=>Math.abs(game.input.camera.x-50)<1))
        await p.mouse.up()
        await p.waitForFunction(()=>!game.input.camera)
      }
      await p.evaluate(()=>Object.assign(game.heroes[1],{shield:0,veil:0,flux:null}))
      await p.waitForFunction(()=>!document.querySelector('#allies .teammate').getAttribute('aria-label').includes('HP expected'))
      if(hasTouch)await touch('touchStart',[at])
      else{await p.mouse.move(at.x,at.y);await p.mouse.down()}
      await p.waitForFunction(()=>game.input.camera===game.heroes[1])
      await p.evaluate(()=>game.hurt(game.heroes[5],game.heroes[1],1e6))
      await p.waitForSelector('#allies button:first-child[data-state=dead]')
      assert.ok(await p.evaluate(()=>!game.input.camera))
      if(hasTouch)await touch('touchEnd',[])
      else await p.mouse.up()
      assert.deepEqual(await overlap(),[],width+' banner')
      await p.evaluate(()=>{game.heroes[1].deadUntil=game.time+.05})
      await p.waitForSelector('#allies button:first-child[data-state=ready]')
      assert.deepEqual(errors,[])
      console.log(width,height,'Team portraits, camera control, death and respawn OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
