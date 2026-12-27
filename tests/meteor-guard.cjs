const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,own){
  const touch=width<1000,canvas=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const capture=async label=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/meteor-check-'+label+width+'.jpg'})
  }
  await page.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:true,holdSkillInfo:false,autoAttack:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,fill}=c
    window.readings=[]
    c.fillText=function(text,...args){
      if(/^(First meteor · |Meteor \d)/.test(text))readings.push(text)
      return fillText.call(this,text,...args)
    }
    c.fill=function(...args){
      if(this.fillStyle==='#fff1a0')readings.push('fall')
      if(this.fillStyle==='#ff8fd2')readings.push('hit')
      return fill.call(this,...args)
    }
  },canvas)
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  const pick=own?'Xiao Qiao':'Wukong'
  await press('.roster button:has-text("'+pick+'")')
  await press('#practice')
  await press('.opponents [value="'+(own?167:106)+'"]')
  await press('.practicePicker .gold')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const step=n=>page.evaluate(async ticks=>{
    const button=document.querySelector('#practiceStep')
    while(ticks-->0)button.click()
    await new Promise(requestAnimationFrame)
    readings.length=0
    await new Promise(requestAnimationFrame)
    return readings.slice()
  },n)
  if(own){
    await press('#resume')
    await page.waitForSelector('#practiceStep:visible')
    // Let the opening lane notice expire so the live readout has space.
    await step(75)
    const skill=page.locator('.spell.s2')
    const send=touch&&await sendTouch(page)
    async function hold(){
      if(!touch)return page.keyboard.down('r')
      const b=await skill.boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
    }
    const release=()=>touch?send('touchEnd'):page.keyboard.up('r')
    await hold()
    const search=async hint=>{
      const text=await skill.getAttribute('aria-description')
      assert.ok(text?.includes(hint),String(text))
    }
    const preview=await step(0)
    await search('Search 1/12 · Wukong')
    assert.match(await page.innerText('#status span'),/Search 1\/12 · Wukong/)
    await capture('aim')
    assert.match(preview.join(),/First meteor · −(\d+) HP/)
    const damage=preview[0].match(/−(\d+)/)[1]
    await release()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(1),['fall'])
    await search('Search 2/12 · Wukong')
    assert.match(await page.innerText('#status span'),/Search 2\/12 · Wukong/)
    await capture('pending')
    assert.deepEqual(await step(12),['hit'])
    assert.match(await page.innerText('#training small'),new RegExp(damage+' DPS'))
    assert.deepEqual(await step(5),['hit','fall'])
    await search('Search 3/12 · Wukong')
    await capture('second')
    assert.deepEqual(await step(40),['hit','hit','hit','hit'])
    await search('Search 5/12 · No target')
    await capture('cap')
    assert.deepEqual(await step(123),[])
    assert.ok(!(await skill.getAttribute('aria-description'))?.includes('Search '))
    await press('#training')
    await press('[data-targets]')
    await press('[data-formation=pair]')
    await page.waitForSelector('#practiceStep:visible')
    await hold()
    const pair=await step(0)
    await search('Search 1/12 · 1 in 2 heroes')
    assert.equal(pair.filter(t=>t.startsWith('First meteor')).length,2)
    await capture('pair')
    await release()
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="2"]')
    await press('.castMenu .gold')
    await page.waitForSelector('#practiceStep:visible')
    assert.deepEqual(await step(31),[])
    assert.deepEqual(await step(1),['Meteor 1/4 · 0.4s'])
    await page.waitForSelector('.spell.s0[data-block]')
    await capture('block')
    assert.deepEqual(await step(10),['Meteor 1/4 · 0.07s'])
    await press('.spell.s0')
    assert.deepEqual(await step(2),[])
    // The next search falls inside Shroud's 200 ms immunity.
    assert.deepEqual(await step(3),[])
    assert.deepEqual(await step(15),['Meteor 1/4 · 0.4s'])
    assert.deepEqual(await step(15),['Meteor 2/4 · 0.4s'])
    await capture('repeat')
    await press('#training')
    await press('#damageToggle')
    await press('#recentHits')
    await page.waitForSelector('.practiceTimeline tr:has-text("Meteor Storm")')
    assert.match(await page.innerText('.practiceTimeline'),/Shroud/i)
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,await page.locator('canvas[data-layer=ground]').count()?'WebGL':'Canvas')
  await page.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[320,568]]){
      for(const own of [true,false])await check(browser,width,height,own)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
