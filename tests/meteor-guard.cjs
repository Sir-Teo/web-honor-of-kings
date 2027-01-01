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
    const haste=page.locator('#buffs [data-effect="breeze"]')
    assert.equal(await haste.getAttribute('data-timer'),'6.0s')
    assert.match(await haste.getAttribute('aria-label'),/Encouraging Thoughts.*\+25% speed/)
    assert.deepEqual(await step(12),['hit'])
    assert.equal(await haste.getAttribute('data-timer'),'5.6s')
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

async function steer(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('frames.project(visible)',
      '$&;window.drawn=flat?flat.actors.drawn:models').replace('stormHint=search.hint','window.search=search;$&')
      .replace(/const ringOrigin=indicator.*$/m,'$&;window.stormRing=ringOrigin')
      .replace('const point=stormAnchor(search,e)','const point=stormAnchor(search,e);window.meteorPoint=point')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,166,169],[167,112,193,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoBuy:false,autoAttack:false,edgeCancel:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:50,level:4,ranks:[1,1,1],silence:20.2})
        window.foe=Object.assign(g.heroes[5],{x:58.8,y:50,empowered:24,revealed:50,hp:5000,max:5000})
        // The staff stops 0.6 units short. Land just inside the
        // stationary search circle so walking west loses the target.
        const soldier=g.add(0,'minion',{x:53.3,y:50},5000,1,1)
        soldier.skin='warrior0'
        g.attack(foe,soldier)
        if(!foe.staffDash)throw Error('Staff did not start')
        const choose=g.sample.bind(g)
        g.sample=pool=>{
          if(pool.includes(foe))window.drawAt={at:g.time,x:foe.x,origin:p.x}
          return choose(pool)
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Xiao Qiao")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const send=await sendTouch(page)
  const stick=await page.locator('#stick').boundingBox(),box=await page.locator('.spell.s2').boundingBox()
  const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:2}
  const west={...center,x:center.x-34},east={...center,x:center.x+34}
  async function sample(tag,n=0){
    const read=await page.evaluate(n=>{
      window.search=window.meteorPoint=null
      step(n)
      return {at:search.at,ring:stormRing.x,origin:search.origin.x,x:window.meteorPoint?.x,queued:!!game.input.bufferedSkill,
        hint:search.hint,aria:document.querySelector('.spell.s2').getAttribute('aria-description'),
        drawn:!!window.drawAt}
    },n)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/meteor-steer-'+tag+'-'+width+'.png'})
    assert.ok(!read.drawn&&read.aria.includes(read.hint),JSON.stringify(read))
    if(!read.queued)assert.equal(read.ring,read.origin)
    return read
  }
  await send('touchStart',center)
  await send('touchMove',west)
  await send('touchStart',west,press)
  await page.waitForFunction(()=>game.input.move.x<-.9&&game.input.shape)
  const miss=await sample('miss')
  assert.equal(miss.hint,'Search 1/12 · No target')
  assert.ok(miss.origin<45.2&&!miss.x)
  await send('touchMove',east,press)
  await page.waitForFunction(()=>game.input.move.x>.9)
  const hit=await sample('held')
  assert.equal(hit.hint,'Search 1/12 · Wukong')
  assert.ok(hit.origin>46.8&&Math.abs(hit.x-53.9)<1e-7)
  await send('touchEnd',press)
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  assert.equal(queued.hint,hit.hint)
  assert.equal(queued.x,hit.x)
  assert.ok(Math.abs(queued.origin-hit.origin)<1e-7)
  const actual=await page.evaluate(()=>{
    step(4)
    if(window.drawAt)throw Error('early search')
    step(1)
    const first=game.fx.find(f=>f.kind==='meteor')
    return {...window.drawAt,selected:first?.target===foe}
  })
  await send('touchEnd')
  assert.ok(actual.selected&&actual.at===hit.at&&actual.x===hit.x&&Math.abs(actual.origin-hit.origin)<1e-7)
  assert.deepEqual(errors,[])
  console.log(width,height,'Meteor Storm',miss.hint,hit.hint,actual)
  await page.close()
}

;(async()=>{
  const browser=await launch()
  try{
    if(!process.argv[3]||process.argv[3]==='steer'){
      for(const [width,height] of [[320,568],[844,390]])await steer(browser,width,height)
      if(process.argv[3]==='steer')return
    }
    for(const [width,height] of [[1280,720],[740,320],[320,568]]){
      for(const own of [true,false])await check(browser,width,height,own)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
