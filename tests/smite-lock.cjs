const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(webgl?45000:15000)
  // Freeze the match between input events. A held contact can lose its
  // target either before the next preview or after several HUD redraws.
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>{nextHud=0;frame(last)}
        window.step=n=>{nextHud=0;frame(last+n*1000/tickRate+.01)}
        g.settings.holdSkillInfo=false
        g.time=180
        window.boss=g.bosses[0]
        window.camp=g.camps[0]
        window.foe=g.heroes[5]
        window.reset=locked=>{
          g.until=0
          Object.assign(p,{x:50,y:50,commonReady:0,smiteSpeed:0,primalUntil:200})
          Object.assign(boss,{x:45,y:50,hp:5000,invulnerable:0,returning:false})
          Object.assign(camp,{x:51,y:50,hp:camp.max,returning:false})
          Object.assign(foe,{x:54,y:50,hp:3000,shield:0,hiddenUntil:0,revealed:300,smiteSlow:0,invulnerable:0})
          if(!g.lockTarget(locked?boss:null,'objective'))throw Error('Cannot lock Overlord')
          draw()
        }
      }`)
    await route.fulfill({response,body})
  })
  const capture=async state=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/smite-lock-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.tap('.roster button:has-text("Wukong")')
    await page.tap('.confirm button')
    await page.waitForFunction(()=>!!window.draw,null,{timeout:45000})
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await page.evaluate(async()=>{
      const atlas=await fetch('./assets/bars.json').then(r=>r.json())
      const bars=['Battle_punishLine_line','Battle_punishLine_line2','bl_killable','bl_killunable']
      const proto=CanvasRenderingContext2D.prototype,drawImage=proto.drawImage,clear=proto.clearRect,fill=proto.fillRect
      proto.clearRect=function(...args){
        if(this.canvas.id==='overlay'){window.marks=[];window.strip=null;window.cues=[]}
        return clear.apply(this,args)
      }
      // Trace the painted badge itself, including its horizontal padding.
      const paint=proto.fillText
      proto.fillText=function(text,x,y,...args){
        if(this.canvas.id==='overlay'&&/^(Swing → Smite|Hunter → Smite|Stay in Smite range|Smite now)/.test(text)){
          const half=Math.ceil(this.measureText(text).width/2)+5
          cues.push({text,left:x-half,right:x+half,top:y-9,bottom:y+9})
        }
        return paint.call(this,text,x,y,...args)
      }
      proto.fillRect=function(x,y,w,h){
        if(this.canvas.id==='overlay'&&this.fillStyle==='#89ebff'&&h===2)window.strip={x,y,w}
        return fill.call(this,x,y,w,h)
      }
      proto.drawImage=function(image,...rect){
        if(this.canvas.id==='overlay'&&image.src?.endsWith('/bars.png')){
          const i=bars.findIndex(key=>atlas[key].every((v,i)=>v===rect[i]))
          if(i!==-1)marks.push({i,x:rect[4]+rect[6]/2,bottom:rect[5]+rect[7]})
        }
        return drawImage.call(this,image,...rect)
      }
      const {purchase,indexOf}=await import('./equipment.js')
      if(!purchase(game.player,indexOf(1511)))throw Error('Hunting Knife unavailable')
    })
    const session=await page.context().newCDPSession(page)
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const button=page.locator('#common')
    const paint=()=>page.evaluate(()=>draw())
    // Chromium may defer the second touchMove until its next frame.
    const slide=async point=>{
      await page.evaluate(()=>{
        window.moved=false
        addEventListener('pointermove',()=>window.moved=true,{capture:true,once:true})
      })
      await send('touchMove',point)
      await page.waitForFunction(()=>window.moved)
      await paint()
    }
    const checkMark=async(name,blade,side)=>{
      const {label,marks}=await page.evaluate(()=>({label:document.querySelector('#common').getAttribute('aria-description'),marks}))
      if(name)assert.ok(label?.startsWith(name+' · '),label)
      const swords=marks.filter(m=>m.i<2)
      assert.deepEqual(swords.map(m=>m.i),blade==null?[]:[blade],JSON.stringify({label,marks}))
      if(side)assert.equal(Math.sign(swords[0].x-width/2),side)
      return label
    }
    // Identical damage, HP and clock. The chosen monster alone changes.
    await page.evaluate(()=>{
      reset(false)
      boss.hp=foe.hp=0
      window.other=game.camps[1]
      Object.assign(camp,{x:47,y:48,hp:1600})
      Object.assign(other,{x:54,y:48,hp:1600})
      draw()
    })
    assert.equal(await checkMark('Azure Golem',1,-1),'Azure Golem · 1600 damage · Lethal · Smite now')
    await page.evaluate(()=>{camp.x=45;draw()})
    assert.equal(await checkMark('Crimson Golem',1,1),'Crimson Golem · 1600 damage · Lethal · Smite now')
    await capture('switch')
    await page.evaluate(()=>{game.lockTarget(camp,'objective');draw()})
    assert.equal(await checkMark('Locked · Azure Golem',1,-1),'Locked · Azure Golem · 1600 damage · Lethal · Smite now')
    await page.evaluate(async()=>{
      const {startHunt}=await import('./hunting.js')
      for(const m of [camp,other]){
        m.hp=1630
        startHunt(game,game.player,m)
      }
      draw()
    })
    const opening=' · 1600 damage · Hunter → Smite · 0.5s'
    assert.equal(await checkMark('Locked · Azure Golem',0,-1),'Locked · Azure Golem'+opening)
    await page.evaluate(()=>{game.lockTarget(other,'objective');draw()})
    assert.equal(await checkMark('Locked · Crimson Golem',0,1),'Locked · Crimson Golem'+opening)
    assert.ok(await page.evaluate(()=>{
      const sword=marks.find(m=>m.i===0)
      return strip?.w>0&&strip.y>sword.bottom&&sword.x>=strip.x-1&&sword.x<=strip.x+strip.w+1
    }))
    await capture('timer')
    await page.evaluate(()=>{game.settings.lastHitHints=false;draw()})
    assert.equal(await checkMark('Locked · Crimson Golem',null),'Locked · Crimson Golem · 1600 damage')
    await page.evaluate(()=>{
      game.settings.lastHitHints=true
      camp.hunters=other.hunters=null
      camp.hp=other.hp=0
      game.lockTarget(null)
      window.cub=game.camps.find(u=>u.buff==='cub')
      Object.assign(cub,{x:46,y:48,hp:cub.max})
      draw()
    })
    assert.equal(await checkMark('Cheetah Cub',1,-1),'Cheetah Cub · 1600 damage · Lethal')
    await page.evaluate(()=>{
      cub.hp=0
      Object.assign(cub,cub.spawn)
      const m=window.soldier=game.add(1,'minion',{x:54,y:48},500,0,1)
      Object.assign(m,{skin:'warrior1',lane:2,speed:0})
      draw()
    })
    await checkMark('Minion',null)
    const box=await button.boundingBox()
    await send('touchStart',{x:box.x+box.width/2,y:box.y+box.height/2,id:1})
    await paint()
    assert.equal(await checkMark('Minion',1,1),'Minion · 1600 damage · Lethal')
    await page.evaluate(()=>{soldier.teleportGuards=1;draw()})
    assert.equal(await checkMark(null,null),'No target marked')
    await send('touchEnd')
    assert.deepEqual(await page.evaluate(()=>[soldier.hp,game.player.commonReady]),[500,0])
    await page.evaluate(()=>{
      soldier.hp=0
      Object.assign(other,other.spawn)
    })
    for(const change of ['range','dead','life','between','return','drag','held','recenter','unlocked']){
      await page.evaluate(locked=>reset(locked),change!=='unlocked')
      if(change!=='unlocked')assert.equal(await button.getAttribute('data-smite-target'),'Locked · Overlord')
      const b=await button.boundingBox()
      const down={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      await send('touchStart',down)
      if(change!=='between'){
        await paint()
        assert.equal(await button.getAttribute('data-damage'),change==='unlocked'?'1600 damage':'640 damage')
      }
      if(change==='range'){
        assert.equal(await checkMark('Locked · Overlord',0,-1),'Locked · Overlord · 640 damage · 4360 HP to Smite')
        await capture('held')
      }
      if(change==='return'||change==='recenter'){
        await slide({...down,x:down.x+44})
        assert.match(await button.getAttribute('data-damage'),/^200 damage · /)
        assert.doesNotMatch(await checkMark(null,null),/Overlord|Golem/)
      }
      if(!['held','recenter','unlocked'].includes(change)){
        const cleared=await page.evaluate(change=>{
          if(change==='range')boss.x=42
          else if(change==='life')boss.life++
          else boss.hp=0
          if(change==='between')camp.x=35 // Only the hero could inherit this tap.
          // Discard an expired lock exactly as the simulation does.
          game.lockedTarget()
          if(change!=='between')draw()
          return !game.input.lock
        },change)
        if(change!=='range')assert.ok(cleared,change)
      }
      if(change==='drag')assert.equal(await button.getAttribute('data-smite-hint'),'Target unavailable')
      if(['return','recenter','drag'].includes(change))await slide(change==='drag'?{...down,x:down.x+44}:down)
      const preview=await button.evaluate(b=>[b.dataset.damage??null,b.dataset.smiteHint,b.firstChild.textContent])
      if(change==='dead'){
        assert.equal(await checkMark(null,null),'Target unavailable')
        await capture('lost')
      }
      await send('touchEnd')
      const actual=await page.evaluate(()=>{
        draw()
        return [boss.hp,camp.max-camp.hp,foe.hp,game.player.commonReady,game.player.smiteSpeed]
      })
      if(change==='drag'){
        assert.match(preview[0],/^200 damage · /)
        assert.deepEqual(actual,[0,0,2800,210,182])
      }else if(change==='held'||change==='recenter'){
        assert.equal(preview[0],'640 damage')
        assert.deepEqual(actual,[4360,0,3000,210,0])
      }else if(change==='unlocked')assert.deepEqual(actual,[5000,1600,3000,210,0])
      else{
        assert.deepEqual(actual,[change==='range'||change==='life'?5000:0,0,3000,0,0],change)
        if(change!=='between')assert.deepEqual(preview,[null,'Target unavailable','—'],change)
        assert.equal(await page.evaluate(()=>game.until>game.time&&game.message),'Target unavailable',change)
        assert.equal(await page.locator('#status > span').first().textContent(),'Target unavailable',change)
        if(change==='dead')await capture('released')
      }
    }
    await page.evaluate(async()=>{
      const {startHunt}=await import('./hunting.js')
      const {awakenCamp}=await import('./jungle.js')
      const p=game.player
      game.wave=Infinity
      game.bot=game.defend=()=>{}
      game.settings.autoAttack=false
      game.until=p.commonReady=p.primalUntil=foe.hp=boss.hp=0
      game.time=260
      awakenCamp(camp,game.time)
      Object.assign(p,camp.spawn,{y:camp.y+6.7})
      const ally=Object.assign(game.heroes[1],camp.spawn)
      Object.assign(camp,{hp:1601,aggro:ally,next:Infinity})
      startHunt(game,p,camp)
      if(!game.lockTarget(camp,'objective'))throw Error('Missing camp lock')
      draw()
    })
    async function cue(text,firstFrame=false){
      const {painted,covered}=await page.evaluate(async firstFrame=>{
        // Let ResizeObserver measure any new notices before the next render.
        if(!firstFrame){
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          draw()
        }
        const controls=document.querySelectorAll('#mini,#stick,#combat button,#common,#recall,#recovery,#status>span,#purchaseArea')
        const covered=[...controls].filter(el=>{
          const b=el.getBoundingClientRect()
          return b.width&&cues.some(c=>c.left<b.right&&c.right>b.left&&c.top<b.bottom&&c.bottom>b.top)
        }).map(el=>el.id||el.parentNode.id||el.className)
        return {painted:cues,covered}
      },firstFrame)
      assert.equal(await button.getAttribute('data-smite-hint'),text)
      assert.ok((await button.getAttribute('aria-description')).includes(text))
      assert.deepEqual(painted.map(c=>c.text),[text])
      const c=painted[0]
      assert.ok(c.left>=0&&c.right<=width&&c.top>=0&&c.bottom<=height,JSON.stringify(c))
      assert.deepEqual(covered,[],text)
    }
    await cue('Hunter → Smite · 0.5s')
    const stick=await page.locator('#stick').boundingBox()
    const origin={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
    await send('touchStart',origin)
    await slide({...origin,y:origin.y+32})
    await cue('Stay in Smite range · 0.5s')
    await capture('range')
    await slide({...origin,y:origin.y-32})
    await cue('Hunter → Smite · 0.5s')
    await send('touchEnd')
    await page.evaluate(()=>{
      Object.assign(game.player,camp.spawn,{x:camp.x+1})
      Object.assign(camp,{hp:1650,hunters:null,aggro:game.player})
      draw()
    })
    await page.tap('#attack')
    await page.evaluate(()=>step(1))
    // A boss arrival notice appears on the same tick as the swing.
    await cue('Swing → Smite · 0.20s',true)
    await cue('Swing → Smite · 0.20s')
    await capture('swing')
    const buttonBox=await button.boundingBox()
    await send('touchStart',{x:buttonBox.x+buttonBox.width/2,y:buttonBox.y+buttonBox.height/2,id:1})
    await page.evaluate(()=>step(5))
    await cue('Swing → Smite · 0.03s')
    await page.evaluate(()=>step(1))
    await cue('Smite now')
    await send('touchEnd')
    await paint()
    assert.ok(await page.evaluate(()=>camp.hp===0&&game.player.commonReady>game.time&&!cues.length))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','Smite swords, equal countdowns, held lock, stale release, drag, range, swing and secure passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
