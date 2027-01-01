const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

// Touch sampling and painting can run faster than the simulation. In
// an ordinary match a new swipe must replace the last landing warning
// even if the hero and the rest of the threats have not moved a tick.
async function betweenTicks(browser,hammer=false){
  const page=await browser.newPage({viewport:{width:740,height:320},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(25000)
  await page.goto(url)
  await page.tap('#play')
  await page.tap(hammer?'.roster button:has-text("Wuyan")':'.roster button:has-text("Lian Po")')
  await page.evaluate(async hammer=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      this.time=60
      const tower=this.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
      Object.assign(this.player,{x:tower.x-10,y:tower.y,ranks:[1,1,1]})
      if(hammer){
        this.wave=Infinity
        this.bot=()=>{}
        this.settings.autoAttack=this.settings.holdSkillInfo=false
        Object.assign(this.player,{x:48,y:50})
        Object.assign(tower,{x:41,y:50,focus:this.player})
        this.defend(tower)
        window.advance=n=>{while(n-->0)tick.call(game,1/30)}
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText,clearRect}=ctx
    ctx.clearRect=function(...args){
      if(this.canvas.id==='overlay'){
        window.paintedAim=window.game?.input.preview?.x??0
        window.warned=false
        window.labels=[]
      }
      return clearRect.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(text==='In tower range')window.warned=true
      if(hammer&&this.canvas.id==='overlay')window.labels?.push(String(text))
      return fillText.call(this,text,...args)
    }
  },hammer)
  await page.tap('.confirm button')
  await page.waitForFunction(()=>window.game?.time===60)
  const {down,move,up}=await skillGesture(page,page.locator('.spell.s0'),true)
  if(hammer){
    const snap=async key=>{
      if(process.env.CAPTURE)await page.screenshot({path:'.work/tower-hammer-'+key+'-740.png'})
    }
    await page.waitForFunction(()=>labels.includes('~0.8s')&&labels.includes('Tower · Next ×1.6 · 1.0s'))
    await snap('before')
    await down()
    await move(45)
    await up()
    await page.waitForFunction(()=>game.player.hammerDash&&labels.includes('Leaving tower range')&&labels.includes('~1.0s'))
    assert.ok(await page.evaluate(()=>game.time===60&&!labels.some(l=>l.startsWith('Tower · Next'))))
    await snap('release')
    const hp=await page.evaluate(()=>game.player.hp)
    await page.evaluate(()=>advance(29))
    assert.equal(await page.evaluate(()=>game.player.hp),hp)
    await page.evaluate(()=>advance(1))
    assert.ok(await page.evaluate(hp=>game.player.hp<hp&&!game.shots.some(s=>s.v===game.player),hp))
    console.log('Storm and Stress delays the incoming bolt and breaks the next tower lock')
    // Re-enter on the next cooldown with the passive shield spent.
    // The first turn beats this bolt. The second is one tick too late.
    await page.evaluate(()=>{
      Object.assign(game.player,{x:48,y:50,hp:450})
      game.defend(game.defenses.find(d=>d.team&&d.tier===3&&d.lane===1))
    })
    await page.waitForFunction(()=>labels.includes('Lethal'))
    await snap('lethal')
    await page.tap('.spell.s2')
    await page.waitForFunction(()=>game.player.hurricane&&labels.includes('−433 HP')&&!labels.includes('Lethal'))
    assert.equal(await page.evaluate(()=>game.time),61)
    await snap('spin')
    await page.evaluate(()=>advance(22))
    assert.deepEqual(await page.evaluate(()=>[game.player.hp,game.player.shield]),[450,80])
    await page.evaluate(()=>advance(1))
    assert.equal(await page.evaluate(()=>game.player.hp),17)
    console.log('A Hurricane Hammer turn changes the lethal forecast before the shield appears')
    return page.close()
  }
  await down()
  for(const dx of [45,-45,45]){
    await move(dx)
    await page.waitForFunction(sign=>game.input.preview?.x*sign>.9&&paintedAim*sign>.9,Math.sign(dx))
    assert.equal(await page.evaluate(()=>window.warned),dx>0,'landing warning at offset '+dx)
  }
  await up()
  await page.waitForFunction(()=>!game.input.preview&&paintedAim===0)
  assert.deepEqual(await page.evaluate(()=>[game.time,window.warned]),[60,false])
  console.log('Tower warning tracks drag and release between ticks')
  await page.close()
}

async function check(browser,width,height,escape){
  const touch=width<1000,canvas=width<600,dash=escape==='dash',thunder=escape==='thunder',vault=escape==='vault'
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
      if(/^(Tower · Next|Tower fires in|Tower shot incoming|Leaves tower range|In tower range)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  if(thunder||vault)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('#solo')
  await press(vault?'.roster button:has-text("Wukong")':thunder?'.roster button:has-text("Devara")':dash?'.roster button:has-text("Lian Po")':'.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="109"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#resume')
  await p.waitForSelector('#practiceStep')
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-'+name+'-'+width+'.jpg'})
  }
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  if(thunder||vault){
    await p.evaluate(vault=>{
      const u=match.player,d=match.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
      match.wave=Infinity
      match.settings.autoAttack=false
      Object.assign(u,{x:vault?48:49,y:50,ranks:[1,1,1]})
      Object.assign(d,{x:u.x-d.range-(vault?8.05:1),y:u.y,next:match.time+6/30})
      if(vault){
        match.bot=()=>{}
        Object.assign(match.heroes[1],{x:u.x-5,y:u.y,revealed:match.time+5})
        // A friendly tower provides shared vision beyond personal sight.
        const ally=match.defenses.find(a=>!a.team&&a.tier===3&&a.lane===1)
        Object.assign(ally,{x:d.x,y:d.y+9.9})
      }
    },vault)
    assert.deepEqual(await step(0),[])
    const {down,move,up}=await skillGesture(p,p.locator(vault?'.spell.s1':'.spell.s0'),touch)
    await down()
    await move(-45)
    await up()
    const first=await step(0)
    await capture(escape)
    assert.ok(first.includes(vault?'Tower fires in 0.8s':'Tower fires in 0.20s')&&!first.includes('exit'),first.join(', '))
    if(vault){
      const air=await step(10)
      assert.ok(await p.evaluate(()=>!!match.player.leap))
      assert.ok(air.includes('Tower fires in 0.4s'),air.join(', '))
      await capture('air')
    }
    const last=await step(vault?11:5)
    assert.ok(last.includes('Tower fires in 0.03s')&&!last.includes('exit'),last.join(', '))
    assert.ok((await step(1)).includes('Tower shot incoming'))
    assert.ok(await p.evaluate(()=>match.shots.some(s=>s.u.kind==='tower'&&s.v===match.player)))
    assert.deepEqual(errors,[])
    console.log(width,height,vault?'Furious Advance':'Thunderblaze','crossing, countdown and tower lock OK')
    await p.close()
    return
  }
  await p.keyboard.down('w')
  await p.keyboard.down('d')
  if(dash){
    await step(45)
    await p.keyboard.up('d')
    await p.keyboard.up('w')
    const {down,move,up}=await skillGesture(p,p.locator('.spell.s0'),touch)
    await down()
    await move(45)
    const entering=await step(0)
    await capture('dash')
    assert.ok(entering.includes('In tower range'),entering.join(', '))
    await move(-45)
    assert.deepEqual(await step(0),[])
    await move(45)
    await up()
    const after=await step(16)
    assert.ok(after.includes('Tower shot incoming'),after.join(', '))
    assert.ok(!after.includes('In tower range'))
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'3D','ram preview, adjustment and tower shot OK')
    await p.close()
    return
  }
  let first=await step(54)
  for(let i=0;i<10&&!first.length;i++)first=await step(1)
  // The approach guide can appear one tick before the first commitment.
  if(first.includes('Tower fires in 0.03s')){
    assert.ok(!first.includes('Tower shot incoming'))
    first=await step(1)
  }
  await p.keyboard.up('d')
  await p.keyboard.up('w')
  await capture('lock')
  assert.ok(first.includes('Tower · Next ×1.6 · 1.0s'),first.join(', '))
  assert.ok(first.includes('Tower shot incoming')&&first.includes('exit'),first.join(', '))
  if(escape==='flash'){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40)
    const inside=await step(0)
    await capture('inside')
    assert.ok(inside.includes('In tower range')&&!inside.includes('exit'),inside.join(', '))
    await move(-40)
    const outside=await step(0)
    await capture('outside')
    assert.ok(outside.includes('Leaves tower range'),outside.join(', '))
    await up()
    assert.deepEqual(await step(1),['Tower shot incoming'])
    assert.deepEqual(await step(36),[])
  }else if(escape==='walk'){
    await p.keyboard.down('a')
    await p.keyboard.down('s')
    assert.deepEqual(await step(2),['Tower shot incoming'])
    await p.keyboard.up('a')
    await p.keyboard.up('s')
    assert.deepEqual(await step(32),[])
  }else{
    const last=await step(29)
    await capture('last')
    assert.ok(last.includes('Tower · Next ×1.6 · 0.03s'),last.join(', '))
    const next=await step(1)
    assert.ok(next.includes('Tower shot incoming')&&next.includes('Tower · Next ×2.2 · 1.0s'),next.join(', '))
  }
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',escape,'OK')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    await check(browser,740,320,'vault')
    if(process.env.TOWER_VAULT)return
    for(const [width,height] of [[740,320],[320,568]])await check(browser,width,height,'thunder')
    if(process.env.TOWER_DASH)return
    await betweenTicks(browser)
    await betweenTicks(browser,true)
    for(const scenario of [[1280,720,'dash'],[390,844,'dash'],[740,320,'dash'],[320,568,'dash'],[1280,720,'flash'],[390,844,'flash'],[844,390,'flash'],
      [320,568,'wait'],[568,320,'walk'],[1024,680,'wait']])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
