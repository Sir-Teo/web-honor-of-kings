const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id){
  const touch=width<1000,arthur=id===166
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+name+width+'.jpg'})
  }
  if(width<400)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(key,...args){
      return key.startsWith('webgl')?null:get.call(this,key,...args)
    }
  })
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Consort Yu")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  if(touch)await press('#enemyCast')
  else await p.keyboard.press('c')
  const attack='.castOptions [aria-keyshortcuts=A]'
  assert.equal(await p.isChecked(attack),false)
  if(touch)await press(attack)
  else await p.keyboard.press('a')
  assert.ok(await p.isChecked(attack))
  assert.match(await p.textContent('.castNotes small'),/one basic attack/i)
  assert.ok(await p.evaluate(()=>document.querySelector('dialog[open]').scrollWidth<=document.querySelector('dialog[open]').clientWidth+1))
  if(!arthur)assert.match(await p.textContent('.castNotes small'),/Staff range 5 · Move 0\.7 units closer/)
  await capture('menu')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(n=>{while(n-->0)document.querySelector('#practiceStep').click()},n)
  if(arthur)await step(30)
  else{
    // Close the initial 5.66-unit gap during the one-second countdown.
    const walk=await require('./skill-gesture.cjs')(p,p.locator('#stick'),touch)
    await walk.down()
    await walk.move(34,-34)
    await step(10)
    await walk.up()
    await step(20)
  }
  await p.waitForFunction(()=>document.querySelector('#training time').textContent==='ATK')
  const button=p.locator('.spell.s1')
  assert.equal(await button.getAttribute('data-block'),null)
  await step(arthur?3:1)
  await p.waitForSelector('.spell.s1[data-block]:has-text("Guard")')
  assert.match(await button.getAttribute('aria-description'),arthur?/Guard Arthur’s attack/:/Guard Wukong’s attack/)
  await capture('guard')
  await step(2)
  if(arthur){
    await p.waitForSelector('.spell.s1[data-block]:has-text("Resist")')
    assert.match(await button.getAttribute('aria-description'),/Resist silence/)
    await capture('resist')
  }
  if(touch)await press('.spell.s1')
  else await p.keyboard.press('e')
  await step(11)
  await p.waitForSelector('.spell.s1.cool:not([data-block])')
  assert.equal(await button.getAttribute('data-blocked'),null)
  await press('#training')
  await press('#damageToggle')
  await press('#recentHits')
  const hits=p.locator('.practiceTimeline tbody tr')
  await hits.first().waitFor()
  assert.equal(await hits.count(),1)
  assert.match(await hits.innerText(),/Winds.*Blocked/s)
  await capture('result')
  assert.deepEqual(errors,[])
  console.log(width,height,arthur?'Valiant Charge':'Enhanced staff','guarded in Practice')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720,166],[320,568,167],[568,320,166],[390,844,166],[844,390,167]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
