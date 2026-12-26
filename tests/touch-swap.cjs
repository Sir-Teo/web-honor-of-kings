// Check native touch events and keyboard focus in the real shadow preview.
// Compare saved sockets to untouched live positions on a second viewport.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function staticFeedback(browser,reduced){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:740,height:320},
    reducedMotion:reduced?'reduce':'no-preference'})
  p.setDefaultTimeout(9000)
  const bursts=[]
  p.on('request',r=>{if(r.url().endsWith('/layout-burst.png'))bursts.push(r.url())})
  if(!reduced)await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'})))
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#settings')
  await p.tap('.editLayout')
  await p.tap('[data-button=skill0]')
  await p.tap('[data-button=skill1]')
  assert.match(await p.innerText('.layoutTools [role=status]'),/swapped/)
  assert.equal(await p.locator('.layoutBurst').count(),0)
  assert.deepEqual(bursts,[])
  await p.close()
}

async function checkSockets(browser){
  const p=await browser.newPage({hasTouch:true,isMobile:true})
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#settings')
  await p.tap('.editLayout')
  await p.selectOption('.layoutScope select:first-child','153')
  await p.waitForFunction(()=>document.querySelector('.layoutPreview').shadowRoot.querySelector('#attack').clientWidth>50)
  for(const [width,height] of [[320,568],[390,844],[320,260],[375,320],[480,260],[740,260],[568,320],[740,320],[844,390],[1136,640],[1280,720]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(async()=>{
      const {applyTouchLayout,controlNodes,swapSkills,skillButton}=await import('./touch-layout.js')
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const root=document.querySelector('.layoutPreview').shadowRoot
      const buttons=controlNodes(root),keys=Object.keys(buttons).filter(skillButton)
      const issues=[]
      let samples=0
      const circle=el=>{
        const r=el.getBoundingClientRect()
        return [r.x+r.width/2,r.y+r.height/2,r.width]
      }
      const measure=(key,upgrade=false)=>circle(upgrade?buttons[key].nextElementSibling:buttons[key])
      const base=Object.fromEntries(keys.map(k=>[k,measure(k)]))
      const plus=Object.fromEntries(keys.filter(k=>k.startsWith('skill')).map(k=>[k,measure(k,true)]))
      // The editor shows the same circles as the live HUD. A tap near
      // the rim of a skill or joystick must not spend a skill point.
      function checkUpgrades(items=[]){
        const circles=Object.keys(buttons).map(k=>[k,...measure(k)])
        for(const item of items)circles.push([item.id,...circle(item)])
        for(const key of Object.keys(plus)){
          const [x,y,w]=measure(key,true)
          if(x<w/2||y<w/2||x+w/2>innerWidth||y+w/2>innerHeight)issues.push('clipped '+key)
          for(const [name,cx,cy,size] of circles){
            const gap=Math.hypot(x-cx,y-cy)-(w+size)/2
            if(gap<-.1)issues.push({upgrade:key,name,gap})
          }
          circles.push(['upgrade '+key,x,y,w])
        }
      }
      for(const [i,a] of keys.entries())for(const b of keys.slice(i+1)){
        applyTouchLayout(buttons,swapSkills({},a,b))
        checkUpgrades()
        for(const [key,slot] of [[a,b],[b,a]]){
          const live=measure(key)
          if(live.some((v,j)=>Math.abs(v-base[slot][j])>1))issues.push({key,slot,live,target:base[slot]})
          if(plus[key]&&plus[slot]){
            const badge=measure(key,true)
            if(badge.some((v,j)=>Math.abs(v-plus[slot][j])>1))issues.push({key,slot,badge,target:plus[slot]})
          }
        }
        samples++
      }
      if(samples!==21)issues.push('Expected all 21 pairs including Shadow')
      let row={}
      for(const [i,slot] of ['recall','recovery','common'].entries())row=swapSkills(row,'skill'+i,slot)
      applyTouchLayout(buttons,row)
      // Equipment actives are live-only. Include both in the space
      // above the utility row when all three upgrades are available.
      const items=['moon','roam'].map(key=>{
        const button=document.createElement('button')
        button.id=key
        button.className=key==='moon'?'utility paired':'utility'
        root.querySelector('#battleControls').append(button)
        return button
      })
      checkUpgrades(items)
      for(const item of items)item.remove()
      applyTouchLayout(buttons,{})
      return issues
    })
    assert.deepEqual(issues,[],width+' × '+height)
  }
  await p.close()
}

async function run(){
  const browser=await launch()
  try{
    await checkSockets(browser)
    await staticFeedback(browser,true)
    await staticFeedback(browser,false)
    for(const [width,height,w,h] of [[844,390,740,320],[320,568,390,844]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      p.setDefaultTimeout(9500)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const tap=selector=>p.tap(selector)
      const control=key=>'[data-button="'+key+'"]'
      const scope=id=>p.selectOption('.layoutScope select:first-child',String(id))
      const center=async selector=>{
        const b=await p.locator(selector).boundingBox()
        assert.ok(b,selector)
        return [b.x+b.width/2,b.y+b.height/2,b.width]
      }
      async function same(selector,expected){
        const live=await center(selector)
        assert.ok(live.every((v,i)=>Math.abs(v-expected[i])<1),
          JSON.stringify({selector,live,expected,width}))
      }
      const open=async()=>{
        await tap('#settings')
        await tap('.editLayout')
        await p.waitForFunction(()=>document.querySelector('.layoutPreview')?.shadowRoot.querySelector('#attack')?.clientWidth>50)
      }
      const capture=async state=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/swap-'+(process.env.WEBKIT||'0')+'-'+state+'-'+width+'.png'})
      }
      const skill=control('skill0'),ult=control('skill2')
      const profile=width>height?'landscape':'portrait'
      const art=['select','available','exchange'].map(key=>p.waitForResponse('**/layout-'+key+'.png'))
      await open()
      await Promise.all(art)
      await scope(142)
      const a=await center(skill),b=await center(ult),up=await center('.layoutBattle .upgrade.s2')
      await tap(skill)
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      assert.equal(await p.locator('.canSwap').count(),0)
      await p.mouse.move(b[0],b[1])
      await p.mouse.down()
      await p.mouse.move(b[0]-48,b[1]-40)
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.mouse.up()
      await same(ult,b)
      await same(skill,a)
      await tap(skill)
      assert.equal(await p.locator('.canSwap').count(),5)
      assert.ok(!await p.locator('#attack').evaluate(el=>el.classList.contains('canSwap')))
      await capture('armed')
      await tap(ult)
      await p.waitForFunction(()=>{
        const burst=document.querySelector('.layoutPreview').shadowRoot.querySelectorAll('.layoutBurst')
        return burst.length===2&&[...burst].every(c=>c.getContext('2d').getImageData(75,75,106,106).data.some(v=>v>70))
      })
      await capture('swapped')
      await p.waitForSelector('.layoutBurst',{state:'detached'})
      await same(skill,b)
      await same(ult,a)
      await same('.layoutBattle .upgrade.s0',up)
      assert.equal(await p.locator('.canSwap').count(),0)
      await tap('.shareLayout')
      await p.keyboard.press('Escape')
      await p.waitForSelector('.layoutConfirm',{state:'detached'})
      await scope(166)
      assert.equal(await p.locator('.layoutBurst').count(),0)
      await same(skill,a)
      // Returning to the old positions must also restore the implicit defaults.
      await p.locator(skill).press('Enter')
      await p.locator(ult).press('Space')
      await same(skill,b)
      await tap(skill)
      await tap(ult)
      await same(skill,a)
      await scope(153)
      assert.ok(await p.isDisabled('.shareLayout'))
      await same(skill,a)
      await scope(142)
      await tap('.restoreLayout')
      await tap('.layoutConfirm button:first-of-type')
      await same(skill,b)
      await tap('.shareLayout')
      await capture('confirm')
      await tap('.layoutConfirm .gold')
      await scope(166)
      await same(skill,b)
      await scope(153)
      await same(skill,a)
      await scope('all')
      await same(skill,b)
      await tap('.touchEditor .gold')
      await tap('form.settings .gold')
      await p.reload()
      const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).touchLayouts)
      assert.equal(saved[profile].all.skill0.slot,'skill2')
      assert.equal(saved[profile].all.skill2.slot,'skill0')
      assert.deepEqual(saved[profile][153],{})
      assert.ok(!saved[profile][166])
      await p.setViewportSize({width:w,height:h})
      await open()
      await scope(153)
      const goal=await center(ult),learn=await center('.layoutBattle .upgrade.s2')
      await scope(166)
      await same(skill,goal)
      await same('.layoutBattle .upgrade.s0',learn)
      // Portrait chat and target buttons reserve space in a short match.
      // Its skill positions must still match the editor without those buttons.
      const short={width:428,height:520}
      let compact
      if(profile==='portrait'){
        await p.setViewportSize(short)
        compact=await center(skill)
        await p.setViewportSize({width:w,height:h})
      }
      await tap('.exitLayout')
      await tap('form.settings > [type=button]')
      await tap('#play')
      await tap('.roster button:has-text("Arthur")')
      await tap('.confirm button')
      await p.waitForSelector('#score time')
      await same('#combat .spell.s0',goal)
      assert.ok(await p.locator('#battleControls').evaluate(el=>el.classList.contains('portraitArc')))
      await tap('#combat .spell.s0')
      await p.waitForSelector('#combat .spell.s0.cool')
      if(compact){
        await p.setViewportSize(short)
        await same('#combat .spell.s0',compact)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'tap, keyboard, copy, exceptions, cancel, reload and live cast passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
