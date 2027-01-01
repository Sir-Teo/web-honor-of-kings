const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,stage,pit,kind){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^Fire Falcon · /.test(label))window.falconLeft=args[0]-this.measureText(label).width/2
      if(/^Tyrant · /.test(label))window.bossTop=args[1]-12
      if(/^(On cast · |Your hero$|Entering$|In range$|Sweep · |Roar ×|Roar · |Pit slam · |Dragon slam · |Clears |In (sweep|roar|pit slam|dragon slam))/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  const vault=kind==='vault'
  if(kind==='tempest'||vault){
    // A touch release commits the dash before the next simulation tick.
    // Play a live match because practice redraws all warnings every frame.
    await press('#play')
    await press(vault?'.roster button:has-text("Wukong")':'.roster button:has-text("Kaizer")')
    await p.evaluate(async vault=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {beginRiverAttack}=await import('./river-attacks.js')
      Match.prototype.tick=function(){
        if(window.match)return
        const g=window.match=this,u=g.player,b=g.bosses[1]
        g.time=260
        g.wave=Infinity
        g.settings.autoAttack=false
        g.settings.holdSkillInfo=false
        g.bot=()=>{}
        window.advance=n=>{while(n-->0)tick.call(g,1/30);guides.length=0}
        advance(1)
        Object.assign(u,{x:b.x+8.5,y:b.y,level:4,ranks:[2,1,1]})
        // Stage the Falcon beside the landing guide for the overlap check.
        if(!vault){
          const spawn={x:u.x+1,y:u.y+7.7}
          Object.assign(g.falcon,spawn,{spawn})
        }
        beginRiverAttack(g,b,u,'pulse')
        advance(21)
        if(vault)g.add(1,'minion',{x:u.x-1.7,y:u.y},5000,0,0).skin='warrior1'
        g.until=0
      }
    },vault)
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.match)
    const {down,move,up}=await skillGesture(p,p.locator('.spell.s1'),touch)
    await down()
    await move(-45)
    const button=p.locator('.spell.s1')
    const cast='On cast · Roar ×5 · 0.4s'
    await p.waitForFunction(text=>guides.includes(text),cast)
    if(!vault){
      assert.equal(await p.locator('#status span').textContent(),'No slash target')
      // The landing ring ends left of Kaizer. The Falcon's name and HP
      // must clear both the marker and the hero in this short viewport.
      assert.ok(await p.evaluate(()=>window.falconLeft>=innerWidth/2))
    }
    assert.ok((await button.getAttribute('aria-description')).includes(cast))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-'+(vault?'vault-':'')+'aim-'+width+'.png'})
    await move(45)
    await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.riverHint)
    await p.evaluate(()=>{guides.length=0})
    await move(-45)
    await p.waitForFunction(text=>guides.includes(text),cast)
    const before=await p.evaluate(()=>[match.time,match.player.hp])
    assert.deepEqual(await p.evaluate(()=>[...new Set(guides)]),[cast])
    await up()
    await p.waitForFunction(vault=>vault?!!match.player.sweepDash:!!match.player.tempestDash,vault)
    await p.evaluate(async()=>{
      guides.length=0
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    })
    assert.equal(await p.evaluate(()=>match.time),before[0])
    assert.equal(await button.getAttribute('data-river-hint'),null)
    assert.ok(await p.evaluate(()=>guides.includes('Roar ×5 · Entering · 0.4s')),await p.evaluate(()=>guides.join(', ')))
    if(!vault){
      // A short landscape phone places the Dash timer below the portraits.
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Dash'))
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const rows=await p.evaluate(()=>[window.bossTop,document.querySelector('#buffs').getBoundingClientRect().bottom])
      assert.ok(rows[0]>=rows[1],JSON.stringify(rows))
    }
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-'+kind+'-'+width+'.png'})
    await p.evaluate(()=>advance(11))
    if(vault)assert.ok(await p.evaluate(()=>!!match.player.leap))
    assert.equal(await p.evaluate(()=>match.player.hp),before[1])
    await p.evaluate(()=>advance(1))
    assert.ok(await p.evaluate(()=>match.player.hp)<before[1])
    assert.deepEqual(errors,[])
    console.log(width,height,vault?'Furious Advance':'Blade Tempest','release predicts Roar before the next tick')
    await p.close()
    return
  }
  await press('#solo')
  await press('.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="109"]')
  if(kind==='pulse')await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      window.match=this
      return tick.call(this,dt)
    }
  })
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const open=async()=>{
    await press('[data-river]')
    await press('[data-stage="'+stage+'"]')
    await press('[data-pit="'+pit+'"]')
  }
  await open()
  await press(kind==='slam'?'[data-slam]':'[data-special]')
  await p.waitForSelector('#practiceStep')
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-'+name+'-'+width+'.jpg'})
  }
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  assert.deepEqual(await step(29),[])
  const plan=await step(1)
  const roar=kind==='pulse',sweep=kind==='sweep',storm=stage===2
  const name=roar?'Roar ×'+(stage?6:5):sweep?'Sweep':storm?'Dragon slam':'Pit slam'
  await capture('opening')
  assert.ok(plan.includes(name+' · '+(roar?'1.1s':sweep?'0.7s':storm?'0.9s':pit?'1.5s':'1.0s')),plan.join(', '))
  assert.equal(plan.includes('exit'),storm||kind!=='slam'||!!pit)
  if(kind==='slam'&&pit&&!storm){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(-40)
    const unsafe=await step(0)
    await capture('inside')
    assert.ok(unsafe.includes('In pit slam'),unsafe.join(', '))
    await move(40)
    const clear=await step(0)
    await capture('flash')
    assert.ok(clear.includes('Clears pit slam'),clear.join(', '))
    await up()
    assert.deepEqual(await step(45),[])
  }else if(storm&&!roar){
    assert.ok((await step(25)).includes('Dragon slam · 0.03s'))
    assert.deepEqual(await step(1),[])
  }else{
    const key=pit?'d':'a'
    // Delay on purpose so the first pulse lands and the remaining
    // five (or four) can still be escaped.
    const lead=storm?3:10
    if(roar)assert.ok((await step(33-lead)).includes('exit'))
    const stick=touch&&roar&&await skillGesture(p,p.locator('#stick'),true)
    if(stick){
      await stick.down()
      await stick.move(35)
    }else await p.keyboard.down(key)
    const after=await step(roar?lead:18)
    if(roar)assert.ok(after.includes('Roar ×'+(stage?5:4)+' · '+'0.6s'),after.join(', '))
    assert.deepEqual(await step(roar?9:sweep?17:12),[])
    if(!stick)await p.keyboard.up(key)
    if(roar){
      // Reversing between ticks would cross back into the remaining pulses.
      if(stick)await stick.move(-35)
      else await p.keyboard.down('a')
      const entry=await step(0)
      assert.ok(entry.some(text=>text.includes(' · Entering · ')),entry.join(', '))
      await capture('entering')
      // Panning away keeps the first threatening beat and its count.
      await p.evaluate(()=>{window.match.input.camera={x:9,y:91}})
      const remote=await step(0)
      assert.ok(remote.includes('Your hero')&&remote.includes('Entering'),remote.join(', '))
      assert.ok(remote.includes(entry.find(text=>text.includes(' · Entering · ')).replace(' · Entering','')))
      await capture('away')
      await p.evaluate(()=>{window.match.input.camera=null})
      if(stick){
        await stick.move(35)
        assert.deepEqual(await step(0),[])
        await stick.up()
      }else await p.keyboard.up('a')
      assert.deepEqual(await step(0),[])
      assert.deepEqual(await step(stage?71:55),[])
    }
  }
  await capture('result')
  await press('#training')
  await press('[data-river]')
  const info=await p.innerText('.campInfo')
  const result=roar?'Roar · '+(stage?'5/6':'4/5')+' dodged':sweep?'Sweep · 1/1 dodged':storm?'Slam · 0/1 dodged':'Slam · 1/1 dodged'
  assert.ok(info.includes(result),info)
  if(roar||storm)assert.match(info,/−[0-9,]+ HP/)
  const fit=await p.locator('dialog[open]').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
  assert.ok(fit.every(n=>n<2),width+' overflow '+fit)
  await capture('report')
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',result)
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [[568,320,0,1,'vault'],[568,320,0,1,'tempest'],[1280,720,0,0,'sweep'],[390,844,1,1,'pulse'],[844,390,0,1,'slam'],
      [320,568,2,0,'slam'],[568,320,0,1,'pulse'],[1024,680,1,1,'slam'],[1120,700,2,1,'pulse']])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
