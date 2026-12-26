const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,width,height,mode){
  const touch=width<1000,guard=mode==='guard',read=mode==='inspect'
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(24000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/defense-'+name+'-'+width+'.png'})
  }
  try{
    // Repaint on the same browser clock, before the next 100 ms HUD
    // refresh. Inspect the tooltip and its control on the impact frame.
    if(read)await page.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        window.drawImpact=()=>{
          step(1)
          cancelAnimationFrame(raf)
          frame(last)
        }
        raf=requestAnimationFrame(frame)`)
      await route.fulfill({response,body})
    })
    await page.addInitScript(holdSkillInfo=>localStorage.setItem('hok.preferences',
      JSON.stringify({holdSkillInfo,autoAttack:false,shotWarnings:true})),read)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("Arthur")')
    await press('#practice')
    await page.selectOption('.practiceOptions select',guard?'intimidate':'cleanse')
    await press('.opponents [value="109"]')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        window.me=this.player
        window.caster=this.heroes[1]
        this.wave=Infinity
        this.defend=this.bot=()=>{}
        Object.assign(caster,{x:43,y:50})
        Object.assign(me,{x:50,y:50})
        window.step=n=>{while(n-->0)tick.call(this,1/30)}
        if(me.common==='intimidate'){
          const tower=this.defenses.find(d=>d.team===1&&d.kind==='tower')
          Object.assign(tower,{x:56,y:50,atk:800})
          me.hp=720
          this.attack(tower,me)
        }else{
          if(!this.cast(caster,1,{x:1,y:0,distance:7}))throw Error('Missing stun')
          step(8)
        }
      }
    })
    await press('.practicePicker .gold')
    const button=page.locator('#common')
    const cue=guard?'Guard':'Resist'
    const ready=()=>page.waitForSelector('#common[data-response="'+cue+'"]')
    const clear=()=>page.waitForSelector('#common:not([data-response])')
    await ready()
    const label=()=>page.textContent('#common span')
    const detail=()=>button.getAttribute('aria-description')
    assert.equal(await label(),guard?'0.7s':'0.5s')
    assert.match(await detail(),guard?/Guard now · ~80 HP left/:/Stun in 0\.5s · Resist now/)
    await page.evaluate(()=>game.settings.shotWarnings=false)
    await clear()
    assert.equal(await detail(),null)
    await page.evaluate(()=>game.settings.shotWarnings=true)
    await ready()
    if(!guard){
      await page.evaluate(()=>caster.hiddenUntil=2)
      await clear()
      await page.evaluate(()=>caster.hiddenUntil=0)
      await ready()
    }else{
      await page.evaluate(()=>me.hp=900)
      await clear()
      await page.evaluate(()=>me.hp=720)
      await ready()
    }
    const hold=await skillGesture(page,button,touch)
    if(touch)await hold.down()
    else await page.keyboard.down('g')
    const panel=read?'#skillTip:visible':'#status span'
    await page.waitForSelector(panel+':has-text("'+cue+' now")')
    await page.evaluate(n=>step(n),guard?15:8)
    await page.waitForSelector(panel+':has-text("0.20s")')
    assert.equal(await label(),'0.20s')
    assert.ok(await button.evaluate(b=>{
      const value=b.querySelector('span'),a=b.getBoundingClientRect(),c=value.getBoundingClientRect()
      const before=getComputedStyle(b,'::before')
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.font=before.fontWeight+' '+before.fontSize+' '+before.fontFamily
      return before.content.includes(b.dataset.response)&&c.left>=a.left-1&&c.right<=a.right+1&&
        c.bottom<=a.bottom&&value.scrollWidth<=value.clientWidth+1&&ctx.measureText(b.dataset.response).width<b.clientWidth
    }),'The action and countdown must fit inside the spell button')
    await capture(guard?'guard':'resist')
    if(read){
      await page.evaluate(()=>step(5))
      await page.waitForSelector('#skillTip:visible:has-text("0.03s")')
      const impact=await page.evaluate(()=>{
        drawImpact()
        return [document.querySelector('#common').dataset.response,
          document.querySelector('#skillTip small').textContent,document.querySelector('#status span').textContent]
      })
      assert.equal(impact[0],'Clear')
      assert.match(impact[1],/Stunned · 1\.5s to clear/)
      assert.doesNotMatch(impact[2],/Resist now|to clear/)
    }
    if(mode==='clear'){
      await page.evaluate(()=>step(6))
      await page.waitForSelector('#common[data-response="Clear"]')
      await page.waitForSelector('#status span:has-text("Stunned")')
      assert.match(await detail(),/1\.5s to clear/)
      await page.evaluate(()=>game.settings.shotWarnings=false)
      await capture('clear')
    }
    if(touch)await hold.up()
    else await page.keyboard.up('g')
    if(read){
      assert.ok(await page.evaluate(()=>!me.commonReady&&!me.purifyUntil))
      await press('#common')
    }
    await page.waitForSelector('#common.cool:not([data-response])')
    assert.equal(await detail(),null)
    await page.evaluate(()=>step(8))
    if(guard)assert.ok(await page.evaluate(()=>me.hp===80&&me.guardUntil>game.time))
    else assert.ok(await page.evaluate(()=>me.hp>0&&me.hp<me.max&&me.stun<=game.time&&me.purifyUntil>game.time))
    assert.deepEqual(errors,[])
    console.log(width,height,mode,'countdown, manual cast and live result passed')
  }catch(e){
    console.log(width,mode,errors,await page.locator('#common').evaluateAll(nodes=>nodes.map(n=>n.outerHTML)))
    await capture('error')
    throw e
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:process.env.WEBGL!=='1',swiftshader:process.env.WEBGL==='1'})
  try{
    const cases=[[1280,720,'prevent'],[740,320,'clear'],[320,568,'prevent'],[390,844,'inspect'],
      [568,320,'guard'],[1280,720,'guard']]
    for(const args of cases)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
