const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1',crossing=process.env.CROSSING==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=crossing?(webgl?[[844,390]]:[[740,320],[320,568]]):
      webgl?[[740,320]]:[[740,320],[320,568],[1280,720]]
    for(const [width,height] of screens){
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
            g.bot=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            g.time=60
            const d=window.defense=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
            Object.assign(g.player,{x:d.x-5.5,y:d.y+4.9})
            const {x,y}=g.player
            const h=window.defender=g.heroes[${crossing?1:5}]
            Object.assign(h,{x:x+2,y:y-1.45,hp:4000,max:4000,revealed:90})
            window.caster=Object.assign(g.add(1,'minion',{x:x+2.75,y},600,1,1),{
              hp:40,lane:2,skin:'archer1',reward:{gold:49,xp:40},speed:0
            })
            window.cover=Object.assign(g.add(0,'minion',{x:x+1,y:y-4},4000,1,1),{lane:2,skin:'warrior0',speed:0})
            if(${crossing}){
              g.defend=()=>{}
              g.settings.leadAim=false
              g.settings.advanced=g.settings.tapHealthBars=true
              Object.assign(d,{x:49,y:44,focus:cover})
              Object.assign(g.player,{x:46,y:50,barrage:true,baseSpeed:0,nextShop:Infinity})
              Object.assign(h,{x:50,y:52})
              Object.assign(caster,{x:50,y:50})
              Object.assign(cover,{x:47,y:46})
            }
            window.labels=[]
            const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
            proto.fillText=function(text,x,y,...rest){
              if(/(?:draws?|risks) (tower|crystal) fire|^Last hit · |^Tower · Next/.test(text)){
                const half=this.measureText(text).width/2
                window.labels.push({text,x,y,left:x-half,right:x+half})
              }
              return draw.call(this,text,x,y,...rest)
            }
            window.advance=n=>{
              window.labels=[]
              window.frameStamp=last+n*1000/tickRate
              frame(window.frameStamp)
            }
          }`)
        await route.fulfill({response,body})
      })
      if(crossing)await p.route('**/health.js',async route=>{
        const response=await route.fetch()
        // Bar history and the input events above must use the same clock.
        const body=(await response.text()).replaceAll('now=performance.now()','now=window.frameStamp')
          .replace('const y=b.compact?.y??b.y',
          '$&;if(u.hero)(window.plates??=new Map()).set(u,b)')
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await require('./flight-fixture.js').serveFlightFixture(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      if(crossing){
        await press('#solo')
        await press('.roster button:has-text("Luban No.7")')
        await press('#practice')
        await press('.opponents [value="167"]')
        await press('.practicePicker .gold')
      }else{
        await press('#play')
        await press('.confirm button')
      }
      await p.waitForFunction(()=>!!window.advance)
      const step=n=>p.evaluate(n=>{
        const buttons=[...document.querySelectorAll('#attack,#lastHit,#attackTower')]
        const watch=new MutationObserver(()=>{})
        for(const b of buttons)watch.observe(b,{attributes:true,attributeFilter:['aria-description','data-tower-risk']})
        advance(n)
        const changes=watch.takeRecords().length
        watch.disconnect()
        const flagged=buttons.filter(b=>b.hasAttribute('data-tower-risk')).map(b=>{
          const rect=b.getBoundingClientRect(),face=b.querySelector('b')
          const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
          if(hit?.closest('button')!==b||getComputedStyle(face,'::after').content!=='"!"')throw Error(b.id+' badge or hit area')
          return b.id
        }).sort()
        return {labels,flagged,changes,cover:defense.focus===cover,
          desc:document.querySelector('#lastHit').getAttribute('aria-description')}
      },n)
      await step(crossing?0:1)
      if(process.env.CAPTURE){
        // Stream visible actors through the bounded loader while time is frozen.
        if(!webgl)await p.evaluate(()=>{game.onReplayAsset=()=>advance(0);advance(0)})
        await p.waitForLoadState('networkidle')
        await p.evaluate(()=>{game.onReplayAsset=null})
      }
      if(crossing){
        const clear=await step(0)
        assert.deepEqual(clear.flagged,['attack'])
        assert.equal(clear.desc,'Last hit ready · 73 gold')
        await p.evaluate(async()=>{
          const {linearFlight}=await import('./flight-fixture.js')
          defender.recall=game.time+6
          linearFlight(defender,game.time+.15)
        })
        const risk=await step(1)
        assert.ok(risk.cover)
        assert.deepEqual(risk.flagged,['lastHit'])
        assert.equal(risk.desc,'Last hit ready · 73 gold · Draws tower fire')
        assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-crossing-'+width+'.png'})
        if(width>height){
          const plate=()=>p.evaluate(()=>{
            const {rightLevel,y,bounds}=plates.get(defender)
            if(!rightLevel)throw Error('Covered level')
            const {left,k}=rightLevel
            if(left<=plates.get(game.player).bounds.right||bounds.bottom<Math.round(y)+32*k+5)
              throw Error('Covered health or recall progress')
            return {x:left+212*k,y:y+13*k}
          })
          const dial=await plate()
          for(const locked of [true,false]){
            await p.touchscreen.tap(dial.x,dial.y)
            await step(0)
            assert.equal(await p.evaluate(()=>game.lockedHero()===defender),locked)
            assert.deepEqual(await plate(),dial)
          }
        }
        await press('#lastHit')
        for(let n=0;n<5;n++)await step(5)
        assert.ok(await p.evaluate(()=>!caster.hp&&!defender.nimbus&&defender.hp<defender.max&&
          defense.focus===game.player&&cover.hp>0))
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas',risk.desc)
        await p.close()
        continue
      }
      const hot=await step(0)
      assert.ok(hot.cover)
      assert.deepEqual(hot.flagged,['attack','lastHit'])
      assert.equal(hot.desc,'Last hit ready · 73 gold · Draws tower fire')
      assert.equal(hot.changes,0)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      const risk=hot.labels.find(l=>l.text==='Marked attacks draw tower fire')
      const last=hot.labels.find(l=>l.text==='Last hit · 73g')
      assert.ok(risk&&last,JSON.stringify(hot.labels))
      assert.ok(risk.left>=0&&risk.right<=width&&risk.y>0&&risk.y<height)
      assert.ok(Math.abs(risk.y-last.y)>13||risk.right<last.left||risk.left>last.right)
      const snap=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/dive-'+name+'-'+width+(webgl?'-3d':'')+'.png'})
      }
      await snap('risk')
      // A direct portrait tap ignores the main button's saved target.
      // Mark only the enemy under cover, even with timing cues hidden.
      const portrait=p.locator('#portraits button').first(),other=p.locator('#portraits button').nth(1)
      const photo=async()=>portrait.evaluate(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        if(document.elementFromPoint(x+width/2,y+height/2)?.closest('button')!==b)
          throw Error('portrait lost its hit area')
        const badge=getComputedStyle(b.querySelector('i'),'::after')
        return {mark:b.dataset.towerRisk,title:b.title,desc:b.getAttribute('aria-description'),
          symbol:badge.content,sword:b.hasAttribute('data-attack-ready'),box:[x,y,width,height]}
      })
      await p.evaluate(()=>{
        const {x,y}=game.player
        window.alt=game.heroes[6]
        window.spawn={x:alt.x,y:alt.y,revealed:alt.revealed}
        Object.assign(alt,{x:x-1.8,y:y+1.5,revealed:90})
        advance(0)
      })
      const live=await photo()
      assert.equal(live.mark,'Draws tower fire')
      assert.equal(live.symbol,'"!"')
      assert.match(live.desc,/Draws tower fire/)
      assert.match(live.title,/Draws tower fire/)
      assert.equal(await other.getAttribute('data-attack-ready'),'')
      assert.equal(await other.getAttribute('data-tower-risk'),null)
      await snap('portraits')
      await p.evaluate(()=>{game.settings.attackTiming=false;game.lockHero(alt);advance(0)})
      const quiet=await photo()
      assert.equal(quiet.sword,false)
      assert.equal(quiet.symbol,'"!"')
      assert.deepEqual(quiet.box,live.box)
      await p.evaluate(()=>{game.lockHero(defender);advance(0)})
      const unlock=await photo()
      assert.equal(unlock.mark,undefined)
      assert.match(unlock.title,/^Unlock /)
      await p.evaluate(()=>{
        game.lockHero(null)
        game.settings.attackTiming=true
        Object.assign(alt,spawn)
        advance(0)
      })
      await p.evaluate(()=>defender.x=game.player.x-2)
      const safe=await step(1)
      assert.deepEqual(safe.flagged,['attack'])
      assert.ok(safe.labels.some(l=>l.text==='Attack draws tower fire'))
      assert.equal(safe.desc,'Last hit ready · 73 gold')
      await snap('safe')
      await p.evaluate(()=>{defender.x=game.player.x+2;game.settings.shotWarnings=false})
      const off=await step(1)
      assert.deepEqual(off.flagged,[])
      const plain=await photo()
      assert.equal(plain.mark,undefined)
      assert.ok(plain.sword)
      assert.ok(!plain.desc.includes('fire'))
      assert.ok(off.labels.every(l=>!l.text.includes('tower fire')))
      assert.equal(off.desc,'Last hit ready · 73 gold')
      await p.evaluate(()=>{game.settings.shotWarnings=true;game.settings.lastHitHints=false})
      const warning=await step(0)
      assert.deepEqual(warning.flagged,hot.flagged)
      assert.equal(warning.desc,'Draws tower fire')
      await p.evaluate(()=>{
        game.settings.lastHitHints=true
        game.player.next=game.time+.16
      })
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      const reserved=await step(1)
      assert.deepEqual(reserved.flagged,['lastHit'])
      assert.equal((await photo()).mark,'Draws tower fire')
      assert.equal(reserved.desc,'Last Hit queued · Draws tower fire')
      assert.ok(reserved.labels.some(l=>l.text==='Queued hit risks tower fire'))
      assert.equal(await p.locator('#lastHit[data-swing-queued]').count(),1)
      await snap('queued')
      await p.evaluate(()=>{defender.x=game.player.x-2})
      assert.deepEqual((await step(1)).flagged,[])
      await p.evaluate(()=>{defender.x=game.player.x+2})
      assert.deepEqual((await step(1)).flagged,['lastHit'])
      await step(2)
      await step(6)
      const fired=await step(7)
      assert.deepEqual(fired.flagged,[])
      assert.equal((await photo()).mark,undefined)
      assert.ok(fired.labels.some(l=>l.text.startsWith('Tower · Next')),JSON.stringify(fired))
      assert.ok(await p.evaluate(()=>!caster.hp&&defender.hp<defender.max&&defense.focus===game.player&&cover.hp>0))
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Attack filters, warnings, safe angle and manual tower switch passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
