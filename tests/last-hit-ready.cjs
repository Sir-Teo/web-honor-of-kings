const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const delayed=process.env.INCOMING==='delayed'
  const incoming=delayed||process.env.INCOMING==='1'
  const gear=process.env.GEAR==='1',spear=process.env.SPEAR==='1'
  const piercer={110:'Garuda',112:'Luban No.7'}[process.env.PIERCER]
  const charge=process.env.CHARGE==='1',flurry=process.env.FLURRY==='1'
  const isolation=process.env.ISOLATION==='1',homing=process.env.HOMING==='1'
  const boost={114:'Liu Shan',129:'Dian Wei',167:'Wukong',193:'Kaizer'}[process.env.BOOST]
  const movingWave=homing||charge||boost||process.env.MOVING==='1'
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl||gear||incoming||spear||piercer?[[740,320]]:[[740,320],[320,568],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?50000:18000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            window.runTroops=g.bot.bind(g)
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            g.time=60
            Object.assign(g.player,{x:50,y:50,next:60.7})
            const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
            proto.fillText=function(text,x,y,...rest){
              if(String(text).startsWith('Last hit · ')||text==='Stand still to finish'||text==='Minion leaving range'||text==='Needs isolation'||text==='Target falls first'){
                const half=this.measureText(text).width/2+5
                window.labels.push({text,left:x-half,right:x+half,top:y-9,bottom:y+9})
              }
              return draw.call(this,text,x,y,...rest)
            }
            window.advance=n=>{window.labels=[];frame(last+n*1000/tickRate)}
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const luban=!movingWave&&width!==320
      if(isolation)await press('.roster button:has-text("Kaizer")')
      else if(boost)await press('.roster button:has-text("'+boost+'")')
      else if(piercer)await press('.roster button:has-text("'+piercer+'")')
      else if(spear||flurry)await press('.roster button:has-text("Ying")')
      else if(gear||incoming)await press('.roster button:has-text("Hou Yi")')
      else if(luban)await press('.roster button:has-text("Luban No.7")')
      const checkTempest=async selector=>{
        const icon=p.locator(selector+' img[src$="/kaizer-arc.png"]').first()
        await icon.waitFor({state:'visible'})
        await icon.evaluate(img=>img.decode())
        const art=await icon.evaluate(img=>{
          const css=getComputedStyle(img)
          return {cuts:css.backgroundImage.split('kaizer-arc.png').length-1,
            blend:css.backgroundBlendMode.split(',')[0],width:img.naturalWidth}
        })
        assert.deepEqual(art,{cuts:2,blend:'screen',width:128})
      }
      if(isolation)await checkTempest('.skills')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(()=>{
        const creep=(x,y,hp,gold)=>Object.assign(game.add(1,'minion',{x,y},600,10,2),{
          hp,lane:2,skin:gold===49?'archer1':'warrior1',reward:{gold,xp:40},speed:0
        })
        window.caster=creep(52.8,50,38,49)
        window.other=creep(47.2,50,50,42)
      })
      const step=n=>p.evaluate(n=>{
        const b=document.querySelector('#lastHit'),rect=b.getBoundingClientRect()
        const observer=new MutationObserver(()=>{})
        observer.observe(b,{attributes:true,childList:true,subtree:true})
        advance(n)
        const changes=observer.takeRecords().length
        observer.disconnect()
        const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
        return {labels,changes,wait:b.dataset.wait,desc:b.getAttribute('aria-description'),
          caption:getComputedStyle(b,'::before').content,ready:b.classList.contains('empowered'),
          hit:hit?.closest('button')===b}
      },n)
      const snap=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/last-'+name+'-'+width+(webgl?'-3d':'')+'.png'})
      }
      if(homing){
        await p.evaluate(()=>{
          Object.assign(game.player,{y:47,next:game.time+.14,revealed:100})
          game.bot=(u,dt)=>{if(u.kind==='minion')runTroops(u,dt)}
          Object.assign(caster,{x:51.5,y:47,range:1.5,lane:1,speed:3.5,moving:true,skin:'warrior1'})
          Object.assign(game.add(0,'minion',{x:56.5,y:47},800,10,1.5),{lane:1,speed:0,skin:'warrior0',next:100})
          other.hp=0
          const tower=game.defenses.find(a=>a.kind==='tower'&&a.team===0)
          window.bolt={u:tower,v:caster,life:caster.life,x:caster.x-10.75,y:47,speed:30,damage:800,
            height:2,flyAt:game.time,towerAt:game.time-.2,towerPath:[],towerStage:0}
          game.shots.push(bolt)
        })
        // A bolt from behind needs an extra step. An approaching one
        // covers the gap early enough to take the same soldier first.
        const ready=await step(0)
        assert.equal(ready.desc,'Last hit ready · 73 gold')
        assert.ok(ready.ready&&ready.hit&&ready.labels.some(l=>l.text==='Last hit · 73g'))
        await snap('homing-ready')
        await p.evaluate(()=>{
          window.incoming={...bolt,x:caster.x+11.75,towerPath:[]}
          game.shots=[...game.shots,incoming]
        })
        const blocked=await step(0)
        assert.ok(!blocked.ready&&!blocked.desc&&!blocked.labels.length)
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        const queued=await step(1)
        assert.equal(queued.desc,'Last Hit queued · Target falls first')
        assert.ok(queued.labels.some(l=>l.text==='Target falls first'&&l.left>=0&&l.right<=width))
        assert.equal((await step(0)).changes,0)
        await snap('homing-queue')
        await p.evaluate(()=>game.shots=game.shots.filter(s=>s!==incoming))
        assert.equal((await step(0)).desc,'Last Hit queued')
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
        await step(6)
        await step(3)
        assert.ok(await p.evaluate(()=>caster.hp===38&&!bolt.done))
        await step(2)
        assert.ok(await p.evaluate(()=>!caster.hp&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
        await snap('homing-payout')
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Approaching bolt, queued warning and retreating target payout passed')
        await p.close()
        continue
      }
      if(isolation){
        await p.evaluate(()=>{
          Object.assign(game.player,{y:47,next:0,revealed:100})
          game.bot=(u,dt)=>{if(u.kind==='minion')runTroops(u,dt)}
          Object.assign(caster,{x:52,y:47,hp:250,lane:1,stun:66})
          Object.assign(other,{x:53.85,y:47,hp:600,lane:1,speed:3.5,range:1.5,moving:true})
          window.cover=Object.assign(game.add(0,'minion',{x:48.85,y:47},800,10,1.5),{
            next:100,speed:0,lane:1,skin:'warrior0'
          })
        })
        const grouped=await step(0)
        assert.equal(grouped.desc,'Needs isolation')
        assert.ok(!grouped.ready&&grouped.hit&&grouped.labels.some(l=>l.text===grouped.desc&&l.left>=0&&l.right<=width))
        assert.equal((await step(0)).changes,0)
        await snap('isolation-group')
        // From behind, the tower shot needs one extra tick. A more
        // distant bolt heading into the wave can clear the bystander in time.
        await p.evaluate(()=>{
          const tower=game.defenses.find(a=>a.kind==='tower'&&a.team===0)
          const bolt={u:tower,v:other,life:other.life,x:other.x+6.75,y:47,speed:30,damage:3000,
            height:2,flyAt:game.time,towerAt:game.time-.2,towerPath:[],towerStage:0}
          game.shots=[bolt]
        })
        const chase=await step(0)
        assert.equal(chase.desc,'Needs isolation')
        assert.ok(!chase.ready&&chase.labels.some(l=>l.text===chase.desc))
        await snap('isolation-chase')
        await p.evaluate(()=>game.shots=[{...game.shots[0],x:other.x-7.5}])
        const freed=await step(0)
        assert.equal(freed.desc,'Last hit ready · 73 gold')
        assert.ok(freed.ready&&freed.labels.some(l=>l.text==='Last hit · 73g'))
        await snap('isolation-freed')
        await p.evaluate(()=>game.shots=[])
        await p.evaluate(()=>game.settings.lastHitHints=false)
        const quiet=await step(0)
        assert.ok(!quiet.desc&&!quiet.labels.length)
        await p.evaluate(()=>{
          game.settings.lastHitHints=true
          Object.assign(game.player,{empowered:66,next:game.time+.14})
          Object.assign(caster,{x:55,hp:450})
          other.x=58.15
          cover.x=63.15
        })
        const ready=await step(0)
        assert.equal(ready.desc,'Last hit ready · 73 gold')
        assert.ok(ready.ready&&ready.labels.some(l=>l.text==='Last hit · 73g'))
        await checkTempest('.spell')
        await checkTempest('#buffs [data-effect="empowered"]')
        await snap('isolation-ready')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        await step(1)
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
        // A new opponent can turn the marching soldier around during recovery.
        await p.evaluate(()=>cover.x=53.15)
        const warning=await step(0)
        assert.equal(warning.desc,'Last Hit queued · Needs isolation')
        assert.ok(warning.labels.some(l=>l.text==='Needs isolation'))
        await snap('isolation-queue')
        await p.evaluate(()=>cover.x=63.15)
        assert.equal((await step(0)).desc,'Last Hit queued')
        await step(6)
        await step(6)
        await step(3)
        assert.ok(await p.evaluate(()=>!caster.hp&&other.hp===600&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
        await snap('isolation-payout')
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Isolation warning, queue, recovery and payout passed')
        await p.close()
        continue
      }
      if(flurry){
        await p.evaluate(()=>{
          Object.assign(game.player,{y:47,stacks:1,willUntil:66,next:0,revealed:100})
          game.bot=(u,dt)=>{if(u.kind==='minion')runTroops(u,dt)}
          Object.assign(caster,{x:53.4,y:47,hp:210,range:1.5,speed:3.5,moving:true,lane:1,skin:'warrior1'})
          window.cover=Object.assign(game.add(0,'minion',{x:58.4,y:47},800,10,1.5),{speed:0,lane:1,skin:'warrior0'})
          other.hp=0
        })
        const escape=await step(0)
        assert.equal(escape.desc,'Minion leaving range')
        assert.ok(!escape.ready&&escape.labels.some(l=>l.text===escape.desc))
        await snap('flurry-escape')
        await p.evaluate(()=>{caster.x=52;cover.x=57})
        const send=touch&&await require('./send-touch.cjs')(p)
        if(touch){
          const b=await p.locator('#stick').boundingBox()
          const center={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
          await send('touchStart',center)
          await send('touchMove',{...center,x:center.x-32})
          await p.waitForFunction(()=>game.input.move.x<0)
        }else await p.keyboard.down('a')
        const retreat=await step(0)
        assert.ok(!retreat.ready&&retreat.desc.includes('Stand still to finish'))
        assert.ok(retreat.labels.some(l=>l.text==='Stand still to finish'&&l.left>=0&&l.right<=width))
        assert.equal((await step(0)).changes,0)
        await snap('flurry-stop')
        if(touch)await send('touchEnd')
        else await p.keyboard.up('a')
        const still=await step(0)
        assert.equal(still.desc,'Last hit ready · 73 gold')
        assert.ok(still.ready&&still.hit&&still.labels.some(l=>l.text==='Last hit · 73g'))
        await snap('flurry-ready')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        await step(1)
        await step(5)
        assert.ok(await p.evaluate(()=>caster.hp>0&&caster.hp<210))
        await step(6)
        assert.ok(await p.evaluate(()=>!caster.hp&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
        await snap('flurry-payout')
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Spear passes, retreat, release and payout passed')
        await p.close()
        continue
      }
      if(spear||piercer){
        const ticks=await p.evaluate(async piercing=>{
          const {purchase,indexOf}=await import('./equipment.js')
          const {laneContacts}=await import('./lane-impact.js')
          const {lastHitDamage}=await import('./strikes.js')
          const u=game.player
          Object.assign(u,{next:0,gold:3000})
          if(piercing){
            if(!purchase(u,indexOf(1728)))throw Error('Missing Golden Blade')
            if(u.hero.id===112)u.barrage=true
            Object.assign(caster,{x:53,y:50,hp:2000,max:2000})
            Object.assign(other,{x:55,y:50,hp:2000,max:2000})
            // Only the first soldier gets the extra physical hit.
            const full=lastHitDamage(game,caster)
            caster.hp=Math.floor(full-5)
            other.hp=caster.hp-5
            return laneContacts(game,u,other,5).at.at(-1)
          }
          Object.assign(u,{stacks:1,willUntil:65})
          if(!purchase(u,indexOf(1128)))throw Error('Missing Deepfrost')
          Object.assign(caster,{x:53.28,y:50.75,hp:2000,max:2000})
          Object.assign(other,{x:51.4,y:49.3,hp:2000,max:2000})
          const {at}=laneContacts(game,u,caster,Math.hypot(caster.x-u.x,caster.y-u.y))
          const full=lastHitDamage(game,caster)
          u.frostbiteReady=game.time+at[1]/30
          const base=lastHitDamage(game,caster)
          // Both need Frostbite. The lower-HP soldier is second in the strip.
          caster.hp=Math.round((base+full*3)/4)
          other.hp=Math.round((base+full)/2)
          return at.at(-1)
        },!!piercer)
        await step(0)
        const ready=await step(0)
        assert.equal(ready.desc,'Last hit ready · 73 gold')
        assert.equal(ready.labels[0].text,'Last hit · 73g')
        assert.ok(await p.evaluate(()=>game.auxiliaryTarget('minion')===caster))
        await snap(piercer?'pierce-'+process.env.PIERCER:'spear')
        await press('#lastHit')
        for(let i=0;i<ticks+3;i++)await step(1)
        assert.ok(await p.evaluate(()=>!caster.hp&&other.hp>0&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
        if(piercer)await snap('payout-'+process.env.PIERCER)
        assert.deepEqual(errors,[])
        console.log(piercer||'Ying','target, shared item and gold passed')
        await p.close()
        continue
      }
      if(incoming){
        const {before,impact}=await p.evaluate(async delayed=>{
          const {purchase,indexOf}=await import('./equipment.js')
          const {defenseMultiplier}=await import('./mitigation.js')
          const u=game.player
          game.time=239.6
          Object.assign(u,{atk:600,jungle:{tier:1},revealed:250})
          const ally=game.heroes.slice(1,5).find(a=>a.hero.ranged&&![110,537].includes(a.hero.id))
          Object.assign(ally,{x:caster.x-5,y:50,gold:5000,nextShop:250,revealed:250})
          if(!purchase(ally,indexOf(delayed?1128:1155)))throw Error('Missing weapon')
          const {laneContacts}=await import('./lane-impact.js')
          const impact=laneContacts(game,ally,caster,5).at[0]
          game.attack(ally,caster)
          window.arrow=game.shots.find(s=>s.u===ally)
          // Bare damage would leave the first minion for the player.
          caster.hp=arrow.damage*defenseMultiplier(ally,caster,game.time,false)+2
          other.hp=caster.hp+10
          const before=Math.ceil((arrow.launch.at-game.time)*30-1e-8)-2
          u.next=game.time+(delayed?impact+4:before+5)/30
          return {before,impact}
        },delayed)
        if(delayed){
          const released=await step(before+2)
          assert.ok(released.wait&&!released.ready)
          assert.ok(await p.evaluate(()=>game.auxiliaryTarget('minion')===other))
          await snap('delayed-countdown')
          // The target and gold must stay on the second soldier on both
          // sides of the single tick with no projectile left to inspect.
          for(let i=before+3;i<=impact+1;i++){
            const state=await step(1)
            if(i>=impact-1){
              assert.equal(state.desc,'Last hit ready · 54 gold')
              assert.ok(state.labels.some(l=>l.text==='Last hit · 54g'))
            }
            if(i===impact){
              assert.ok(await p.evaluate(()=>caster.hp>0&&caster.hp<4&&!game.shots.includes(arrow)))
              assert.equal((await step(0)).changes,0)
              await snap('delayed-held')
            }
          }
          assert.ok(await p.evaluate(()=>!caster.hp))
          await press('#lastHit')
          assert.equal((await step(1)).desc,'Last Hit queued')
          assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===other))
          for(let i=0;i<18;i++)await step(1)
          assert.ok(await p.evaluate(()=>!other.hp&&game.fx.some(f=>f.lastHit&&f.text==='+54g')))
          await snap('delayed-payout')
          assert.deepEqual(errors,[])
          console.log(width,height,webgl?'WebGL':'Canvas','Frostbite countdown, stable target through impact and payout passed')
          await p.close()
          continue
        }
        const ready=await step(before)
        assert.equal(ready.desc,'Last hit ready · 63 gold')
        assert.ok(ready.labels.some(l=>l.text==='Last hit · 63g'))
        await snap('incoming-ready')
        await press('#lastHit')
        assert.equal((await step(1)).desc,'Last Hit queued')
        const warning=await step(1)
        assert.equal(warning.desc,'Last Hit queued · Target falls first')
        assert.ok(warning.labels.some(l=>l.text==='Target falls first'))
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster&&!arrow.roll.used))
        await snap('incoming-queue')
        await press('#lastHit')
        assert.equal((await step(1)).desc,'Last Hit queued')
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===other))
        for(let i=0;i<24;i++)await step(1)
        assert.ok(await p.evaluate(()=>!caster.hp&&!other.hp&&arrow.roll.used&&
          game.fx.some(f=>f.lastHit&&f.text==='+54g')))
        await snap('incoming-payout')
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Jungle cutoff, Precision, queued warning, retap and payout passed')
        await p.close()
        continue
      }
      if(gear){
        const ticks=await p.evaluate(async()=>{
          const {purchase,indexOf,sell}=await import('./equipment.js')
          const {laneContacts}=await import('./lane-impact.js')
          const {lastHitDamage}=await import('./strikes.js')
          const u=game.player,d=u.hero.range-.5
          Object.assign(u,{next:0,gold:5000})
          window.buy=()=>purchase(u,indexOf(1128))
          window.refund=()=>sell(u,u.bag.indexOf(indexOf(1128)))
          if(!buy())throw Error('Missing Deepfrost')
          other.hp=0
          Object.assign(caster,{x:50+d,hp:600})
          const ticks=laneContacts(game,u,caster,d).at[0]
          const withFrost=lastHitDamage(game,caster)
          // A tap now lands one tick too soon for Frostbite.
          u.frostbiteReady=game.time+(ticks+2)/30
          caster.hp=Math.round((withFrost+lastHitDamage(game,caster))/2)
          return ticks
        })
        await step(0)
        const early=await step(0)
        assert.ok(!early.ready&&!early.labels.length)
        const ready=await step(1)
        assert.ok(ready.ready&&ready.labels[0].text==='Last hit · 73g')
        // A shop transaction can land between two draws of the same tick.
        assert.ok(await p.evaluate(()=>refund()))
        const sold=await step(0)
        assert.ok(!sold.ready&&!sold.labels.length&&!sold.desc)
        assert.ok(await p.evaluate(()=>buy()))
        assert.equal((await step(0)).desc,'Last hit ready · 73 gold')
        assert.equal((await step(0)).changes,0)
        await press('#lastHit')
        for(let i=0;i<ticks+3;i++)await step(1)
        assert.ok(await p.evaluate(()=>!caster.hp&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
        assert.deepEqual(errors,[])
        console.log('Frostbite timing, sale, repurchase and predicted payout passed')
        await p.close()
        continue
      }
      if(charge||boost){
        // Test the same reservation against each weapon's actual range.
        const tag=boost?'boost-'+process.env.BOOST:'charge'
        const buff=charge?'charge':boost==='Liu Shan'?'slam':'empowered'
        await p.evaluate(buff=>{
          Object.assign(game.player,{y:47,[buff]:game.time+3,next:game.time+.14,revealed:100})
          game.bot=(u,dt)=>{if(u.kind==='minion')runTroops(u,dt)}
          const x=50+game.attackReach()-.2
          Object.assign(caster,{x,y:47,range:1.5,speed:3.5,moving:true,lane:1,skin:'warrior1'})
          window.cover=Object.assign(game.add(0,'minion',{x:x+5,y:47},800,10,1.5),{speed:0,lane:1,skin:'warrior0'})
          other.hp=0
        },buff)
        const escape=await step(0)
        assert.equal(escape.desc,'Minion leaving range')
        assert.ok(!escape.ready&&escape.labels.some(l=>l.text===escape.desc))
        await snap(tag+'-escape')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        const reservation=await step(1)
        assert.equal(reservation.desc,'Last Hit queued · Minion leaving range')
        await snap(tag+'-queue')
        await step(5)
        assert.ok(await p.evaluate(buff=>!game.input.bufferedAttack&&caster.hp===38&&game.player[buff]>game.time,buff))
        if(boost){
          await p.evaluate(()=>{
            caster.x=50+game.attackReach()-1.5
            cover.x=caster.x+5
            game.player.next=game.time+.14
          })
          const ready=await step(0)
          assert.equal(ready.desc,'Last hit ready · 73 gold')
          assert.ok(ready.ready&&ready.labels.some(l=>l.text==='Last hit · 73g'))
          if(touch)await press('#lastHit')
          else await p.keyboard.press('z')
          await step(1)
          assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
          await snap(tag+'-landing')
          for(let i=0;i<4&&await p.evaluate(()=>caster.hp>0);i++)await step(6)
          assert.ok(await p.evaluate(()=>!caster.hp&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
          await snap(tag+'-payout')
          assert.deepEqual(errors,[])
          console.log(width,height,webgl?'WebGL':'Canvas',boost,'lost reservation, requeue and payout passed')
          await p.close()
          continue
        }
        await p.evaluate(()=>{
          caster.x=56.8
          game.player.next=game.time+.14
          window.other=Object.assign(game.add(1,'minion',{x:54,y:47},600,10,1.5),{
            hp:50,stun:game.time+2,lane:1,skin:'warrior1',reward:{gold:42,xp:40},speed:0
          })
        })
        const replacement=await step(0)
        assert.equal(replacement.desc,'Last hit ready · 63 gold')
        assert.ok(replacement.ready&&replacement.labels.some(l=>l.text==='Last hit · 63g'))
        await snap('charge-alternate')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        await step(1)
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===other))
        await step(6)
        await step(7)
        assert.ok(await p.evaluate(()=>!other.hp&&caster.hp===38&&game.fx.some(f=>f.lastHit&&f.text==='+63g')))
        await snap('charge-payout')
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Charged escape, reservation and alternate payout passed')
        await p.close()
        continue
      }
      if(movingWave){
        await p.evaluate(()=>{
          game.bot=(u,dt)=>{if(u.kind==='minion')runTroops(u,dt)}
          Object.assign(game.player,{next:0,revealed:100})
          Object.assign(caster,{x:52.77,range:1.5,speed:6.3,moving:true,lane:1,skin:'warrior1',reward:{gold:42,xp:40}})
          Object.assign(game.add(0,'minion',{x:57.77,y:50},800,10,1.5),{speed:0,lane:1,skin:'warrior0'})
          other.hp=0
        })
        const warning=await step(0)
        assert.ok(!warning.ready&&warning.hit&&!warning.wait,JSON.stringify(warning))
        assert.equal(warning.desc,'Minion leaving range')
        assert.equal(warning.labels.length,1)
        const label=warning.labels[0]
        assert.ok(label.text===warning.desc&&label.left>=0&&label.right<=width&&label.top>=0&&label.bottom<=height)
        assert.equal((await step(0)).changes,0)
        if(process.env.CAPTURE){
          await p.waitForLoadState('networkidle')
          await step(0)
          await snap('escape')
        }
        assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
        await p.evaluate(()=>game.settings.lastHitHints=false)
        const quiet=await step(0)
        assert.ok(!quiet.ready&&!quiet.desc&&!quiet.labels.length)
        await p.evaluate(()=>{
          game.settings.lastHitHints=true
          caster.x=51.94
          game.player.next=game.time+.14
        })
        assert.equal((await step(0)).desc,warning.desc)
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        const queued=await step(1)
        assert.equal(queued.desc,'Last Hit queued · Minion leaving range')
        assert.ok(!queued.ready&&queued.labels[0].text===warning.desc)
        assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
        await snap('escaping-queue')
        await step(5)
        await step(6)
        assert.equal(await p.evaluate(()=>caster.hp),38)
        await p.evaluate(()=>{
          Object.assign(game.player,{next:0,busy:0,swingMotion:null,attackAt:null})
          caster.x=52.77
          window.other=Object.assign(game.add(1,'minion',{x:48,y:50},600,10,2),{
            hp:50,speed:0,lane:1,skin:'warrior1',reward:{gold:42,xp:40}
          })
        })
        const alternate=await step(0)
        assert.equal(alternate.desc,'Last hit ready · 63 gold')
        assert.ok(alternate.ready&&alternate.hit&&alternate.labels[0].left<label.left)
        await snap('alternate')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        await step(1)
        await step(6)
        assert.ok(await p.evaluate(()=>!other.hp&&caster.hp===38&&game.fx.some(f=>f.lastHit&&f.text==='+63g')))
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Moving minion, warning, alternate target and gold passed')
        await p.close()
        continue
      }
      const wait=await step(1)
      assert.ok(!wait.ready&&wait.hit)
      assert.equal(wait.wait,'0.5s')
      assert.equal(wait.caption,'"0.5s"')
      assert.equal(wait.desc,'Last hit in 0.5s')
      assert.deepEqual(wait.labels,[])
      if(process.env.CAPTURE)await p.waitForLoadState('networkidle')
      assert.equal((await step(0)).changes,0)
      await snap('wait')
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      await step(7)
      assert.equal((await step(7)).wait,'0.1s')
      const ready=await step(1)
      assert.ok(ready.ready&&ready.hit)
      assert.equal(ready.wait,undefined)
      assert.equal(ready.desc,'Last hit ready · 73 gold')
      assert.equal(ready.labels.length,1)
      const label=ready.labels[0]
      assert.equal(label.text,'Last hit · 73g')
      assert.ok(label.left>=0&&label.right<=width&&label.top>=0&&label.bottom<=height)
      assert.equal((await step(0)).changes,0)
      await snap('ready')
      // Leave the caster at lower HP. A live Teleport makes the other
      // minion the only finishable target until the channel is canceled.
      await p.evaluate(()=>{
        const h=game.heroes[5]
        h.common='teleport'
        if(!game.useCommon(h,{destination:caster}))throw Error('Teleport failed')
      })
      const switched=await step(1)
      assert.equal(switched.labels[0].text,'Last hit · 63g')
      assert.ok(switched.labels[0].left<label.left)
      await p.evaluate(async()=>{
        const {cancelTeleport}=await import('./portal.js')
        cancelTeleport(game.heroes[5])
        game.settings.lastHitHints=false
      })
      const off=await step(0)
      assert.ok(!off.ready&&!off.desc&&!off.labels.length)
      await p.evaluate(()=>game.settings.lastHitHints=true)
      assert.equal((await step(0)).labels[0].text,'Last hit · 73g')
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      const queued=await step(1)
      assert.ok(!queued.ready&&!queued.labels.length,JSON.stringify(queued))
      assert.equal(queued.desc,'Last Hit queued')
      assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
      await step(7)
      await step(8)
      await step(6)
      assert.ok(await p.evaluate(()=>!caster.hp&&other.hp===50&&game.fx.some(f=>f.lastHit&&f.text==='+73g')))
      if(luban){
        // Stationary and moving estimates must replace one another even
        // when neither the match clock nor the target has changed.
        await p.evaluate(()=>{
          Object.assign(game.player,{barrage:true,next:0,busy:0,swingMotion:null})
          Object.assign(other,{hp:400,x:55,y:50})
        })
        const standing=await step(1)
        assert.ok(standing.ready&&standing.labels[0].text==='Last hit · 63g')
        const send=touch&&await require('./send-touch.cjs')(p)
        if(touch){
          const b=await p.locator('#stick').boundingBox()
          const center={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
          await send('touchStart',center)
          await send('touchMove',{...center,x:center.x-32})
          await p.waitForFunction(()=>game.input.move.x<0)
        }else await p.keyboard.down('a')
        const moving=await step(0)
        assert.ok(!moving.ready&&!moving.wait&&moving.hit)
        assert.ok(moving.desc.includes('Stand still to finish'))
        assert.equal(moving.labels.length,1)
        assert.equal(moving.labels[0].text,'Stand still to finish')
        assert.ok(moving.labels[0].left>=0&&moving.labels[0].right<=width)
        assert.equal((await step(0)).changes,0)
        await snap('moving')
        await p.evaluate(()=>game.settings.lastHitHints=false)
        const quiet=await step(0)
        assert.ok(!quiet.labels.length&&!quiet.ready&&!quiet.desc)
        await p.evaluate(()=>game.settings.lastHitHints=true)
        assert.equal((await step(0)).labels[0].text,'Stand still to finish')
        if(touch)await send('touchEnd')
        else await p.keyboard.up('a')
        const stopped=await step(0)
        assert.ok(stopped.ready&&stopped.labels[0].text==='Last hit · 63g')
        await snap('stopped')
        if(touch)await press('#lastHit')
        else await p.keyboard.press('z')
        for(let i=0;i<6;i++)await step(5)
        assert.ok(await p.evaluate(()=>!other.hp&&game.fx.some(f=>f.lastHit&&f.text==='+63g')))
      }
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Recovery, target, gold, setting, queued tap and actual payout passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
