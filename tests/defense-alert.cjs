const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const skillGesture=require('./skill-gesture.cjs')
async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      if(width===740)await p.route('**/health.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('function clearBars(){',
          '$& window.barBoxes=targets;window.pickBar=pickBar')
        await route.fulfill({response,body})
      })
      await require('./flight-fixture.js').serveFlightFixture(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press(width===740?'.roster button:has-text("Wukong")':'.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        window.labels=[]
        proto.fillText=function(label,...args){
          if(this.canvas.id==='overlay'){
            labels.push(label)
            if(label==='Fortified · 4s')window.timerTop=args[1]-12
            if(label==='Your hero'){
              const m=this.getTransform()
              window.alertAt={x:m.e/m.a,y:m.f/m.d}
            }
          }
          return fillText.call(this,label,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const tower=window.tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
          g.bot=()=>{}
          g.wave=Infinity
          g.time=60
          g.settings.autoAttack=false
          Object.assign(g.player,{x:tower.x-6,y:tower.y})
          window.step=n=>{while(n-->0)tick.call(g,1/30);labels.length=0}
          window.pan=()=>{g.input.camera={x:9,y:91};labels.length=0}
          step(1)
        }
      })
      await press('.confirm button')
      const check=async label=>p.waitForFunction(label=>labels.includes(label),label)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/defense-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
      }
      await check('Tower shot incoming')
      await check('~0.7s')
      await check('−513 HP')
      await check('Tower · Next ×1.6 · 1.0s')
      const remaining=await p.evaluate(()=>g.player.hp-513)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      await capture('near')
      if(width===740){
        // A brief disable leaves the next cooldown and the earlier
        // flying shot visible together. Extending it hides only the next.
        await p.evaluate(()=>{tower.stun=g.time+.4;step(0)})
        for(const label of ['Disabled · 0.4s','Tower fires in 1.0s','Tower shot incoming','~0.7s','−513 HP'])
          await check(label)
        await capture('disabled')
        await p.evaluate(()=>{tower.stun=g.time+2;step(0)})
        for(const label of ['Disabled · 2s','Tower shot incoming','~0.7s','−513 HP'])await check(label)
        assert.ok(!await p.evaluate(()=>labels.some(l=>/^Tower (fires|resumes|· Next)/.test(l))))
        await capture('extended')
        await p.evaluate(()=>{tower.stun=0})
      }
      // A visible enemy shot can remove enough protection to make the
      // tower lethal. Losing sight must remove the extra warning too.
      await p.evaluate(()=>{
        const u=g.player,enemy=g.heroes.find(h=>h.team!==u.team&&h.hero.ranged)
        window.shooter=enemy
        window.shooterOrigin={x:enemy.x,y:enemy.y,revealed:enemy.revealed,hiddenUntil:enemy.hiddenUntil}
        Object.assign(enemy,{x:u.x+4,y:u.y,revealed:g.time+2})
        Object.assign(u,{hp:310,shield:530,shieldUntil:g.time+1})
        g.shots.push({u:enemy,v:u,life:u.life,x:u.x+2,y:u.y,speed:30,handX:0,handY:0,
          damage:420,height:1,travel:2,distance:4})
        step(0)
      })
      for(const label of ['2 shots · Hero first','~0.07s','Shielded','Then Tower','~0.7s','Lethal'])await check(label)
      await capture('hero-first')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const details=p.locator('.pauseMenu dl')
      assert.match(await details.innerText(),/Hero · ~0\.07s/)
      assert.match(await details.innerText(),/Lethal · 0 HP left/)
      assert.ok(await details.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('#resume')
      await p.evaluate(()=>{shooter.revealed=0;shooter.hiddenUntil=g.time+2;step(0)})
      await check('Tower shot incoming')
      await check('Shielded')
      assert.ok(!await p.evaluate(()=>labels.some(l=>l==='Then Tower'||l==='Lethal'||l==='2 shots · Hero first')))
      await p.evaluate(()=>{g.shots.pop();Object.assign(shooter,shooterOrigin);step(0)})
      // An earlier crystal bolt spends most of the shield. Keep its
      // countdown and warn about the later tower hit at the same time.
      await p.evaluate(()=>{
        const u=g.player
        Object.assign(u,{hp:310,shield:200,shieldUntil:g.time+1})
        g.shots.push({u:g.bases[1],x:u.x+2,y:u.y,speed:30,v:u,life:u.life,damage:180})
        step(0)
      })
      for(const label of ['2 shots incoming','~0.07s','Shielded','Then Tower','~0.7s','Lethal'])await check(label)
      await capture('crossfire')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=p.locator('.pauseMenu dl')
      const rows=await stats.evaluate(dl=>Object.fromEntries([...dl.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
      assert.equal(rows['First arrival'],'Crystal · ~0.07s')
      assert.equal(rows['First shot'],'Shielded · 310 HP left')
      assert.equal(rows['Tower · ~0.7s'],'Lethal · 0 HP left')
      assert.equal(rows['Tower targeting you'],'Next ×1.6 · 1.0s')
      assert.equal(rows['Before reductions'],'821')
      assert.ok(await stats.evaluate(el=>{
        const label=[...el.querySelectorAll('dt')].find(dt=>dt.textContent==='Tower · ~0.7s')
        return label.parentNode.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1
      }))
      assert.ok(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('crossfire-stats')
      await press('#resume')
      await p.evaluate(()=>pan())
      await check('Your hero')
      await check('Tower shot ~0.7s')
      await check('Lethal')
      await capture('crossfire-away')
      const stick=touch&&await skillGesture(p,p.locator('#stick'),true)
      if(touch){await stick.down();await stick.move(32)}
      else await p.keyboard.down('d')
      await p.evaluate(()=>{
        g.input.camera=null
        const u=g.player
        window.beforeSprint={x:u.x,boots:u.boots,sprintUntil:u.sprintUntil,immune:u.immune}
        Object.assign(u,{x:tower.x-5.5,boots:1426,sprintUntil:g.time+5,shield:800,shieldUntil:g.time+.52})
        g.shots.at(-1).x=u.x+2
        step(0)
      })
      // Losing rested speed costs one tick, enough for the shield to expire.
      for(const label of ['Shielded','Then Tower','~0.6s','Lethal'])await check(label)
      await capture('sprint')
      if(touch)await stick.move(-32)
      else{await p.keyboard.up('d');await p.keyboard.down('a')}
      await p.evaluate(()=>{
        g.player.x=tower.x-3.5
        g.shots.at(-1).x=g.player.x+2
        g.player.immune=g.time+.2
        step(0)
      })
      await check('Leaving tower range')
      await p.evaluate(()=>{g.player.immune=g.time+.1;step(0)})
      await check('Tower · Next ×1.6 · 1.0s')
      assert.ok(!await p.evaluate(()=>labels.includes('Leaving tower range')))
      await capture('sprint-lock')
      if(touch)await stick.up()
      else await p.keyboard.up('a')
      await p.evaluate(()=>{
        g.shots.pop()
        Object.assign(g.player,beforeSprint,{hp:g.player.max,shield:0})
        step(0)
      })
      await check('Tower shot incoming')
      assert.ok(!await p.evaluate(()=>labels.includes('Then Tower')))
      // Change direction on the same match tick. Walking toward the
      // bolt catches it before the shield expires. Walking away breaks
      // the next lock but cannot cancel the projectile in flight.
      await p.evaluate(()=>{g.player.shield=640;g.player.shieldUntil=g.time+.65;step(0)})
      if(touch){await stick.down();await stick.move(32)}
      else await p.keyboard.down('d')
      await p.evaluate(()=>step(0))
      await check('~0.6s')
      await check('Shielded')
      await capture('approach')
      if(touch)await stick.move(-32)
      else{await p.keyboard.up('d');await p.keyboard.down('a')}
      await p.evaluate(()=>step(0))
      await check('Leaving tower range')
      await check('~1.0s')
      await check('−513 HP')
      await p.evaluate(()=>step(0))
      await check('Tower shot incoming')
      assert.ok(!await p.evaluate(()=>labels.some(s=>/^Tower · Next/.test(s))))
      await capture('withdraw')
      if(touch)await stick.up()
      else await p.keyboard.up('a')
      await p.evaluate(()=>{g.player.shield=0;step(0)})
      await check('~0.7s')
      await check('Tower · Next ×1.6 · 1.0s')
      // Re-evaluate on the same tick. A shield that lasts until the
      // impact can save the hero, while an expired one cannot.
      await p.evaluate(()=>{g.player.hp=310;step(0)})
      await check('Lethal')
      await capture('lethal')
      await p.evaluate(()=>{g.player.shield=640;g.player.shieldUntil=g.time+1;step(0)})
      await check('Shielded')
      await capture('shield')
      await p.evaluate(()=>{g.player.shieldUntil=g.time+.5;step(0)})
      await check('Lethal')
      await p.evaluate(()=>{g.player.shield=0;g.player.hp=g.player.max;step(0)})
      await check('−513 HP')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/First arrival\s*Tower · ~0\.7s/)
      const outcome=await p.locator('.pauseMenu dt',{hasText:'First shot'}).evaluate(el=>el.nextElementSibling.textContent)
      assert.equal(outcome,'−513 HP · '+remaining+' HP left')
      await press('#resume')
      await p.evaluate(()=>pan())
      await check('Your hero')
      await check('Tower shot ~0.7s')
      await check('−513 HP')
      const {x,y}=await p.evaluate(()=>alertAt)
      assert.ok(x>=0&&x+144<=width&&y>=0&&y+44<=height)
      assert.ok(!await p.evaluate(()=>labels.includes('Tower shot incoming')))
      await capture('away')
      await p.evaluate(()=>step(15))
      await check('Tower shot ~0.20s')
      // After impact, give the remaining time to the next commitment.
      await p.evaluate(()=>step(6))
      await check('Tower fires in 0.3s')
      assert.equal(await p.evaluate(()=>g.player.hp),remaining)
      assert.ok(!await p.evaluate(()=>labels.includes('−513 HP')))
      await p.evaluate(()=>{g.settings.shotWarnings=false;step(9)})
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.ok(!await p.evaluate(()=>labels.includes('Your hero')||labels.some(s=>/^−\d+ HP$/.test(s))))
      await p.evaluate(()=>{g.settings.shotWarnings=true;step(0)})
      await check('Tower shot ~0.7s')
      await p.evaluate(()=>{g.input.camera=null;step(0)})
      await check('Tower shot incoming')
      assert.ok(!await p.evaluate(()=>labels.includes('Your hero')))
      // A visible, ready tower can lock on the very step that crosses
      // the ring. Turning away removes the forecast before a tick runs.
      await p.evaluate(()=>{
        g.shots.length=0
        Object.assign(tower,{focus:null,next:0,busy:0,chain:0})
        const offset=(tower.range+2.5)*Math.SQRT1_2
        Object.assign(g.player,{x:tower.x-offset,y:tower.y+offset})
        step(0)
      })
      if(touch){await stick.down();await stick.move(28,-28)}
      else{await p.keyboard.down('w');await p.keyboard.down('d')}
      await p.evaluate(()=>step(0))
      await check('Tower fires in 0.7s')
      await capture('entry')
      if(touch)await stick.move(-32)
      else{await p.keyboard.up('w');await p.keyboard.up('d');await p.keyboard.down('a')}
      await p.evaluate(()=>{step(0);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
      assert.ok(!await p.evaluate(()=>labels.some(s=>/^Tower fires in/.test(s))))
      if(touch)await stick.up()
      else await p.keyboard.up('a')
      if(width===740){
        // Isolate a second encounter. A safe Flash avoids acquisition,
        // and a long enough Nimbus ride outlasts a committed shot.
        await p.evaluate(async()=>{
          const {linearFlight}=await import('./flight-fixture.js')
          const {shape}=await import('./aim.js')
          const u=g.player,d=tower,r=Math.hypot(d.x-u.spawn.x,d.y-u.spawn.y)
          for(const other of g.defenses)if(other!==d)other.stun=g.time+10
          g.shots.length=0
          Object.assign(d,{focus:null,next:0,busy:0,chain:0})
          Object.assign(u,{common:'flash',x:d.x+(d.x-u.spawn.x)*11.5/r,y:d.y+(d.y-u.spawn.y)*11.5/r,recall:g.time+5})
          linearFlight(u,g.time+.23)
          window.aim=v=>{
            g.input.preview=v
            g.input.shape=v?shape(u.hero,3,'flash'):null
            labels.length=0
          }
          step(1)
        })
        await check('Tower fires in 0.3s')
        await p.evaluate(()=>aim({x:Math.SQRT1_2,y:-Math.SQRT1_2}))
        // The other Mid tower still covers that landing even when
        // disabled. Its removal should clear the same held direction.
        await check('In tower range')
        await p.evaluate(()=>{
          for(const other of g.defenses)if(other!==tower&&other.kind==='tower')other.hp=0
          labels.length=0
        })
        await check('Avoids tower lock')
        assert.ok(!await p.evaluate(()=>labels.includes('Tower fires in 0.3s')))
        await p.evaluate(()=>aim({x:-Math.SQRT1_2,y:Math.SQRT1_2}))
        await check('In tower range')
        await p.evaluate(()=>aim(null))
        await check('Tower fires in 0.3s')
        await p.evaluate(()=>step(25))
        await check('Leaving tower range')
        const chase=await p.evaluate(async()=>{
          const {homingArrival}=await import('./homing-arrival.js')
          const s=g.shots.find(s=>s.u===tower&&s.v===g.player)
          return {now:g.time,end:s.expires,arrival:homingArrival(s,g.time),warning:labels.includes('Tower shot incoming')}
        })
        assert.ok(chase.now<chase.end&&chase.end<chase.arrival)
        assert.equal(chase.warning,false)
        assert.ok(!await p.evaluate(()=>labels.some(l=>/^Tower · Next/.test(l))))
        await capture('nimbus')
        // The rider is one step from leaving. A nearby arrow can
        // ground him before that step unless immunity blocks it.
        await p.evaluate(()=>{
          const u=g.player,e=g.heroes[5],r=Math.hypot(u.x-u.spawn.x,u.y-u.spawn.y)
          g.shots.length=0
          window.arrow=gap=>{
            const x=u.x+(u.spawn.x-u.x)*gap/r,y=u.y+(u.spawn.y-u.y)*gap/r
            Object.assign(e,{x,y,revealed:g.time+5})
            g.shots[0]={u:e,v:u,life:u.life,x,y,handX:x,speed:18,hitRadius:.3,damage:100}
          }
          arrow(.7)
          u.immune=g.time+.1
          labels.length=0
        })
        await check('Leaving tower range')
        await p.evaluate(()=>{g.player.immune=0;labels.length=0})
        await check('Tower · Next ×1.6 · 0.5s')
        assert.ok(!await p.evaluate(()=>labels.includes('Leaving tower range')))
        await capture('grounded')
        // The tower's cooldown continues after the disable ends.
        // Extending Disrupt before the next paint cancels that warning.
        await p.evaluate(()=>{tower.stun=g.time+5/30;labels.length=0})
        await check('Disabled · 0.17s')
        await check('Tower fires in 0.5s')
        await capture('cooldown')
        // A slower arrow from behind won't interrupt this ride. An
        // arrow from ahead reaches the rider in five simulation ticks.
        await p.evaluate(()=>{tower.stun=g.time+10;arrow(-6);labels.length=0})
        await check('Disabled · 10s')
        assert.ok(!await p.evaluate(()=>labels.some(l=>/^Tower (fires|resumes)/.test(l))))
        const flight=p.locator('#status>span[data-recall]')
        await p.waitForFunction(()=>document.querySelector('#status>span[data-recall="active"]')?.textContent.startsWith('Nimbus Cloud'))
        await p.evaluate(()=>arrow(6))
        await p.waitForFunction(()=>document.querySelector('#status>span[data-recall="danger"]')?.textContent.endsWith('Hit in 0.2s'))
        // The wider warning can arrive after the first measurement.
        // Leave room for the archer to the left of the cloud.
        await p.waitForFunction(()=>document.querySelector('#status>span[data-recall="danger"]')?.getBoundingClientRect().left>320)
        const box=await flight.boundingBox()
        assert.ok(box.x+box.width<600&&box.y>180&&box.y+box.height<230)
        await capture('flight')
        await p.evaluate(()=>{tower.fortifiedUntil=g.time+4;labels.length=0})
        await check('Fortified · 4s')
        await check('Disabled · 10s')
        const plate=await p.evaluate(()=>{
          const b=barBoxes.find(b=>b.u===tower)
          return {timerTop,bottom:b.bottom,strip:document.querySelector('#buffs').getBoundingClientRect().bottom,
            target:pickBar((b.left+b.right)/2,(b.top+b.bottom)/2,true)?.u===tower}
        })
        assert.ok(plate.timerTop>plate.strip&&plate.bottom<92&&plate.target,JSON.stringify(plate))
        await capture('timers')
        await p.evaluate(()=>step(5))
        await p.waitForFunction(()=>document.querySelector('#status>span[data-recall="broken"]')?.textContent==='Flight interrupted · Hit')
        assert.ok(await flight.isVisible())
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'damage, protection, impact, stats, camera pan, next shot, settings and return passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
