const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height,id,variant=''){
  const wukong=id===167,arthur=id===166,push=variant==='push'
  const split=variant==='split'||variant==='shadow'
  const strike=variant==='strike'||variant==='landing'
  const globalShot=variant==='rocket'||variant==='sunArrow'
  const landing={judgment:15,grenade:18,afterglow:23,air:22,gold:24,winter:21,prison:36}[variant]
  const thunder=['wish','wide'].includes(variant)
  const punch=variant==='punch'||variant==='enhanced'
  const spear=id===538
  const warrior=variant==='armorBlast'||variant==='armorBurn'
  const mech=id===114
  const hammer=variant==='quake'||variant==='hurricaneDash'
  const halberd=variant==='thrust'||variant==='halberdSweep'
  const dian=id===129
  const magma=variant==='magma'||variant==='magmaRam'
  const tremor=variant==='tremor'||variant==='tremorFinish'
  const burstRam=variant==='burstRam'||variant==='ramEdge'
  const blaze=variant==='thunderblaze'||variant==='blazeEdge'
  const millennium=variant==='echoBolt'||variant==='echoLand'
  const vaultBlock=variant==='volleyVault'
  const sweepBlock=vaultBlock||variant==='volleyBlaze'||variant==='cinderStaff'
  const bladeBlock=variant==='brandStaff'||variant==='brandBlaze'
  const movingBlock=bladeBlock||sweepBlock,staff=variant==='brandStaff'||variant==='cinderStaff'
  const bladeMarch=variant==='brandMarch'||variant==='tempestMarch'
  const melee=millennium||blaze||burstRam||tremor||magma||dian||halberd||hammer||mech||warrior||spear||punch||['swing','arc','follow'].includes(variant)
  const touch=width<1000,spell=[153,184,142,106,174,109,193].includes(id),tempest=variant==='tempest'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>touch?p.tap(s):p.click(s)
  // Keep the real attacks, damage, renderer and input. Fix the lineup
  // and advance one frame at a time to catch the short flight window.
  if(movingBlock||variant==='sealApproach'||burstRam||tremor||halberd||variant==='magmaRam'||variant==='leapFury'||variant==='wildfireStun'||variant==='armorBlast'||variant==='mechSlam')await p.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){','$& window.barBoxes=targets')
    await route.fulfill({response,body})
  })
  if((variant==='vaultClear'||variant==='whirlApproach'||variant==='sealApproach')&&!webgl){
    // Hold the lane rig back until both temporary markers have painted.
    await p.route('**/assets/warrior1.json',route=>route.abort())
    await p.route('**/actor-marker.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('ctx.arc(x,y,r,',`
        if(u===window.walker)window.walkIcon={x,y,r}
        if(u===window.blocker)window.blockIcon={x,y,r}
        $&`)
      await route.fulfill({response,body})
    })
  }
  if((variant==='whirlApproach'||variant==='sealApproach')&&!webgl)await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('const playerBody=sorted.find','const playerBody=window.playerBody=sorted.find')
    await route.fulfill({response,body})
  })
  if(variant==='excalibur')await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('placeUnitBars(otherBars,occupied,w,h)',`
      $&
      window.towerPlate=otherBars.find(b=>b.u.kind==='tower'&&b.u.team===1&&b.body?.left<w&&b.x>w/2&&b.y>0&&b.y<200)
      window.heroPlates=sorted.map(b=>b.bounds)`)
    await route.fulfill({response,body})
  })
  if(movingBlock||variant==='armorBlast'||variant==='magmaRam'||variant==='vaultClear')await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function rememberHit(u,x,y,r){',
      `$& if(u===window.${movingBlock?'other':'caster'}||u===window.walker)window.soldierBody={x,y,r,pick:enemyContact}`)
    await route.fulfill({response,body})
  })
  await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const teams=[[push?166:169,id,arthur||push?193:166,id===184?106:184,wukong?193:167],[movingBlock?(staff||vaultBlock?167:537):id===118?193:118,152,153,105,id===142?106:142]]
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.settings.autoAttack=false
        g.time=60
        Object.assign(g.player,{x:50,y:50})
        window.advance=n=>{window.labels=[];window.white=0;frame(last+n*1000/tickRate)}
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await press(push?'.roster button:has-text("Arthur")':'.roster button:has-text("Hou Yi")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.advance)
  await p.evaluate(async variant=>{
    const atlas=await (await fetch('./assets/bars.json')).json()
    const proto=CanvasRenderingContext2D.prototype,{fillText,drawImage}=proto
    proto.fillText=function(text,...args){
      if(String(text).startsWith('Last hit · ')||text==='Target falls first'||text==='Minion leaving range')labels.push(text)
      return fillText.call(this,text,...args)
    }
    proto.drawImage=function(img,...args){
      if(img.src?.endsWith('/bars.png')&&atlas.Battle_whiteHp2.every((n,i)=>n===args[i]))window.white++
      return drawImage.call(this,img,...args)
    }
    const creep=(x,y,hp,gold)=>Object.assign(game.add(1,'minion',{x,y},600,10,2),{
      hp,lane:2,skin:gold===49?'archer1':'warrior1',reward:{gold,xp:40},speed:0
    })
    window.caster=creep(53,49,38,49)
    window.other=creep(47,52,50,42)
    window.ally=game.heroes[1]
    Object.assign(ally,{x:47,y:49,barrage:ally.hero.id===112,ranks:[1,1,1]})
    window.primary=caster
    if(['wish','wide','echo'].includes(variant)){
      caster.y={wish:50.65,wide:51.75,echo:52.3}[variant]
      window.primary=creep(53,variant==='echo'?47:49,600,42)
      if(variant!=='wish')ally.legacyUntil=65
      if(variant!=='echo')ally.thunderHit=65
    }
    if(variant==='crossing'||primary!==caster){
      if(variant==='crossing')caster.y={174:50.3,109:51.65,110:50.55,112:50.2}[ally.hero.id]
      if(ally.hero.id===110||ally.hero.id===112)window.primary=creep(53,49,600,42)
      Object.assign(game.add(0,'minion',{x:53,y:caster.y-2.95},600,0,1),{
        lane:2,skin:'warrior1',speed:0
      })
    }
    if(variant==='bounce')window.relay=creep(51,49,600,42)
    if(variant==='push'){
      Object.assign(caster,{x:52,y:50})
      Object.assign(ally,{x:48,y:50})
      other.hp=0
    }else if(variant==='punch'||variant==='enhanced'){
      ally.x=51
      if(variant==='enhanced'){
        // Outside the ordinary 1.5-unit half width, inside the 1.75-unit enhanced box.
        ally.y=50.6
        ally.thunderHit=65
        window.primary=creep(53,ally.y,600,42)
      }
    }else if(ally.hero.id===537&&primary===caster&&!['judgment','thunderblaze','blazeEdge','echoBolt','echoLand'].includes(variant)){
      window.primary=creep(53,49.7,600,42)
      if(variant==='legacy')ally.legacyUntil=65
      else ally.thunderHit=65
    }
    advance(1)
  },variant)
  await p.waitForLoadState('networkidle')
  const step=n=>p.evaluate(n=>{
    advance(n)
    return {white,labels,desc:document.querySelector('#lastHit').getAttribute('aria-description'),
      flying:game.shots.filter(s=>s.thunder).length+game.strafes.length+game.feathers.filter(f=>!f.hand).length+
        game.daggers.filter(s=>!s.drawing).length+game.oakBolts.length+game.dajiShots.filter(s=>!s.drawing).length+Number(ally.blade?.x!=null)+
        Number(game.notes.some(n=>!n.drawing&&n.u===ally))+Number(ally.fan?.x!=null)+Number(game.fireballs.some(p=>p.launched&&p.u===ally))+
        game.warnings.filter(w=>w.kind==='breeze'&&w.strike?.u===ally).length}
  },n)
  const capture=async name=>{
    const label=movingBlock||bladeMarch||variant==='excalibur'||variant.endsWith('Approach')||variant.startsWith('cudgel')||variant.startsWith('vault')||millennium||blaze||burstRam||tremor||magma||dian||halberd||hammer||mech||warrior||spear||punch||strike||split||globalShot||thunder||push||variant==='judgment'||variant==='beam'||variant==='volley'?variant+'-':variant==='crossing'&&(id===110||id===112)?id+'-':''
    if(process.env.CAPTURE)await p.screenshot({path:'.work/farm-'+label+name+'-'+width+'.png'})
  }
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  if(push){
    // At the first pulse a 32 HP survivor will be outside the
    // ordinary melee swing. With immunity to control the swing lands.
    await p.evaluate(()=>{
      if(!game.cast(ally,1,{x:1,y:0,distance:4}))throw Error('Judgment')
      caster.hp=game.judgments[0].power+32
      caster.indomitable=game.time+1
    })
    const steady=await step(5)
    assert.equal(steady.desc,'Last hit ready · 63 gold')
    await p.evaluate(()=>{caster.indomitable=0})
    const leaving=await step(1)
    assert.equal(leaving.white,0)
    assert.equal(leaving.desc,'Minion leaving range',JSON.stringify(leaving))
    assert.deepEqual(leaving.labels,[leaving.desc])
    await capture('escape')
    if(touch)await press('#lastHit')
    else await p.keyboard.press('z')
    await step(1)
    assert.ok(await p.evaluate(()=>game.shots.some(s=>s.u===game.player&&s.v===caster)))
    await step(7)
    assert.ok(await p.evaluate(()=>caster.hp===32&&caster.x>54&&!game.fx.some(f=>f.lastHit)))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','Judgment melee miss and range warning passed')
    await p.close()
    return
  }
  if(movingBlock){
    assert.ok(await p.evaluate(({staff,bladeBlock,vaultBlock})=>{
      Object.assign(caster,{x:bladeBlock?56:54,y:51.5})
      Object.assign(other,{x:47,y:48})
      Object.assign(ally,{x:48,y:caster.y})
      window.blocker=Object.assign(game.heroes.find(e=>e.team===caster.team),{
        x:ally.x+3,y:caster.y+(vaultBlock?.5:bladeBlock?staff?1:.5:0),ranks:[1,1,1],revealed:game.time+3
      })
      return game.cast(ally,bladeBlock?0:staff?1:2,{x:1,y:0,distance:6})
    },{staff,bladeBlock,vaultBlock}))
  }else if(bladeMarch){
    assert.ok(await p.evaluate(slash=>{
      Object.assign(ally,{x:caster.x-4,y:caster.y-(slash?2.8:1.9)})
      return game.cast(ally,Number(slash),{x:1,y:0})
    },variant==='tempestMarch'))
  }else if(strike){
    assert.ok(await p.evaluate(landing=>{
      if(landing)ally.y=caster.y-2.6
      return game.cast(ally,2,{x:1,y:0})
    },variant==='landing'))
  }else if(split){
    const before=await step(0)
    assert.equal(before.white,2)
    assert.equal(before.desc,'Last hit ready · 63 gold')
    await capture('before')
    await p.evaluate(variant=>{
      ally.x=52
      if(!game.cast(ally,0,{x:1,y:0}))throw Error('Split')
      if(variant==='shadow'){
        const cut=game.queue.find(j=>j.fn.field?.kind==='split')
        caster.hp=cut.fn.field.power+38
      }
    },variant)
  }else if(globalShot){
    assert.ok(await p.evaluate(()=>{
      window.blocker=Object.assign(game.heroes[5],{x:caster.x,y:caster.y,revealed:70})
      return game.cast(ally,ally.hero.id===112?1:2,{x:1,y:0})
    }))
    await step(id===112?4:7)
  }else if(variant==='volley'){
    assert.ok(await p.evaluate(()=>game.cast(ally,2,{x:1,y:0,distance:6})))
    for(const n of [7,7,7,3])await step(n)
  }else if(variant==='beam'){
    const before=await step(0)
    assert.equal(before.desc,'Last hit ready · 63 gold')
    assert.ok(await p.evaluate(()=>game.cast(ally,2,{x:1,y:0,distance:6})))
    // The first pulse beats a new tap. Rotating the strip away
    // makes the original archer available again on the next tick.
    const first=await step(1)
    assert.equal(first.desc,'Last hit ready · 54 gold')
    await p.evaluate(()=>{ally.face={x:0,y:-1}})
    const turned=await step(1)
    assert.equal(turned.white,2)
    assert.equal(turned.desc,'Last hit ready · 63 gold')
    await p.evaluate(()=>{ally.face={x:1,y:0}})
  }else if(wukong||arthur||melee){
    const before=await step(0)
    assert.equal(before.white,2)
    assert.deepEqual(before.labels,['Last hit · 63g'])
    await capture('before')
    if(variant==='arc'){
      await p.evaluate(()=>game.player.next=game.time+.16)
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      assert.equal((await step(1)).desc,'Last Hit queued')
      assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster))
    }
    assert.ok(await p.evaluate(variant=>{
      if(variant==='wildfire'||variant==='wildfireStun'){
        Object.assign(ally,{x:43,stacks:3,willUntil:game.time+5})
        game.attack(ally,caster)
        const fire=game.queue.find(job=>job.fn.wildfire).fn.wildfire
        for(let n=0;n<4;n++)advance(6)
        for(let n=0;n<10&&!fire.origin;n++)advance(1)
        if(variant==='wildfireStun')Object.assign(ally,{x:46,y:54,stun:game.time+1})
        return !!fire.origin&&!fire.seen.has(caster)&&caster.hp===38
      }
      if(variant==='vaultEntry'||variant==='vaultClear'){
        const clear=variant==='vaultClear'
        Object.assign(ally,{x:48,y:clear?47.8:47.35})
        const walker=clear?Object.assign(game.add(1,'minion',{x:51.5,y:46.75},600,10,2),
          {lane:2,skin:'warrior1'}):caster
        walker.speed=3.5
        if(clear)window.walker=walker
        window.blocker=Object.assign(game.add(0,'minion',{x:walker.x,y:walker.y-2.7},4000,0,1),
          {lane:2,skin:'warrior1',speed:0})
        game.bot=(e,dt)=>{if(e===walker)game.constructor.prototype.bot.call(game,e,dt)}
        return game.cast(ally,1,{x:1,y:0})&&!!ally.sweepDash
      }
      if(variant==='cudgelEntry'||variant==='cudgelLate'){
        const gap=variant==='cudgelEntry'?4.2:4.54
        Object.assign(ally,{x:caster.x-Math.sqrt(gap*gap-1.2*1.2),y:caster.y-1.2})
        if(!game.cast(ally,2,{x:1,y:0}))return false
        advance(2)
        caster.speed=3.5
        Object.assign(game.add(0,'minion',{x:caster.x-3,y:caster.y},4000,0,1),
          {lane:2,skin:'warrior1',speed:0})
        game.bot=(e,dt)=>{if(e===caster)game.constructor.prototype.bot.call(game,e,dt)}
        return game.pulseFields.some(f=>f.u===ally&&f.center&&!f.seen.has(caster))
      }
      if(variant==='echoBolt'||variant==='echoLand'){
        const landing=variant==='echoLand'
        Object.assign(ally,{x:55,y:46})
        // The first attack spends its visit while the soldier is protected.
        // Leave the tap competing with the next bolt or the landing shock.
        caster.invulnerable=game.time+(landing?1.25:.07)
        if(!game.cast(ally,2,{x:1,y:0}))return false
        for(let n=landing?39:3;n>0;n-=6)advance(Math.min(n,6))
        return ally.thunderCast.struck.has(caster)&&caster.hp===38
      }
      if(variant==='thunderblaze'||variant==='blazeEdge'){
        Object.assign(ally,{x:47.5,y:variant==='blazeEdge'?47.5:49})
        return game.cast(ally,0,{x:1,y:0})&&!!ally.lightningDash
      }
      if(variant==='burstRam'||variant==='ramEdge'){
        Object.assign(ally,{x:56.5,y:variant==='ramEdge'?50.75:49})
        return game.cast(ally,0,{x:-1,y:0})&&!!ally.sweepDash
      }
      if(variant==='tremor'||variant==='tremorFinish'){
        const finish=variant==='tremorFinish'
        Object.assign(ally,{x:56.5,y:49})
        if(finish)caster.hp=caster.max=2000
        if(!game.cast(ally,2,{x:-1,y:0,distance:1}))return false
        for(let n=finish?72:18;n>0;n-=6)advance(Math.min(n,6))
        if(finish)Object.assign(caster,{hp:38,max:600})
        return caster.hp===38&&ally.tremor?.stage===(finish?2:0)
      }
      if(variant==='magma'||variant==='magmaRam'){
        const ram=variant==='magmaRam'
        Object.assign(ally,{x:56.5,y:49})
        if(ram)caster.indomitable=game.time+2
        if(!game.cast(ally,1)||ram&&!game.cast(ally,0,{x:0,y:1}))return false
        for(let n=25;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&!!ally.magma&&(ram?caster.x===53:caster.x>53)
      }
      if(variant==='cleave'||variant==='cleaveCharge'){
        const charge=variant==='cleaveCharge'
        Object.assign(ally,{x:charge?48.5:51,y:49})
        const lock=charge?Object.assign(game.add(1,'minion',{x:53,y:50},2000,10,2),{
          lane:2,skin:'warrior1',speed:0
        }):caster
        if(!game.cast(ally,0))return false
        game.attack(ally,lock)
        return caster.hp===38&&ally.dianMotion?.charge===charge
      }
      if(variant==='outburst'||variant==='leapFury'){
        const leap=variant==='leapFury'
        Object.assign(ally,{x:leap?58:56.5,y:49})
        if(!game.cast(ally,leap?2:1,{x:-1,y:0,distance:5}))return false
        for(let n=leap?13:3;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&game.queue.some(j=>j.u===ally&&j.fn.field?.kind==='dian')
      }
      if(variant==='thrust'||variant==='halberdSweep'){
        const sweep=variant==='halberdSweep'
        Object.assign(ally,{x:sweep?57:56.5,y:49})
        if(!game.cast(ally,sweep?2:0,{x:-1,y:0,distance:2}))return false
        for(let n=sweep?58:15;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&!!ally.halberdSlash&&!!ally.halberdSlash.sweep===sweep
      }
      if(variant==='quake'||variant==='hurricaneDash'){
        const dash=variant==='hurricaneDash',aim={x:dash?1:-1,y:0}
        Object.assign(ally,{x:dash?46.25:55.5,y:49})
        if(!game.cast(ally,dash?2:1,aim)||dash&&!game.cast(ally,0,aim))return false
        for(let n=dash?7:17;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&!!(dash?ally.hurricane:ally.quake)
      }
      if(variant==='mechSlam'||variant==='roboSmash'){
        const slam=variant==='mechSlam'
        Object.assign(ally,slam?{x:53,y:46}:{x:56,y:49})
        if(!game.cast(ally,slam?0:1,{x:-1,y:0}))return false
        if(slam){game.attack(ally,caster);advance(6)}
        advance(4)
        return caster.hp===38&&!!(slam?ally.mechJump:ally.claw)
      }
      if(variant==='armorBlast'||variant==='armorBurn'){
        const burn=variant==='armorBurn'
        Object.assign(ally,{x:burn?53:54,y:burn?51:53})
        if(burn)caster.invulnerable=game.time+1.1
        if(!game.cast(ally,2))return false
        for(let n=burn?40:25;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&ally.warrior?.count===Number(burn)
      }
      if(variant==='roarSpin'||variant==='roarBurn'){
        const spin=variant==='roarSpin'
        Object.assign(ally,{x:spin?51:49,y:49})
        if(!game.cast(ally,2,{x:-1,y:0}))return false
        for(let n=spin?15:42;n>0;n-=6)advance(Math.min(n,6))
        if(!game.cast(ally,2,{x:1,y:0}))return false
        if(!spin){
          caster.invulnerable=game.time+.45
          for(const n of [6,6,3])advance(n)
        }
        return caster.hp===38&&game.queue.some(job=>job.fn.spearBurn&&job.fn.field.circle===spin)
      }
      if(variant==='starPass'||variant==='starReturn'){
        const back=variant==='starReturn'
        Object.assign(ally,{x:48,y:47})
        if(back)caster.invulnerable=game.time+.95
        if(!game.cast(ally,2,{x:1,y:0}))return false
        // Let the opening pass and all four stabs spend their visits
        // before testing the return against the now exposed soldier.
        for(let n=back?29:9;n>0;n-=6)advance(Math.min(n,6))
        return caster.hp===38&&!!ally.star?.hit
      }
      if(variant==='cloudTrail'||variant==='cloudSlash'){
        const trail=variant==='cloudTrail'
        Object.assign(ally,trail?{x:55,y:49}:{x:47,y:47})
        if(!game.cast(ally,1,{x:trail?-1:1,y:0}))return false
        if(!trail)advance(4)
        return !!ally.cloudStrike&&!ally.cloudStrike.seen.has(caster)
      }
      if(ally.hero.id===538){
        ally.x=49
        if(variant==='moonSecond')caster.immune=game.time+.16
        if(!game.cast(ally,0,{x:1,y:0}))return false
        if(variant==='moonSecond'){
          advance(4)
          return caster.hp===38&&caster.stun>game.time
        }
        return true
      }
      if(variant==='punch'||variant==='enhanced'){
        game.attack(ally,primary)
        return !!ally.thunderWindup?.melee
      }
      if(['swing','arc','follow'].includes(variant)){
        ally.x=51
        if(variant==='arc'){
          window.primary=Object.assign(game.add(1,'minion',{x:53,y:49.7},600,10,2),{
            lane:2,skin:'warrior1',speed:0
          })
        }
        if(variant==='follow')ally.empowered=game.time+5
        game.attack(ally,primary)
        return !!ally.tempestDash?.shot||game.shots.some(s=>s.u===ally&&s.meleeAt)
      }
      if(variant==='whirlApproach'||variant==='sealApproach'){
        const seal=variant==='sealApproach'
        const x=caster.x-Math.sqrt(3.94*3.94-1.4*1.4),y=caster.y-1.4
        Object.assign(ally,{x:seal?x-3:x,y})
        if(seal)Object.assign(game.heroes.find(h=>h.team===caster.team),{x,y,revealed:game.time+5})
        if(!game.cast(ally,seal?2:1,{x:1,y:0}))return false
        if(seal){advance(6);advance(5)}
        caster.speed=3.5
        window.blocker=Object.assign(game.add(0,'minion',{x:caster.x-3,y:caster.y},4000,0,1),
          {lane:2,skin:'warrior1',speed:0})
        game.bot=(e,dt)=>{if(e===caster)game.constructor.prototype.bot.call(game,e,dt)}
        return caster.hp===38&&!!(seal?game.pulseFields.find(f=>f.kind==='seal'):ally.whirls)
      }
      if(variant==='excalibur'){
        Object.assign(ally,{x:49,y:caster.y-2})
        Object.assign(game.heroes[5],{x:caster.x+1.5,y:ally.y,revealed:game.time+5})
        if(!game.cast(ally,2,{x:1,y:0}))return false
        advance(5)
        return !!ally.excalibur&&!game.pulseFields.length
      }
      if(variant==='whirl'){
        ally.x=49
        if(!game.cast(ally,1))return false
        Object.assign(ally,{x:50.5,y:47})
        return true
      }
      if(variant==='seal'){
        ally.x=48
        const target=game.heroes.find(h=>h.team===caster.team)
        Object.assign(target,{x:caster.x,y:caster.y,revealed:game.time+5})
        caster.x+=4
        if(!game.cast(ally,2,{x:1,y:0}))return false
        advance(6)
        advance(5)
        caster.x-=4
        return !!game.pulseFields.find(f=>f.kind==='seal')
      }
      if(variant==='charge'){
        ally.charge=game.time+3
        game.attack(ally,caster)
        return !!ally.chargeDash
      }
      ally.x=variant==='slam'?50:48
      if(variant==='staff'){
        ally.empowered=game.time+5
        game.attack(ally,caster)
        return !!ally.staffDash
      }
      return game.cast(ally,variant==='slam'?2:1,{x:1,y:0})
    },variant))
  }else if(id===118){
    // Use the real opening hit and timer. Set up two finishable
    // soldiers ten ticks before the blast. A tap still beats it by one tick.
    assert.ok(await p.evaluate(slot=>{
      caster.hp=caster.max=2000
      if(!game.cast(ally,slot,{x:1,y:0,distance:6}))return false
      const ticks=slot?157:95
      for(let i=0;i<ticks;i++)game.tick(1/30)
      const deadline=slot?game.timeFields[0]?.until:caster.bomb?.until
      if(!caster.hp||caster.hp===caster.max||Math.round((deadline-game.time)*30)!==10)return false
      caster.hp=38
      return true
    },variant==='lapse'?2:0))
  }else if(landing){
    assert.ok(await p.evaluate(slot=>{
      // Keep the second soldier out of an immediate shield burst.
      if(ally.hero.id===152)Object.assign(ally,{shield:0,combatUntil:game.time+5})
      game.sample=values=>values.includes(caster)?caster:values.at(-1)
      return game.cast(ally,slot,{x:1,y:0,distance:6})
    },{judgment:1,grenade:0,afterglow:1,air:2,gold:0,winter:2,prison:1}[variant]))
  }else if(spell)assert.ok(await p.evaluate(i=>game.cast(ally,i,{x:1,y:0,distance:6}),Number(tempest||id===153||id===184||variant==='breeze'||variant==='cinders')))
  else await p.evaluate(()=>game.attack(ally,primary))
  let info=await step(id===118?0:1)
  assert.equal(info.flying,0)
  if(!split&&!wukong&&!arthur&&!melee&&variant!=='beam'&&variant!=='legacy'&&variant!=='echo'||variant==='slam'){
    assert.equal(info.white,2,JSON.stringify(info))
    assert.deepEqual(info.labels,['Last hit · 63g'])
    if(globalShot||variant==='volley'||thunder||variant==='crossing'||id===153||id===106||id===142||id===118||id===184){
      assert.equal(info.desc,'Last hit ready · 63 gold')
      await capture('before')
    }
  }
  if(movingBlock){
    for(let left=vaultBlock?23:bladeBlock?2:staff?5:25;left>0;left-=6)info=await step(Math.min(6,left))
    assert.equal(info.flying,vaultBlock?0:1)
    assert.equal(info.desc,'Last hit ready · 63 gold')
    await capture('before')
    assert.ok(await p.evaluate(({staff,vaultBlock})=>{
      if(vaultBlock){
        Object.assign(game.add(0,'minion',{x:blocker.x,y:blocker.y+1.3},4000,0,1),{
          lane:2,skin:'warrior1',speed:0
        })
        return game.cast(blocker,1,{x:0,y:1})
      }
      if(!staff)return game.cast(blocker,0,{x:0,y:1})
      const lock=Object.assign(game.add(0,'minion',{x:blocker.x,y:blocker.y+5.5},4000,0,1),{
        lane:2,skin:'warrior1',speed:0
      })
      blocker.empowered=game.time+4
      game.attack(blocker,lock)
      return !!blocker.staffDash
    },{staff,vaultBlock}))
    info=await step(vaultBlock?2:1)
    if(vaultBlock)assert.ok(info.flying===1&&await p.evaluate(()=>!!blocker.leap))
    // The blocker still occupies the path, but will step clear
    // before the committed arrow, blade or orb reaches the crossing.
    assert.ok(await p.evaluate(width=>blocker.y-ally.y<width&&!ally.blade?.seen.size&&caster.hp===38,
      bladeBlock?1.5:staff?.75:1))
  }else if(bladeMarch){
    info=await step(2)
    assert.equal(info.desc,'Last hit ready · 63 gold')
    await capture('before')
    await p.evaluate(()=>{
      caster.speed=3.5
      Object.assign(game.add(0,'minion',{x:caster.x,y:caster.y-4},4000,0,1),{lane:2,skin:'warrior1',speed:0})
      game.bot=(e,dt)=>{if(e===caster)game.constructor.prototype.bot.call(game,e,dt)}
    })
    info=await step(1)
    assert.ok(await p.evaluate(edge=>caster.y-ally.y>edge&&caster.hp===38,variant==='tempestMarch'?2:1.5))
  }else if(strike){
    await capture('before')
    if(variant==='landing'){
      // Miss the entire dash, then enter the stationary box once
      // the caster has landed. A stun no longer cancels this scan.
      for(const n of [6,6,4])info=await step(n)
      assert.equal(info.white,2)
      assert.equal(info.desc,'Last hit ready · 63 gold')
      await p.evaluate(()=>{
        if(ally.strike)throw Error('Expected Strike to have landed')
        ally.stun=game.time+1
        // Move after this tick's scan, as a walking soldier would.
        game.bot=e=>{if(e===caster)e.y=ally.y+2.45}
      })
      info=await step(1)
      assert.ok(await p.evaluate(()=>caster.y===ally.y+2.45))
    }else{
      info=await step(7)
      info=await step(2)
    }
    assert.ok(await p.evaluate(()=>caster.hp===38))
  }else if(split){
    if(variant==='shadow'){
      info=await step(6)
      assert.equal(info.desc,'Last hit ready · 63 gold')
      assert.equal(info.white,2)
      info=await step(1)
    }
    assert.ok(await p.evaluate(()=>caster.hp>0))
  }else if(globalShot){
    info=await step(1)
    assert.equal(info.desc,'Last hit ready · 54 gold')
    await p.evaluate(()=>{blocker.y+=4})
    const clear=await step(1)
    assert.equal(clear.white,2)
    assert.equal(clear.desc,'Last hit ready · 63 gold')
    await p.evaluate(()=>{blocker.y=caster.y})
    info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp===38))
  }else if(variant==='volley'){
    info=await step(1)
    assert.equal(info.flying,1)
    assert.equal(info.desc,'Last hit ready · 54 gold')
    // Both arrows stop at a healthy hero. Leave just enough HP for
    // the first hit to expose the archer to the second arrow.
    await p.evaluate(()=>{window.blocker=Object.assign(game.heroes[5],{x:50,y:49})})
    const blocked=await step(1)
    assert.equal(blocked.white,2)
    assert.equal(blocked.desc,'Last hit ready · 63 gold')
    await p.evaluate(()=>{blocker.hp=1})
    info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp===38&&blocker.hp===1))
  }else if(variant==='beam'){
    assert.ok(await p.evaluate(()=>caster.hp===38&&ally.beam>game.time))
  }else if(wukong||arthur||melee){
    if(variant==='slam')info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp===38))
  }else if(id===118){
    info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp===38))
  }else if(landing){
    // A fresh tap takes nine ticks. The blast wins the tied tick.
    for(let left=landing-11;left>0;left-=7)info=await step(Math.min(7,left))
    assert.equal(info.white,2)
    assert.equal(info.desc,'Last hit ready · 63 gold')
    await capture('before')
    info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp===38))
  }else if(variant==='legacy'||variant==='echo'){
    assert.ok(await p.evaluate(()=>ally.thunderWindup?.legacy&&caster.hp===38))
    info=await step(1)
    assert.equal(info.flying,0)
  }else if(thunder){
    for(let i=0;i<12&&!info.flying;i++)info=await step(1)
    assert.equal(info.flying,1)
    await p.evaluate(variant=>{
      // Remove the separate lock for the wave cases. Walking starts
      // outside even the widest slice, or outside the first arc.
      primary.life++
      caster.speed=3.5
      game.bot=(e,dt)=>{if(e===caster)game.constructor.prototype.bot.call(game,e,dt)}
    },variant)
    info=await step(1)
    assert.ok(await p.evaluate(variant=>{
      const edge={wish:1.4,wide:2.5}[variant]
      return caster.y-primary.y>edge&&caster.hp===38
    },variant))
  }else if(variant==='crossing'&&!spell){
    // Start outside the strip and approach it from the release tick.
    await p.evaluate(()=>{
      game.bot=(e,dt)=>{
        if(e!==caster||!game.strafes.length&&!game.feathers.some(p=>!p.hand))return
        caster.speed=3.5
        game.constructor.prototype.bot.call(game,e,dt)
      }
    })
    for(let i=0;i<8&&!info.flying;i++)info=await step(1)
    assert.equal(info.flying,1)
    assert.ok(await p.evaluate(()=>{
      const dart=game.feathers[0]
      const edge=ally.y+(dart?dart.width-dart.side:1)
      return caster.y>edge&&caster.y<edge+.2&&caster.hp===38
    }))
  }else if(variant==='crossing'){
    // Start walking on the release tick, still outside the box.
    for(let n=id===174?18:9;n>0;n-=6)info=await step(Math.min(n,6))
    assert.equal(info.white,2)
    await p.evaluate(()=>{
      caster.speed=3.5
      game.bot=(e,dt)=>{if(e===caster)game.constructor.prototype.bot.call(game,e,dt)}
    })
    info=await step(1)
    assert.ok(await p.evaluate(()=>{
      if(ally.hero.id===174)return caster.y>ally.y+1&&caster.y<50.3&&game.oakBolts[0].flyAt>game.time
      return caster.y>ally.y+game.dajiShots[0].width&&caster.y<51.65
    }))
  }else if(tempest){
    // The launch is already committed, but a tap at first can beat it.
    for(let i=0;i<12&&info.white===2;i++)info=await step(1)
    assert.ok(await p.evaluate(()=>caster.hp>0&&ally.tempestDash?.cast))
  }else{
    for(let i=0;i<8&&!info.flying;i++)info=await step(spell?3:1)
    assert.equal(info.flying,1)
    if(variant==='bounce'){
      // The first soldier survives. The note locks onto the second
      // on tick 11, then beats the next tap starting on tick 12.
      info=await step(4)
      assert.equal(info.white,2)
      assert.ok(await p.evaluate(()=>game.notes[0].target===caster&&relay.hp<600))
      info=await step(1)
      assert.ok(await p.evaluate(()=>caster.hp===38))
    }
    if(id===142){
      // The next tap takes nine ticks. The orb lands on tick 17,
      // the accelerating volley on tick 20. Fire wins a tied tick.
      if(variant==='barrage')info=await step(3)
      assert.equal(info.white,2)
      assert.equal(info.desc,'Last hit ready · 63 gold')
      info=await step(1)
      assert.ok(await p.evaluate(()=>caster.hp===38))
    }
  }
  assert.equal(info.white,1,JSON.stringify(info))
  if(variant==='arc'){
    assert.deepEqual(info.labels,['Target falls first'])
    assert.equal(info.desc,'Last Hit queued · Target falls first')
    assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===caster&&
      document.querySelector('#lastHit').hasAttribute('data-swing-risk')))
  }else{
    assert.deepEqual(info.labels,['Last hit · 54g'])
    assert.equal(info.desc,'Last hit ready · 54 gold')
  }
  if(variant==='wildfireStun')assert.ok(await p.evaluate(()=>{
    const allyBar=barBoxes.find(b=>b.u===ally)
    const soldier=barBoxes.find(b=>b.u===other)
    const player=barBoxes.find(b=>b.u===game.player)
    return player.bottom<allyBar.top&&allyBar.bottom<soldier.top
  }))
  if(variant==='armorBlast')assert.ok(await p.evaluate(()=>{
    const check=()=>{
      const allyBar=barBoxes.find(b=>b.u===ally)
      const {x,y,r,pick}=soldierBody
      const player=barBoxes.find(b=>b.u===game.player)
      return allyBar.left>player.right&&allyBar.bottom<=y-r*.8&&pick(x,y)?.target===caster
    }
    const clear=check(),hints=game.settings.lastHitHints
    game.settings.lastHitHints=false
    advance(0)
    const hidden=white===0&&check()
    game.settings.lastHitHints=hints
    advance(0)
    return clear&&hidden&&white===1&&check()
  }))
  if(tremor&&!webgl)assert.ok(await p.evaluate(()=>{
    const hero=barBoxes.find(b=>b.u===game.player)
    const partner=barBoxes.find(b=>b.u===ally)
    const soldier=barBoxes.find(b=>b.u===caster)
    const clear=(a,b)=>a.left>=b.right||a.right<=b.left||a.bottom<=b.top||a.top>=b.bottom
    return ally.indomitable>game.time&&clear(hero,partner)&&clear(hero,soldier)&&clear(partner,soldier)
  }),'both hero bars leave the wounded soldier visible during Tremor')
  if(variant==='magmaRam'&&width===740&&!webgl)assert.ok(await p.evaluate(()=>{
    const bar=barBoxes.find(b=>b.u===ally)
    const {x,y,r,pick}=soldierBody
    return ally.indomitable>game.time&&bar.left>x+r*.8&&pick(x,y)?.target===caster
  }),'Resist leaves the soldier visible and tappable beside the level dial')
  if(variant==='halberdSweep'&&width===740&&!webgl)assert.ok(await p.evaluate(()=>{
    const player=barBoxes.find(b=>b.u===game.player)
    const lu=barBoxes.find(b=>b.u===ally)
    const soldier=barBoxes.find(b=>b.u===caster)
    return caster.launchedUntil>game.time&&soldier.left>player.right&&soldier.top-27>lu.bottom
  }),'the airborne soldier clears both heroes throughout the opening icon')
  if(variant==='vaultClear'&&!webgl)assert.ok(await p.evaluate(()=>{
    const {x,y,pick}=soldierBody
    return walkIcon.y-walkIcon.r>116&&blockIcon.y+blockIcon.r<92&&blockIcon.y-blockIcon.r>67&&
      pick(x,y)?.target===walker&&pick(walkIcon.x,walkIcon.y)?.target===walker
  }),'streaming warriors clear both HP tracks and keep the original tap target')
  if((variant==='whirlApproach'||variant==='sealApproach')&&!webgl)assert.ok(await p.evaluate(()=>{
    const {x,y,r}=blockIcon,b=playerBody
    return x+r<b.left||x-r>b.right||y+r<b.top||y-r>b.bottom
  }),'the allied loading icon leaves the player visible')
  if(variant==='sealApproach')assert.ok(await p.evaluate(()=>{
    const arthur=barBoxes.find(b=>b.u===ally)
    const foe=barBoxes.find(b=>b.u===game.heroes.find(h=>h.team===caster.team))
    const self=barBoxes.find(b=>b.u===game.player)
    return arthur.top>=2&&arthur.bottom<foe.top&&foe.bottom<self.top
  }),'Arthur, the airborne enemy and the player retain separate HP tap areas')
  await capture('switch')
  if(movingBlock&&!webgl)assert.ok(await p.evaluate(vault=>{
    const soldier=barBoxes.find(b=>b.u===other)
    const heroes=barBoxes.filter(b=>b.u===game.player||b.u===ally||b.u===blocker)
    const {x,y,r,pick}=soldierBody
    const partner=heroes.find(b=>b.u===ally)
    const foe=heroes.find(b=>b.u===blocker)
    // A vault can open a row beside the caster. Reserve the Volley
    // track below the dial, including when both heroes share a row.
    const bottom=partner.bottom+(vault?13*(partner.bottom-partner.top)/60:0)
    return heroes.length===3&&bottom<heroes.find(b=>b.u===game.player).top&&
      (bottom<foe.top||vault&&partner.right<foe.left)&&heroes.every(b=>b.top>soldier.bottom||b.bottom<soldier.top||
      b.right<soldier.left||b.left>soldier.right)&&heroes.every(b=>x<b.left||x>b.right||y<b.top||y>b.bottom)&&
      heroes.find(b=>b.u===blocker).left>x+r*.8&&pick(x,y)?.target===other
  },vaultBlock),'the wounded soldier retains a clear white strip and original tap center as the blocker dashes')
  if(touch)await press('#lastHit')
  else await p.keyboard.press('z')
  const replaced=await step(1)
  if(variant==='arc'){
    assert.equal(replaced.desc,'Last Hit queued')
    assert.ok(await p.evaluate(()=>game.input.bufferedAttack?.target===other))
    await step(2)
  }
  assert.ok(await p.evaluate(()=>game.input.focus===other||game.shots.some(s=>s.u===game.player&&s.v===other)))
  await step(7)
  await step(6)
  assert.ok(await p.evaluate(()=>!caster.hp&&!other.hp&&game.fx.some(f=>f.lastHit&&f.text==='+54g')))
  if(variant==='mechSlam'&&width===320&&!webgl){
    // Check both the frame that awards Hou Yi's first stack and the
    // next draw after ResizeObserver has measured the active effect.
    const clearTower=()=>p.evaluate(()=>{
      const buffs=document.querySelector('#buffs').getBoundingClientRect()
      const signals=document.querySelector('#directSignals').getBoundingClientRect()
      const tower=barBoxes.find(b=>b.u.kind==='tower'&&b.u.team===1&&b.left>160&&b.top>0&&b.top<180)
      return buffs.height>0&&tower&&tower.top>buffs.bottom&&tower.right<signals.left
    })
    assert.ok(await clearTower(),'the new stack leaves the tower HP strip visible immediately')
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await step(0)
    assert.ok(await clearTower(),'the tower HP strip stays clear of the effect and signal buttons')
  }
  if(variant==='leapFury'&&width===740&&!webgl){
    assert.ok(await p.evaluate(()=>{
      const bar=barBoxes.find(b=>b.u===ally)
      const player=barBoxes.find(b=>b.u===game.player)
      const buffs=document.querySelector('#buffs').getBoundingClientRect()
      return ally.fury>game.time&&bar.bottom+6<player.top&&bar.top>buffs.bottom
    }),'Dian Wei’s Fury timer fits above the player and below the buff row')
  }
  if(variant==='thrust'&&width===320&&!webgl){
    assert.ok(await p.evaluate(()=>{
      const bar=barBoxes.find(b=>b.u===ally)
      const player=barBoxes.find(b=>b.u===game.player)
      const signals=document.querySelector('#directSignals').getBoundingClientRect()
      return game.player.chastise===1&&bar.bottom<player.top&&bar.right<signals.left
    }),'Hou Yi’s first stack leaves Lu Bu’s level and HP clear of the signal column')
  }
  if((variant==='ramEdge'||variant==='tremorFinish')&&!webgl)assert.ok(await p.evaluate(()=>{
    const hero=barBoxes.find(b=>b.u===game.player)
    const partner=barBoxes.find(b=>b.u===ally)
    const buffs=document.querySelector('#buffs').getBoundingClientRect()
    return partner.bottom<=hero.top&&partner.top>buffs.bottom
  }),'the new stack leaves the ally HP clear above the player')
  if((vaultBlock||variant==='volleyBlaze')&&!webgl)assert.ok(await p.evaluate(()=>{
    const bar=barBoxes.find(b=>b.u===ally)
    const player=barBoxes.find(b=>b.u===game.player)
    const buffs=document.querySelector('#buffs').getBoundingClientRect()
    // The timer extends 13 atlas pixels below the dial's bottom edge.
    const scale=(bar.bottom-bar.top)/60
    return game.player.chastise===1&&ally.volley&&bar.bottom+13*scale<player.top&&bar.top>buffs.bottom
  }),'the Volley channel remains visible above the player after the first Chastise stack')
  await capture('reward')
  if(variant==='excalibur'&&!webgl)assert.ok(await p.evaluate(()=>{
    const plate=towerPlate.bounds
    const signals=document.querySelector('#directSignals').getBoundingClientRect()
    const effects=document.querySelector('#buffs').getBoundingClientRect()
    return towerPlate.guard[0]<0&&plate.right<signals.left&&plate.top>effects.bottom&&
      heroPlates.every(b=>b.top>=plate.bottom||b.left>=plate.right||b.right<=plate.left)
  }),'the tower shield and HP fit below the new buff and clear the airborne enemy')
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',id,variant||'','white bars, helmet, tap and payout passed')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,110],[812,375,109]]:
      [[320,568,537],[390,844,110],[740,320,112],[1280,720,112],[360,800,174],[932,430,109]]
    const vaults=[[320,568,167,'vaultEntry'],[740,320,167,'vaultClear']]
    const cudgels=[[320,568,167,'cudgelEntry'],[740,320,167,'cudgelLate']]
    const echoes=[[320,568,537,'echoBolt'],[740,320,537,'echoLand']]
    const blazes=[[320,568,537,'thunderblaze'],[740,320,537,'blazeEdge']]
    const rams=[[320,568,105,'burstRam'],[740,320,105,'ramEdge']]
    const fists=[[320,568,105,'tremor'],[740,320,105,'tremorFinish']]
    const slams=[[320,568,105,'magma'],[740,320,105,'magmaRam']]
    const cleaves=[[320,568,129,'cleave'],[740,320,129,'cleaveCharge']]
    const stomps=[[320,568,129,'outburst'],[740,320,129,'leapFury']]
    const halberds=[[320,568,123,'thrust'],[740,320,123,'halberdSweep']]
    const hammers=[[320,568,117,'quake'],[740,320,117,'hurricaneDash']]
    const mech=[[320,568,114,'mechSlam'],[740,320,114,'roboSmash']]
    const armor=[[320,568,193,'armorBlast'],[740,320,193,'armorBurn']]
    const vaultBlock=[[320,568,110,'volleyVault'],[740,320,110,'volleyVault']]
    const screensDash=[[320,568,110,'volleyBlaze'],[740,320,142,'cinderStaff']]
    const blockers=[[320,568,193,'brandBlaze'],[740,320,193,'brandStaff']]
    const marching=[[320,568,193,'brandMarch'],[740,320,193,'tempestMarch']]
    const blades=webgl?[[844,390,193],[896,414,193,'tempest']]:[[320,568,193],[1280,720,193,'tempest']]
    const staff=webgl?[[844,390,167,'advance']]:[[320,568,167,'slam'],[1280,720,167,'advance'],[390,844,167,'staff']]
    const approaches=[[320,568,166,'whirlApproach'],[740,320,166,'sealApproach']]
    const leaps=[[320,568,166,'excalibur']]
    const swords=webgl?[[844,390,166,'whirl']]:[[320,568,166,'whirl'],[1280,720,166,'seal'],[390,844,166,'charge']]
    const wildfire=[[320,568,538,'wildfire'],[740,320,538,'wildfireStun']]
    const roar=[[320,568,538,'roarSpin'],[740,320,538,'roarBurn']]
    const star=[[320,568,538,'starPass'],[740,320,538,'starReturn']]
    const cloud=[[320,568,538,'cloudTrail'],[740,320,538,'cloudSlash']]
    const cuts=[[320,568,538,'moonFirst'],[740,320,538,'moonSecond']]
    const punches=[[320,568,537,'punch'],[740,320,537,'enhanced']]
    const swings=webgl?[[844,390,123,'arc']]:[[320,568,117,'swing'],[390,844,193,'follow'],[1280,720,105,'arc']]
    const qiao=webgl?[[844,390,106,'fan'],[896,414,106,'breeze']]:[[320,568,106,'fan'],[1280,720,106,'breeze']]
    const angela=webgl?[[844,390,142,'barrage'],[896,414,142,'cinders']]:[[320,568,142,'barrage'],[1280,720,142,'cinders']]
    const sunBin=webgl?[[844,390,118,'bomb'],[896,414,118,'lapse']]:[[320,568,118,'bomb'],[1280,720,118,'lapse']]
    const caiYan=webgl?[[844,390,184,'direct'],[896,414,184,'bounce']]:[[320,568,184,'direct'],[1280,720,184,'bounce']]
    const blasts=webgl?[[844,390,112,'grenade'],[896,414,169,'afterglow']]:
      [[320,568,112,'grenade'],[1280,720,169,'afterglow'],[390,844,112,'air']]
    const pulses=webgl?[[844,390,110,'gold'],[896,414,152,'winter']]:
      [[320,568,110,'gold'],[1280,720,152,'winter'],[390,844,152,'prison']]
    const strike=[[320,568,153,'strike'],[740,320,153,'landing']]
    const split=[[320,568,153,'split'],[740,320,153,'shadow']]
    const sling=webgl?[[844,390,153]]:[[320,568,153],[1280,720,153]]
    const crossing=id=>webgl?[[844,390,id,'crossing']]:[[320,568,id,'crossing'],[1280,720,id,'crossing']]
    const daji=crossing(109),oak=crossing(174)
    const piercing=[...crossing(110),...crossing(112)]
    const thunder=webgl?[[844,390,537,'wide'],[896,414,537,'echo'],[896,414,537,'legacy']]:
      [[320,568,537,'wish'],[1280,720,537,'wide'],[390,844,537,'echo'],[412,915,537,'legacy']]
    const judgment=webgl?[[844,390,537,'judgment']]:
      [[320,568,537,'push'],[320,568,537,'judgment'],[1280,720,537,'judgment']]
    const beam=webgl?[[844,390,142,'beam']]:[[320,568,142,'beam'],[1280,720,142,'beam']]
    const volley=webgl?[[844,390,110,'volley']]:[[320,568,110,'volley'],[1280,720,110,'volley']]
    const splash=webgl?[[844,390,112,'rocket'],[896,414,169,'sunArrow']]:[[320,568,112,'rocket'],[1280,720,169,'sunArrow']]
    const groups={VAULT_BLOCK:vaultBlock,SWEEP_BLOCK:screensDash,BLADE_BLOCK:blockers,BLADE_MARCH:marching,EXCALIBUR:leaps,CUDGEL:cudgels,VAULT:vaults,MILLENNIUM:echoes,THUNDERBLAZE:blazes,BURST_RAM:rams,TREMOR:fists,MAGMA:slams,CLEAVE:cleaves,DIAN:stomps,HALBERD:halberds,HAMMER:hammers,MECH:mech,WARRIOR:armor,SPLASH:splash,VOLLEY:volley,BEAM:beam,JUDGMENT:judgment,THUNDER:thunder,PUNCH:punches,MOON:cuts,CLOUD:cloud,STAR:star,ROAR:roar,WILDFIRE:wildfire,PIERCING:piercing,DAJI:daji,OAK:oak,SLING:sling,SPLIT:split,STRIKE:strike,PULSES:pulses,BLASTS:blasts,CAI_YAN:caiYan,SUN_BIN:sunBin,ANGELA:angela,QIAO:qiao,MELEE:swings,WHIRL_SEAL:approaches,ARTHUR:swords,WUKONG:staff,KAIZER:blades}
    const selected=Object.keys(groups).find(key=>process.env[key])
    const cases=selected?groups[selected]:screens.concat(cudgels,vaults,echoes,blazes,rams,fists,slams,cleaves,stomps,halberds,hammers,mech,armor,splash,volley,beam,judgment,thunder,punches,cuts,cloud,star,roar,wildfire,daji,oak,piercing,sling,split,strike,blades,marching,blockers,screensDash,vaultBlock,staff,approaches,leaps,swords,swings,qiao,angela,sunBin,caiYan,blasts,pulses)
    for(const args of cases)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
