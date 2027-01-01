const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,name){
  const mech=name==='mech'
  const volley=name==='volley',blessing=name==='blessing',hammer=name==='hammer',slam=name==='slam',grenade=name==='grenade',wind=name==='breeze',gold=name==='arrows'
  const group=volley&&process.env.GROUP==='1'
  const runner=volley&&process.env.LEAD==='1'
  const skill=hammer||volley?'.spell.s2':grenade||gold?'.spell.s0':'.spell.s1'
  const title=mech?'Mech':volley?'Volley':blessing?'Blessing':hammer?'Hammer':slam?'Slam':gold?'Arrows':wind?'Breeze':grenade?'Grenade':'Afterglow'
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(webgl?55000:18000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(([webgl,blessing,volley,mech])=>{
    if(!webgl){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(mech?/^(?:.* · )?(?:2 hits · )?Stun [0-9.]+s · −\d+ HP/.test(text):volley?/^(\d+ hits? · |Fear \d)/.test(text):blessing?/^(−\d+ HP|\d+ shield)$/.test(text):/^(Center|Rim|Reveal|Launch|Pulse|(?:.+ · )?(?:Edge|Inner)) · /.test(text)){
        labels.push({text,x,y,color:this.fillStyle,half:this.measureText(text).width/2+5})
      }
      return fillText.call(this,text,x,y,...args)
    }
  },[webgl,blessing,volley,mech])
  // Detect only forecast shading. Damage after impact uses the same
  // sprite at full opacity and should not count as another preview.
  await p.addInitScript(([sx,sy])=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    window.shaded=new Set()
    proto.drawImage=function(img,...args){
      if(this.canvas.id==='overlay'&&this.globalAlpha===.72&&args[0]===sx&&args[1]===sy&&args[6]>0)
        shaded.add(this.getTransform().e+','+this.getTransform().f)
      return draw.call(this,img,...args)
    }
  },require('../web/assets/bars.json').Battle_redHp_deductionHigh)
  const press=s=>touch?p.tap(s):p.click(s)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+title.toLowerCase()+'-aim-'+name+'-'+width+'.png'})
  }
  const sample=n=>p.evaluate(async ({n,skill})=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    labels.length=0
    shaded.clear()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return {bars:shaded.size,dps:document.querySelector('#training').lastElementChild.textContent,hint:document.querySelector(skill).getAttribute('aria-description'),
      marks:[...new Map(labels.map(b=>[b.text+b.x+','+b.y,b])).values()]}
  },{n,skill})
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  const hero=mech?'Liu Shan':slam||hammer?'Wuyan':gold||blessing||volley?'Garuda':wind?'Xiao Qiao':grenade?'Luban No.7':'Hou Yi'
  await press('.roster button:has-text("'+hero+'")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  if(runner||group)await press('[data-motion=strafe]')
  await press(group?'[data-formation=pair]':runner?'[data-formation=solo]':mech||hammer||blessing||volley?'[data-formation=line]':'[data-formation=pair]')
  await p.waitForSelector('#practiceStep:visible')
  // Establish a visible stride in Pair. In Solo, wait for the turn.
  if(group)await sample(3)
  else if(runner)await sample(64)
  const dash=async()=>{
    const gesture=await skillGesture(p,p.locator('.spell.s0'),touch)
    await gesture.down()
    await gesture.move(40,-40)
    await gesture.up()
  }
  if(slam)await dash()
  if(mech){
    await press('.spell.s2')
    await sample(26)
  }
  const drag=await skillGesture(p,p.locator(skill),touch)
  await drag.down()
  const held=await sample(0)
  if(mech){
    assert.equal(held.bars,1)
    assert.equal(held.marks.length,1)
    const [{x,y,half,text}]=held.marks
    assert.match(text,/^2 hits · Stun 1s · −\d+ HP$/)
    assert.ok(held.hint.includes('Arthur · '+text))
    assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
    await snap('held')
    await drag.up()
    const next=await sample(8)
    assert.match(next.hint,/Smash 0\.03s · Arthur · Stun 1s · −\d+ HP/)
    assert.equal(next.marks.length,1)
    const done=await sample(1)
    const damage=s=>Number(s.match(/−(\d+) HP/)[1])
    const total=parseInt(done.dps)
    assert.ok(Math.abs(total-parseInt(held.dps)-damage(text))<=1)
    assert.ok(Math.abs(total-parseInt(next.dps)-damage(next.hint))<=1)
    assert.deepEqual(done.marks,[])
    console.log(width,height,webgl?'WebGL':'Canvas',held.hint,done.dps)
    assert.deepEqual(errors,[])
    await p.close()
    return
  }
  if(blessing||volley){
    const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')]
      .map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
    for(const {x,y,half,text} of held.marks){
      assert.ok(held.hint.includes(text))
      assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
      assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
    }
  }
  if(group||runner){
    const mode=group?'group':'lead'
    assert.equal(held.bars,group?2:1,JSON.stringify(held))
    assert.equal(held.marks.length,held.bars)
    if(group){
      assert.match(held.hint,/Next 15 arrows · 14 hits · 2 heroes · Arthur · 1 hit · −\d+ HP · Hou Yi · 13 hits · −\d+ HP/)
      const [a,b]=held.marks
      assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
      assert.equal(held.marks.find(m=>m.text.startsWith('13 hits')).color,'#ffda72')
      assert.equal(held.marks.find(m=>m.text.startsWith('1 hit')).color,'#97ffea')
    }else assert.match(held.hint,/Next 15 arrows · Arthur · 11 hits · −\d+ HP/)
    await snap(mode)
    await drag.move(43)
    const away=await sample(0)
    assert.match(away.hint,/Next 15 arrows · 0 hits/)
    assert.equal(away.bars,0)
    await drag.move(0)
    assert.equal((await sample(0)).hint,held.hint)
    await drag.up()
    const live=await sample(28)
    assert.deepEqual(live.marks.map(m=>m.text),held.marks.map(m=>m.text))
    await snap(mode+'-live')
    const end=await sample(group?26:23)
    const total=held.marks.reduce((sum,m)=>sum+Number(m.text.match(/−(\d+) HP/)[1]),0)
    // Each badge rounds separately. The Practice counter rounds the sum.
    assert.ok(Math.abs(parseInt(end.dps)-total)<held.bars,end.dps)
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas',held.hint,end.dps)
    await p.close()
    return
  }
  if(volley){
    assert.equal(held.bars,1)
    assert.equal(held.marks.length,1)
    assert.match(held.hint,/Next 15 arrows · Arthur · 15 hits · −\d+ HP/)
    await snap('held')
    await drag.move(43)
    const away=await sample(0)
    assert.match(away.hint,/Next 15 arrows · 0 hits/)
    assert.deepEqual(away.marks,[])
    assert.equal(away.bars,0)
    await drag.move(0)
    assert.equal((await sample(0)).hint,held.hint)
    await drag.up()
    const launch=await sample(28)
    assert.equal(launch.bars,1)
    assert.equal(launch.marks[0].text,held.marks[0].text)
    const live=await sample(21)
    assert.equal(parseInt(live.dps),Number(held.hint.match(/−(\d+) HP/)[1]))
    assert.match(live.hint,/Burst · 74 arrows · Next 15 arrows/)
    await snap('live')
    const center=async(selector,id)=>{
      const {x,y,width,height}=await p.locator(selector).boundingBox()
      return {x:x+width/2,y:y+height/2,id}
    }
    const send=touch&&await require('./send-touch.cjs')(p)
    const button=await center(skill,1)
    if(touch)await send('touchStart',button)
    else await p.keyboard.down('r')
    const recast=await sample(0)
    assert.doesNotMatch(recast.hint,/Next 15 arrows/)
    assert.match(recast.hint,/Dread in 0\.5s · 1 hero · Arthur · Fear 0\.5s/)
    assert.match(recast.hint,/Fear 0\.5s · 12 hits · −\d+ HP/)
    assert.equal(recast.marks.length,1)
    assert.match(recast.marks[0].text,/^Fear 0\.5s · −\d+ HP$/)
    assert.equal(recast.bars,1)
    await snap('burst')
    if(touch){
      const stick=await center('#stick',2)
      await send('touchStart',button,stick)
      await send('touchMove',button,{...stick,x:stick.x+40})
    }else await p.keyboard.down('d')
    const moving=await sample(0)
    assert.match(moving.hint,/Dread in 0\.5s · 2 heroes · Arthur · Fear 0\.5s · 8 hits · −\d+ HP · Hou Yi · Fear 0\.5s · 6 hits · −\d+ HP/)
    assert.equal(moving.marks.length,2)
    assert.equal(moving.bars,2)
    const readDamage=m=>m.marks.map(b=>Number(b.text.match(/−(\d+) HP/)[1])).sort((a,b)=>a-b)
    const [small,large]=readDamage(moving)
    // Both heroes take one equal pulse. The difference comes from
    // Arthur catching two more arrows than Hou Yi.
    const arrow=parseInt(live.dps)/15
    assert.ok(Math.abs(large-small-2*arrow)<=1.1,JSON.stringify({small,large,arrow}))
    assert.ok(small>6*arrow)
    const caption=await p.locator('#status>span').innerText()
    assert.ok(caption.includes('Dread in 0.5s · 2 heroes'),caption)
    if(touch)assert.ok(caption.includes('74 arrows\n'),caption)
    const [a,b]=moving.marks
    assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
    for(const {x,y,half} of moving.marks)assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
    await snap('steer')
    if(touch)await send('touchEnd',button)
    else await p.keyboard.up('r')
    const last=await sample(14)
    assert.match(last.hint,/Dread in 0\.03s · 2 heroes/)
    assert.equal(last.bars,2)
    assert.deepEqual(readDamage(last),[small,large])
    assert.equal(last.marks.length,2)
    await snap('windup')
    const end=await sample(1)
    await sample(16)
    if(touch)await send('touchEnd')
    else await p.keyboard.up('d')
    assert.deepEqual(end.marks,[])
    assert.doesNotMatch(end.hint||'',/Dread in/)
    await press('#training')
    await press('#damageToggle')
    await press('#targetDamage')
    const rows=p.locator('#damageStats .practiceDamage tbody tr')
    // The first sixteen hits came from the forward cast. At Dread's
    // release they still fit the one-second minimum DPS window.
    for(const [name,hits,total] of [['Arthur',25,parseInt(last.dps)+large],['Hou Yi',7,small]]){
      const row=rows.filter({hasText:name})
      assert.equal(await row.locator('small').innerText(),hits+' hits')
      const actual=Number((await row.locator('strong').innerText()).replaceAll(',',''))
      assert.ok(Math.abs(total-actual)<=1,JSON.stringify({name,total,actual}))
    }
    await snap('report')
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas',held.hint,live.dps,moving.hint)
    await p.close()
    return
  }
  if(blessing){
    assert.equal(held.bars,1)
    assert.match(held.hint,/\d+ shield until broken · 3s speed boost · Arthur · −\d+ HP/)
    assert.equal(held.marks.length,2,JSON.stringify(held))
    const [a,b]=held.marks
    assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
    await snap('held')
    await drag.up()
    const hit=await sample(1)
    assert.deepEqual(hit.marks,[])
    assert.doesNotMatch(hit.hint||'',/shield for/)
    assert.equal(parseInt(hit.dps),Number(held.hint.match(/−(\d+) HP/)[1]))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas',held.hint,hit.dps)
    await p.close()
    return
  }
  if(hammer){
    assert.match(held.hint,/Hammer 0\.4s · 8 pulses left · Arthur · Inner · −\d+ HP/)
    assert.equal(held.bars,1)
    await snap('held')
    await drag.up()
    await sample(4)
    const steer=await skillGesture(p,p.locator('.spell.s0'),touch)
    await steer.down()
    await steer.move(40,-40)
    const aimed=await sample(0)
    assert.match(await p.getAttribute('.spell.s0','aria-description'),/Hammer 0\.3s · Edge ×1\.5 · 8 pulses left · Arthur · Inner · −\d+ HP · Hou Yi · Edge · −\d+ HP/)
    assert.equal(aimed.bars,2)
    assert.equal(aimed.marks.length,2)
    const [a,b]=aimed.marks
    assert.match(a.text,/^Arthur · Inner/)
    assert.match(b.text,/^Hou Yi · Edge/)
    assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
    for(const {x,y,half} of aimed.marks)assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
    await snap('dash')
    await steer.up()
    const last=await sample(7)
    assert.match(last.hint,/Hammer 0\.03s · Edge ×1\.5 · 8 pulses left/)
    assert.deepEqual(last.marks.map(b=>b.text).sort(),aimed.marks.map(b=>b.text).sort())
    await snap('last')
    const hit=await sample(1)
    const damage=last.marks.reduce((sum,b)=>sum+Number(b.text.match(/−(\d+) HP/)[1]),0)
    assert.ok(Math.abs(parseInt(hit.dps)-damage)<=1,JSON.stringify({hit,damage}))
    assert.match(hit.hint,/Hammer 0\.4s · 7 pulses left/)
    await snap('next')
    assert.match((await sample(83)).hint,/Hammer 0\.03s · 1 pulse left/)
    const done=await sample(1)
    assert.equal(done.bars,0)
    assert.deepEqual(done.marks,[])
    assert.doesNotMatch(done.hint||'',/pulses? left/)
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','Line, dash, edge and final pulse',hit.dps)
    await p.close()
    return
  }
  if(slam)assert.match(held.hint,/Slam 1\.0s · Arthur · Center · −1143 HP · Hou Yi · Rim · −809 HP/)
  else if(gold)assert.match(held.hint,/Arrows 0\.8s · Arthur · Pulse · −\d+ HP · 15% slow · Up to 5 pulses · Hou Yi · Pulse · −\d+ HP · 15% slow · Up to 5 pulses/)
  else if(wind)assert.match(held.hint,/Breeze 0\.6s · Arthur · Launch · −\d+ HP · 1\.5s airborne · Hou Yi · Launch · −\d+ HP · 1\.5s airborne/)
  else if(grenade)assert.match(held.hint,/Grenade 0\.6s · Sight 2s · Arthur · Reveal · −496 HP · 30% slow · Hou Yi · Reveal · −525 HP · 30% slow/)
  else assert.match(held.hint,/Afterglow 0\.8s · Arthur · Center · −503 HP · 30% slow · Angela · Rim · −248 HP · 15% slow/)
  assert.equal(held.marks.length,2)
  assert.equal(held.bars,2)
  const [a,b]=held.marks.sort((a,b)=>b.color.localeCompare(a.color))
  assert.equal(a.color,'#ffda72')
  assert.equal(b.color,'#a3ffb7')
  assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
  for(const {x,y,half} of held.marks)assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
  await snap('held')
  await drag.move(-44,slam?44:0)
  const manual=await sample(0)
  assert.doesNotMatch(manual.hint,/ · (Center|Rim|Reveal|Launch|Pulse) · /)
  assert.deepEqual(manual.marks,[])
  assert.equal(manual.bars,0)
  await snap('manual')
  await drag.up()
  assert.equal((await sample(slam?36:grenade?18:24)).dps,'')
  await press('#training')
  await press('[data-targets]')
  await press('[data-formation=pair]')
  await p.waitForSelector('#practiceStep:visible')
  if(slam)await dash()
  await drag.down()
  assert.equal((await sample(0)).hint,held.hint)
  await drag.up()
  const phases=slam?[[1,'queued','1.0s'],[7,'landed','0.8s'],[21,'last','0.03s']]:
    gold?[[1,'draw','0.8s'],[8,'field','0.5s'],[14,'last','0.03s']]:
    wind?[[1,'draw','0.6s'],[1,'field','0.5s'],[6,'release','0.3s'],[8,'last','0.03s']]:
    [[grenade?2:7,'draw','0.6s'],[1,'field','0.5s'],[14,'last','0.03s']]
  for(const [n,phase,time] of phases){
    const pending=await sample(n)
    assert.ok(pending.hint.includes(title+' '+time),pending.hint)
    assert.deepEqual(pending.marks.map(b=>b.text).sort(),held.marks.map(b=>b.text).sort())
    assert.equal(pending.dps,'')
    assert.equal(pending.bars,2)
    await snap(phase)
  }
  const hit=await sample(1)
  if(!gold)assert.doesNotMatch(hit.hint||'',/(Slam|Afterglow|Grenade|Breeze) [0-9]/)
  const damage=held.marks.reduce((sum,b)=>sum+Number(b.text.match(/−(\d+) HP/)[1]),0)
  assert.ok(Math.abs(parseInt(hit.dps)-damage)<=1,JSON.stringify({hit,damage}))
  if(gold){
    assert.match(hit.hint,/Arrows 0.5s .*Up to 4 pulses/)
    assert.equal(hit.marks.length,2)
    const last=await sample(59)
    assert.match(last.hint,/Arrows 0.03s .*Last pulse/)
    assert.equal(last.marks.length,2)
    await snap('fifth')
    const end=await sample(1)
    assert.doesNotMatch(end.hint||'',/Arrows 0/)
    assert.deepEqual(end.marks,[])
    // Five hits spread over two seconds. The meter rounds the total
    // after summing the unrounded damage of all ten contacts.
    assert.ok(Math.abs(parseInt(end.dps)-damage*2.5)<=3,JSON.stringify({end,damage}))
  }else assert.deepEqual(hit.marks,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Pair held, dragged, released and resolved',hit.dps)
  if(!gold)await snap('hit')
  if(wind){
    const end=await sample(5)
    assert.equal(end.dps,hit.dps)
    assert.deepEqual(end.marks,[])
  }
  assert.deepEqual(errors,[])
  await p.close()
}
module.exports=async function checkBlast(name){
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const screen of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await check(browser,...screen,name)
  }finally{await browser.close()}
}
