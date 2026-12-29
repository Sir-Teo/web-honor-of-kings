const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,edge=false,flash=false){
  const crossing=edge==='cross',thunder=flash==='thunder',vault=flash==='vault'
  const touch=width<1000,canvas=width<600,oak=id===174,sling=id===153,bomb=id===118
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^((Time Bomb|Sling|Oak Bolt|Soul Impact) · |In Sling|Clears Sling|In bomb path|Clears bomb|Bomb follows)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(thunder?'Devara':flash&&!vault?'Arthur':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  if(thunder||vault)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.hero=this.player
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(sling?1:0)+'"]')
  if(edge)await press('.castMenu input[aria-keyshortcuts="F"]')
  if(bomb)assert.match(await p.textContent('.castNotes small'),/Time Bomb range 11/)
  if(sling)assert.match(await p.textContent('.castNotes small'),edge?
    /Sling range 9\.5 .*Aim fixed here/:/Sling range 9\.5 .*Aims at you in 1s/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  const name=bomb?'Time Bomb':sling?'Sling':oak?'Oak Bolt':'Soul Impact'
  const start=bomb?38:sling?33:oak?52:41,count=bomb||sling?7:oak?3:6
  if(edge){
    // Step toward a flank during the windup. The heading stays private.
    const moves=crossing?(bomb?10:sling?12:oak?9:18):(bomb?5:sling?8:oak?6:14)
    assert.deepEqual(await step(start-1-moves),[])
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(moves),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
  }else assert.deepEqual(await step(start-1),[])
  if(crossing){
    // Stand outside the fixed cast, turn into it, then reverse without
    // advancing the simulation. No dodge arrow is needed at rest.
    assert.deepEqual(await step(1),[])
    const stick=touch&&await skillGesture(p,p.locator('#stick'),true)
    if(touch){await stick.down();await stick.move(-30,-30)}
    else{await p.keyboard.down('w');await p.keyboard.down('a')}
    const expected=name+' · Entering · '+(sling?'0.23s':oak?'0.10s':'0.20s')
    assert.deepEqual(await step(0),[expected])
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pierce-cross-'+width+'-'+id+'.jpg'})
    if(touch)await stick.move(30,30)
    else{
      await p.keyboard.up('w');await p.keyboard.up('a')
      await p.keyboard.down('s');await p.keyboard.down('d')
    }
    assert.deepEqual(await step(0),[])
    assert.deepEqual(await step(count+4),[])
    assert.deepEqual(errors,[])
    console.log(width,height,name,'reversed')
    await p.close()
    return
  }
  const opening=await step(1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(vault?'bomb-vault-incoming-':'incoming-')+width+'.jpg'})
  assert.ok(opening.includes(name+(bomb||sling?' · 0.23s':oak?' · 0.10s':' · 0.20s')),opening.join(' '))
  assert.equal(opening.includes('exit'),edge,opening.join(' '))
  if(edge){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(count-1),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
    assert.deepEqual(await step(4),[])
  }else if(vault){
    await p.waitForSelector('.spell.s0[data-block]')
    const hp=await p.evaluate(()=>{
      match.add(1,'minion',{x:hero.x+1.2,y:hero.y+1.2},5000,0,0).skin='warrior1'
      return hero.hp
    })
    const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
    await dash.down()
    await dash.move(40,40)
    await dash.up()
    // Clear the prompt at commitment, before the approach or airborne step.
    assert.deepEqual(await step(1),[])
    assert.ok(await p.evaluate(()=>!!hero.sweepDash))
    await p.waitForSelector('.spell.s0[data-block]',{state:'detached'})
    assert.deepEqual(await step(3),[])
    assert.ok(await p.evaluate(()=>!!hero.leap))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/bomb-vault-clear-'+width+'.png'})
    assert.deepEqual(await step(count),[])
    assert.deepEqual(await p.evaluate(()=>[hero.hp,!!hero.bomb]),[hp,false])
  }else if(thunder){
    const dash=await skillGesture(p,p.locator('.spell.s0'),touch)
    await dash.down()
    await dash.move(40,40)
    await dash.up()
    // The first step is still inside the projectile's path. The committed dash
    // clears its width by the contact tick, so remove the warning now.
    assert.deepEqual(await step(1),[])
    const guard=await p.evaluate(()=>hero.lightningDash&&hero.shield)
    assert.ok(guard>0)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(sling?'sling':'soul')+'-thunder-'+width+'.jpg'})
    assert.deepEqual(await step(count+3),[])
    assert.equal(await p.evaluate(()=>hero.shield),guard)
  }else if(flash==='carry'){
    assert.deepEqual(await step(count),[])
    const badge=p.locator('#buffs [data-effect=timeBomb]')
    await badge.waitFor()
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,40)
    const attached=await step(0)
    assert.ok(attached.includes('Bomb follows · 3.0s'),attached.join(', '))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/bomb-follows-'+width+'.png'})
    await up()
    await step(89)
    assert.match(await badge.getAttribute('aria-label'),/0\.03s/)
    await step(1)
    await badge.waitFor({state:'hidden'})
  }else if(flash){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const unsafe=await step(0)
    assert.ok(unsafe.some(label=>label.startsWith(bomb?'In bomb path · ':'In Sling · ')),unsafe.join(', '))
    await move(40,40)
    const clear=await step(0)
    assert.ok(clear.includes(bomb?'Clears bomb':'Clears Sling'),clear.join(', '))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(bomb?'bomb':'sling')+'-flash-'+width+'.png'})
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(count),[])
  }else if(touch){
    await p.waitForSelector('.spell.s0[data-block]')
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(count+6),[])
  }else{
    assert.deepEqual(await step(count-1),[name+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  const renderer=await p.locator('canvas[data-layer=ground]').count()?'WebGL':'Canvas'
  console.log(width,height,name,renderer,edge?'dodged':vault?'vaulted':thunder?'dashed':flash?'Flashed':touch?'blocked':'hit')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [
      [320,568,118,false,'vault'],[320,568,109,false,'thunder'],[740,320,109,'cross'],[1280,720,153,'cross'],[390,844,118,'cross'],[844,390,174,'cross'],
      [390,844,118,false,true],[320,568,118],[844,390,118,true],[390,844,118,false,'carry'],
      [390,844,153,false,'thunder'],[390,844,153,false,true],[320,568,153],[844,390,153,true],[1280,720,153],
      [1280,720,109,true],[1024,680,174,true],[390,844,109],[844,390,174],[320,568,174],[1366,768,109]])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
