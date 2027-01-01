const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

// Use the production HUD and pause one simulation tick before the tap cue.
async function check(browser,width,height,touch,hero,slot,ticks,stop=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const sustained=ticks>90
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(10000)
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(async n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  },n)
  const timing=()=>p.locator('#attack').getAttribute('data-attack-timing')
  const capture=async label=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+hero+'-'+slot+'-'+width+'-'+(stop?'stop-':'')+label+'.jpg'})
  }
  try{
    await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false})))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("'+hero+'")')
    await press('#practice')
    await press('.opponents [value="109"]')
    await press('.practicePicker .gold')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('#resume')
    async function approach(){
      if(touch){
        const stick=await skillGesture(p,p.locator('#stick'),true)
        await stick.down()
        await stick.move(32,-32)
        await step(24)
        await stick.move(0,0)
        await stick.up()
      }else{
        await p.keyboard.down('w')
        await p.keyboard.down('d')
        await step(24)
        await p.keyboard.up('w')
        await p.keyboard.up('d')
      }
    }
    if(hero==='Ying')await approach()
    if(touch)await press('.spell.s'+slot)
    else await p.keyboard.press('qer'[slot])
    if(sustained&&hero!=='Angela'){
      // Enter melee range late so Daji survives the final pulse.
      await step(ticks-30)
      await approach()
    }else await step(ticks-6)
    if(touch)assert.ok(await p.isVisible('#stick'))
    assert.ok(await p.locator('#attack.recharging').count(),hero+' recovery ring missing')
    assert.notEqual(await timing(),'tap')
    await step(1)
    assert.equal(await timing(),'tap')
    await capture('open')
    if(hero==='Ying')assert.match(await p.getAttribute('#attack','aria-label'),/Peacemaker/)
    if(touch)await press('#attack')
    else await p.keyboard.press('Space')
    await step(1)
    assert.equal(await timing(),'queued')
    assert.match(await p.getAttribute('#attack','aria-description'),/Attack queued/)
    await capture('queued')
    if(hero==='Consort Yu'){
      if(touch)await press('.spell.s1')
      else await p.keyboard.press('e')
    }
    await step(3)
    assert.equal(await timing(),'queued')
    if(stop){
      // Stop on the very last frame, just before the tap would fire.
      if(touch)await press('.spell.s2')
      else await p.keyboard.press('r')
      await step(0)
      assert.notEqual(await timing(),'queued')
    }
    await step(1)
    if(stop)assert.notEqual(await timing(),'windup')
    // Peacemaker hits immediately and can keep moving through the flurry.
    else assert.equal(await timing(),hero==='Ying'?'move':'windup')
    if(hero==='Consort Yu')await p.waitForSelector('[data-effect="winds"]')
    // The skill can already have dealt damage. Within the first
    // second the practice DPS counter equals cumulative HP lost.
    const damage=async()=>Number((await p.innerText('#training')).match(/(\d+) DPS/)?.[1]??0)
    const before=await damage()
    await step(24)
    await capture('hit')
    if(sustained||hero==='Ying'){
      // A long channel changes the DPS denominator. Read the actual
      // attack in the combat log instead of inferring it from DPS.
      await press('#training')
      await press('#damageToggle')
      await press('#recentHits')
      const rows=p.locator('.practiceTimeline tbody tr')
      if(stop)assert.ok(await rows.count())
      else assert.match(await rows.first().innerText(),/Basic attack/i)
      assert.equal(await rows.filter({hasText:/Basic attack/i}).count(),stop?0:hero==='Ying'?4:1)
    }else assert.ok(await damage()>before,hero+' follow-up did not hit')
    assert.deepEqual(errors,[])
    console.log(width,height,hero,stop?'Stop canceled the queued attack':'tap, queue and impact passed')
  }catch(e){
    await capture('error')
    throw e
  }finally{await p.close()}
}

async function run(){
  const browser=await launch()
  try{
    for(const args of [
      ['Wukong',1,8],['Ying',2,42],['Angela',2,99],['Angela',2,99,true],['Wuyan',2,96],['Liu Shan',2,108],
      ['Consort Yu',2,24],['Sun Bin',0,8],['Hou Yi',1,18],
      ['Wuyan',0,8],['Kaizer',1,18],['Devara',0,6]
    ]){
      await check(browser,1280,720,false,...args)
      await check(browser,844,390,true,...args)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
