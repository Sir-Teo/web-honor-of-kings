const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(webgl?55000:18000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async label=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/support-'+label+'-'+width+'.png'})
  }
  await p.addInitScript(()=>{
    window.bombMarks=[]
    const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
    proto.fillText=function(text,x,y,...args){
      if(/^Bomb · /.test(text))bombMarks.push({text,x,y,half:this.measureText(text).width/2+5})
      return draw.call(this,text,x,y,...args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Luban No.7")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  // Exercise all three slow magnitudes in the real Practice HUD.
  const rank=width===320?1:width<1000?2:3
  if(rank===2)for(let i=0;i<4;i++)await press('.trainees section:first-child [data-action=level]')
  if(rank===3)await press('.trainees section:first-child [data-action=max]')
  await press('[data-targets]')
  await press('[data-formation=triangle]')
  await p.waitForSelector('#practiceStep:visible')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const sample=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    bombMarks.length=0
    for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)
    return {mark:bombMarks.at(-1),dps:document.querySelector('#training').lastElementChild.textContent,
      grenade:document.querySelector('.spell.s0').getAttribute('aria-description'),
      hint:document.querySelector('.spell.s2').getAttribute('aria-description'),
      caption:document.querySelector('#status>span').innerText}
  },n)
  // Let the formation notice clear before checking the live caption.
  await sample(76)
  const drag=await skillGesture(p,p.locator('.spell.s2'),touch)
  await drag.down()
  const held=await sample(0)
  await capture('held')
  assert.deepEqual(errors,[])
  assert.equal(held.mark,undefined)
  assert.equal(held.caption,'Scan 1/19 · 1 eligible',JSON.stringify(held))
  assert.ok(held.hint.includes(held.caption+' · Arthur'))
  assert.doesNotMatch(held.hint,/Hou Yi|Angela/)
  await drag.move(-33,33)
  const away=await sample(0)
  assert.equal(away.caption,'Scan 1/19 · 0 eligible')
  assert.doesNotMatch(away.hint,/Arthur|Hou Yi|Angela/)
  await drag.move(0)
  assert.deepEqual(await sample(0),held)
  await drag.up()
  const next=await sample(1)
  assert.equal(next.caption,'Scan 2/19 · 2 eligible')
  assert.ok(next.hint.includes(next.caption+' · Hou Yi · Angela'))
  const {text,x,y,half}=next.mark
  assert.match(text,/^Bomb · −\d+ HP · /)
  assert.ok(text.endsWith([null,'25%','37.5%','50%'][rank]+' slow'),text)
  const outcome=text.slice('Bomb · '.length)
  assert.ok(next.hint.includes('Bomb in 0.7s · Arthur · '+outcome))
  assert.doesNotMatch(next.grenade,/Bomb/)
  const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')]
    .map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
  assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
  assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
  await capture('next')
  const last=await sample(20),hit=await sample(1)
  assert.equal(last.mark?.text,text)
  assert.ok(last.hint.includes('Bomb in 0.03s · Arthur · '+outcome))
  assert.equal(hit.mark,undefined)
  assert.doesNotMatch(hit.hint,/Bomb/)
  assert.equal(hit.caption,next.caption)
  assert.equal(parseInt(hit.dps),Number(text.match(/−(\d+) HP/)[1]))
  assert.equal((await sample(8)).caption,'Scan 3/19 · 2 eligible')
  assert.equal((await sample(30)).caption,'Scan 4/19 · 2 eligible')
  await capture('live')
  assert.equal((await sample(344)).caption,'Scan 19/19 · 0 eligible')
  const end=await sample(1)
  assert.doesNotMatch(end.caption+end.hint,/Scan /)
  assert.ok(await p.locator('#buffs [data-effect=airSupport]').isVisible())
  console.log(width,height,webgl?'WebGL':'Canvas',held.hint,next.hint)
  assert.deepEqual(errors,[])
  await p.close()
}
async function run(){
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
