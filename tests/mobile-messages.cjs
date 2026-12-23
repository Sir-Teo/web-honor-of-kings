// Exercise the live status and reward markup while a team report and
// tower warning enter and leave in different orders.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:740,height:320},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{rewardNotice}=await import('./teamfight.js')
      const {propose}=await import('./surrender.js')
      Match.prototype.tick=function(){
        if(window.setNotices)return
        const g=this
        g.time=45
        g.settings.autoBuy=false
        Object.assign(g.player,{x:50,y:50,azure:70,crimson:70,gold:575,preorder:1124})
        for(const e of g.heroes.slice(5))Object.assign(e,{x:51,y:50,revealed:70})
        const tower=g.defenses.find(d=>!d.team&&d.tier===3)
        window.setVote=active=>{
          if(!active){g.vote=null;return}
          g.voteReady=0
          propose(g)
        }
        window.defeat=()=>{
          g.hurt(g.heroes[5],g.player,1e6)
          Object.assign(g.player,{deadUntil:70,azure:70,crimson:70,dewUntil:70,guardUntil:70,recoverUntil:70})
        }
        window.setPortal=phase=>{
          Object.assign(g.player,{crimson:70,dewUntil:70,guardUntil:70,recoverUntil:70})
          g.portal.owner=phase?g.player:null
          g.portal.channel=phase===2?{u:g.player,v:tower,start:g.time,end:g.time+2.5}:null
        }
        window.setNotices=({report,reward,warning,caption='Shadow Overlord and Dark Tyrant have arrived'})=>{
          g.notice(caption)
          g.player.recoverUntil=0
          g.scoreMessage=report?{text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:60}:null
          Object.assign(g.player,{crimson:report?70:0,dewUntil:warning?70:0,guardUntil:reward?70:0})
          if(reward)rewardNotice(g,'Perfect crowd control',120,g.heroes[5].hero,2)
          else g.controlHighlight=null
          tower.underAttackUntil=warning?60:0
        }
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>!!window.setNotices)
    await p.waitForSelector('#quickAlt')
    await p.waitForFunction(()=>document.querySelectorAll('#portraits button:not([hidden])').length===5)
    const chrome=browser.browserType().name()==='chromium'
    const cdp=chrome&&await p.context().newCDPSession(p)
    for(const [width,height,left=0,right=0,bottom=0] of [
      [844,390],[740,320],[320,260],[680,360],[540,320],[480,320],
      [740,416],[568,320],[390,290],[360,260],[432,260],[568,320,32,32,12],
      // Toolbars shrink the viewport while cutouts and the home indicator
      // still reserve space. Exercise both the centered and narrow layouts.
      [844,282,48,48,21],[568,290,32,0,12],[539,260,32,32,16],[540,260,32,32,16],
      [568,320,60,60,21],[568,320,44,44,21],[568,282,60,60,21],[568,260,60,60,21],
      [320,468],[320,568],[375,500],[390,640],[430,580],[390,844],[768,1024],[1024,768]
    ]){
      await p.setViewportSize({width,height})
      await p.evaluate(({left,right,bottom})=>{
        const style=document.documentElement.style
        style.setProperty('--safe-insets',`0px ${right}px ${bottom}px ${left}px`)
        style.setProperty('--safe-width',`calc(100vw - ${left+right}px)`)
        style.setProperty('--safe-height',`calc(100dvh - ${bottom}px)`)
      },{left,right,bottom})
      const anchor=[]
      let slot,reportBox
      for(const reward of [false,true]){
        for(const [report,warning] of [[false,true],[true,true],[true,false],[false,false]]){
          // Tablets retain two full captions. The first effect still
          // occupies its own slot when a third one collapses the row.
          const effects=1+Number(report)+Number(warning)+Number(reward)
          const state={report,warning,reward,compact:effects>(width<940?1:2)}
          await p.evaluate(state=>window.setNotices(state),state)
          await p.waitForFunction(({report,warning,reward,compact})=>
            document.querySelector('#status').classList.contains('rewardNotice')===reward&&
            document.querySelector('#buffs').classList.contains('compact')===compact&&
            !!document.querySelector('#defendAlert')===warning&&
            !document.querySelector('#scoreMessage').hidden===report,state)
          const result=await p.evaluate(()=>{
            const primary=document.querySelector('#status>span')
            const r=primary.getBoundingClientRect()
            const conflict=[]
            const selectors='#defendAlert,#stick,#combat button,#directSignals button,#recall,#recovery,#common,'+
              '#portraits button,#quick,#quickAlt,#shop'
            for(const el of [primary,document.querySelector('#scoreMessage')]){
              if(el.hidden)continue
              const a=el.getBoundingClientRect()
              if(!a.height||a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight)conflict.push('bounds')
              if(el===primary&&el.parentElement.classList.contains('rewardNotice')){
                const title=el.querySelector('b').getBoundingClientRect()
                const gold=el.querySelector('small').getBoundingClientRect()
                if(title.top<a.top-1||gold.bottom>a.bottom+1||title.bottom>gold.top+1)conflict.push('reward text')
              }
              for(const b of document.querySelectorAll(selectors)){
                const v=b.getBoundingClientRect()
                if(v.width&&v.height&&a.left<v.right&&v.left<a.right&&a.top<v.bottom&&v.top<a.bottom)
                  conflict.push(b.id||b.className)
              }
            }
            const alert=document.querySelector('#defendAlert')
            if(alert){
              const a=alert.getBoundingClientRect()
              if(!alert.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))conflict.push('tap')
              if(innerWidth>innerHeight){
                const stick=document.querySelector('#stick'),s=stick.getBoundingClientRect()
                const recall=document.querySelector('#recall').getBoundingClientRect()
                if(a.bottom>s.top&&a.left<s.right&&a.right>s.left)conflict.push('warning over joystick')
                if(s.right>recall.left)conflict.push('Recall over joystick')
                const chat=document.querySelector('#shareSkill').getBoundingClientRect()
                for(const el of document.querySelectorAll('.spell.s2,#attackTower')){
                  const b=el.getBoundingClientRect()
                  const distance=Math.hypot(b.x+b.width/2-chat.x-chat.width/2,b.y+b.height/2-chat.y-chat.height/2)
                  if(b.width&&chat.width&&distance<(b.width+chat.width)/2)conflict.push('chat over skill')
                }
                const controls='#stick,#recall,#recovery,#common,#directSignals button,#shareSkill,#attackTower,.spell'
                for(const button of document.querySelectorAll(controls)){
                  const b=button.getBoundingClientRect()
                  if(!b.width||!b.height)continue
                  const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
                  if(!button.contains(hit))conflict.push('covered '+(button.id||button.className))
                }
              }
              if(innerWidth>=680&&innerHeight<=360){
                const safe=document.querySelector('#battleControls').getBoundingClientRect()
                if(a.left<safe.left+safe.width*.7)conflict.push('health bar row')
                // A second thumb may be dragging a skill while the tower
                // warning is on screen. Cancel must keep its full area.
                const cancel=document.querySelector('#cancelCast')
                cancel.hidden=false
                const b=cancel.getBoundingClientRect(),r=alert.getBoundingClientRect()
                if(b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top)conflict.push('cancel')
                cancel.hidden=true
              }
            }
            // One labeled effect becomes a row of icons and, on narrow
            // screens, a pager. The first icon must keep its touch target.
            const icon=document.querySelector('#buffs .azure img').getBoundingClientRect()
            for(const cell of document.querySelectorAll('#buffs [data-effect]')){
              const box=cell.getBoundingClientRect()
              if(!cell.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))conflict.push(cell.dataset.effect)
              if(Math.abs(box.top-icon.top)>4)conflict.push('wrapped')
            }
            const team=document.querySelector('#scoreMessage').getBoundingClientRect()
            return {team:[team.x,team.y,team.width,team.height],y:r.top,x:r.left+r.width/2,iconX:icon.left+icon.width/2,iconY:icon.top+icon.height/2,conflict}
          })
          const label=JSON.stringify({width,height,...state,...result})
          assert.deepEqual(result.conflict,[],label)
          const first=anchor[+reward]??=result
          assert.ok(Math.abs(first.y-result.y)<=1&&Math.abs(first.x-result.x)<=1,label)
          if(report){
            reportBox??=result.team
            assert.ok(reportBox.every((v,i)=>Math.abs(v-result.team[i])<=1),'Report moved '+label)
          }
          slot??=result
          assert.ok(Math.abs(slot.iconX-result.iconX)<=1&&Math.abs(slot.iconY-result.iconY)<=1,label)
        }
      }
      // A teammate's three-second report can span an entire local notice.
      // Replacing a reward with one line or no caption must not move it.
      for(const caption of ['No room to Flash','']){
        await p.evaluate(caption=>setNotices({caption,report:true}),caption)
        await p.waitForFunction(caption=>document.querySelector('#status>span').textContent===caption&&
          !document.querySelector('#scoreMessage').hidden,caption)
        const {x,y,width:w,height:h}=await p.locator('#scoreMessage').boundingBox()
        assert.ok([x,y,w,h].every((v,i)=>Math.abs(v-reportBox[i])<=1),
          JSON.stringify({width,height,left,caption,reportBox,x,y,w,h}))
      }
      if(chrome&&width>height&&width-left-right<466){
        // Start at the top of the wheel, where the warning used to steal
        // the press. Steer right as it expires, then let it return.
        const warning=async active=>{
          await p.evaluate(warning=>setNotices({warning,report:true,reward:true}),active)
          await p.locator('#defendAlert').waitFor({state:active?'visible':'hidden'})
        }
        await warning(true)
        const stick=p.locator('#stick'),r=await stick.boundingBox()
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',{id:1,x:r.x+r.width/2,y:r.y+6})
        await p.waitForFunction(()=>document.querySelector('#stick.steering'))
        await warning(false)
        await touch('touchMove',{id:1,x:r.x+r.width-5,y:r.y+r.height/2})
        await warning(true)
        assert.deepEqual(await stick.boundingBox(),r)
        assert.ok(await stick.evaluate(el=>new DOMMatrix(el.firstChild.style.transform).m41>10))
        await touch('touchEnd')
        await p.waitForFunction(()=>!document.querySelector('#stick.steering'))
      }
      if(width<height&&width<=600){
        let pager
        for(const vote of [false,true]){
          await p.evaluate(vote=>window.setVote(vote),vote)
          await p.locator('#vote:not(.question)').waitFor({state:vote?'visible':'hidden'})
          let button
          for(const phase of [0,1,2,0]){
            await p.evaluate(phase=>window.setPortal(phase),phase)
            await p.waitForFunction(phase=>{
              const el=document.querySelector('#portal')
              return phase?!el.hidden&&el.textContent.startsWith(phase===1?'Teleport':'Cancel'):el.hidden
            },phase)
            const icon=await p.locator('#buffs .azure img').boundingBox()
            assert.ok(Math.abs(icon.x+icon.width/2-slot.iconX)<=1&&Math.abs(icon.y+icon.height/2-slot.iconY)<=1,
              'Teleport moved the effect row at '+width+'×'+height)
            const next=await p.locator('#buffs [data-effect=more]').boundingBox()
            pager??=next
            assert.deepEqual(next,pager,'Teleport changed the available effect slots')
            if(!phase)continue
            const portal=p.locator('#portal')
            const bounds=await portal.boundingBox()
            button??=bounds
            assert.deepEqual(bounds,button,'Teleport moved while channeling')
            assert.ok(await portal.evaluate((el,vote)=>{
              const r=el.getBoundingClientRect()
              const row=document.querySelector('#buffs').getBoundingClientRect()
              const clear=vote?r.left>=row.right&&r.top>=document.querySelector('#vote').getBoundingClientRect().bottom:
                r.left>=document.querySelector('#allies').getBoundingClientRect().right&&r.bottom<=row.top
              return clear&&r.height>=36&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1&&
                document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
            },vote),'Obstructed Teleport at '+width+'×'+height+' vote='+vote)
          }
        }
        await p.evaluate(()=>window.setVote(false))
      }
      console.log(width,height,'stable captions, effect icons, rewards, reports and tappable alerts')
    }
    await p.evaluate(()=>{setPortal(1);setVote(true)})
    await p.waitForSelector('#vote:not(.question)')
    await p.waitForSelector('#portal')
    for(const defeated of [false,true]){
      if(defeated){
        await p.evaluate(()=>{setPortal(0);defeat()})
        await p.waitForSelector('#watchNext')
      }
      for(const [width,height,inset] of [[320,390,0],[320,568,32],[360,720,32],[390,844,32],[390,844,0],[540,650,32]]){
        await p.setViewportSize({width,height})
        await p.evaluate(inset=>{
          const style=document.documentElement.style
          style.setProperty('--safe-insets','0px '+inset+'px')
          style.setProperty('--safe-width','calc(100vw - '+2*inset+'px)')
          return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
        },inset)
        const issues=await p.evaluate(()=>{
          const conflicts=[],vote=document.querySelector('#vote'),r=vote.getBoundingClientRect()
          if(!r.width||vote.scrollWidth>vote.clientWidth+1)conflicts.push('vote width')
          for(const el of document.querySelectorAll('#allies button,#portal,#buffs [data-effect],#portraits button,#deathRecap,#spectate')){
            const b=el.getBoundingClientRect()
            if(!b.width)continue
            if(b.left<r.right&&r.left<b.right&&b.top<r.bottom&&r.top<b.bottom)conflicts.push(el.id||el.className)
            if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))conflicts.push('blocked '+(el.id||el.className))
          }
          return conflicts
        })
        assert.deepEqual(issues,[],[width,height,inset,defeated].join(' '))
      }
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
