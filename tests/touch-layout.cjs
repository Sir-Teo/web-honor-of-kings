const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const [width,height] of [[844,390],[320,568],[740,320],[390,844],[1280,720]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width!==1280})
      const cdp=await p.context().newCDPSession(p),errors=[]
      p.setDefaultTimeout(8000)
      p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/touch-'+label+width+'.jpg'})
      }
      const tap=s=>p.tap(s)
      const dispatch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async selector=>{
        const b=await p.locator(selector).boundingBox()
        assert.ok(b,selector)
        return {x:b.x+b.width/2,y:b.y+b.height/2}
      }
      async function drag(selector,to,cancel=false){
        const at=await center(selector)
        await dispatch('touchStart',at)
        // Chrome drops the tap after an instant jump. Move like a finger.
        for(let i=1;i<=6;i++){
          await dispatch('touchMove',{x:at.x+(to.x-at.x)*i/6,y:at.y+(to.y-at.y)*i/6})
          await p.waitForTimeout(16)
        }
        await p.waitForTimeout(120)
        await dispatch(cancel?'touchCancel':'touchEnd')
      }
      const near=async(selector,point)=>{
        const now=await center(selector)
        assert.ok(Math.hypot(now.x-point.x,now.y-point.y)<2,JSON.stringify({selector,now,point}))
      }
      const edit='.editLayout',apply='.touchEditor .gold',skill='[data-button=skill0]'
      const scope='.touchEditor [aria-label="Layout for"]'
      const aim={x:width*.55,y:height*.52}
      const launch=async()=>{
        await tap(edit)
        await p.waitForSelector(skill)
        await p.waitForFunction(()=>document.querySelector('.layoutPreview').shadowRoot.querySelector('#attack').clientWidth>50)
      }
      async function compactControls(editor){
        async function resize(w,h){
          await p.setViewportSize({width:w,height:h})
          await p.waitForFunction(({editor,w})=>{
            const root=editor?document.querySelector('.layoutPreview').shadowRoot:document
            const hud=root.querySelector('#battleControls')
            return hud.clientWidth===w&&hud.classList.contains('compactScore')===(w===320)
          },{editor,w})
        }
        await resize(320,260)
        const keys=['stick','recall','recovery','common','attack','skill0']
        const boxes=[]
        for(const key of keys){
          const selector=editor?'[data-button='+key+']':key==='skill0'?'.spell.s0':'#'+key
          boxes.push(await p.locator(selector).boundingBox())
        }
        await resize(width,height)
        return boxes
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#settings')
      await launch()
      const origin=await center(skill)
      await drag(skill,aim,true)
      await near(skill,origin)
      await drag(skill,aim)
      await near(skill,aim)
      await tap(apply)
      await tap('form.settings > [type=button]')
      await tap('#settings')
      await launch()
      await near(skill,origin)
      // Changing only opacity must preserve responsive anchoring, the
      // joystick activation zone and the smaller auxiliary hit circles.
      for(const key of ['lastHit','attackTower','stick','attack']){
        const button=p.locator('[data-button='+key+']')
        const bounds=await button.boundingBox()
        await button.tap()
        await p.locator('[aria-label="Button opacity"]').press('Home')
        assert.deepEqual(await button.boundingBox(),bounds,key+' moved on opacity change')
        assert.equal(await button.evaluate(el=>el.classList.contains('positioned')),false,key)
        assert.equal(await button.evaluate(el=>getComputedStyle(el).opacity),'0.4')
      }
      await p.locator('[aria-label="Button size"]').press('End')
      assert.ok(await p.isVisible('.layoutTools .warning'))
      await tap('.restoreLayout')
      await tap('.layoutConfirm .gold')
      if(width===844){
        await drag('[data-button=stick]',{x:width*.37,y:height*.6})
        await p.locator('[aria-label="Button size"]').press('Home')
      }
      await p.selectOption(scope,'153')
      assert.ok(await p.isVisible('[data-button=shadow]'))
      await p.selectOption(scope,'all')
      const before=await center('[data-button=recovery]'),other=await center('[data-button=common]')
      await drag('[data-button=recovery]',other)
      await near('[data-button=common]',before)
      await near('[data-button=recovery]',other)
      // Resetting the hero in battle restores this shared layout.
      const compact=width===740&&await compactControls(true)
      await p.selectOption(scope,'142')
      await drag(skill,aim)
      await near(skill,aim)
      const original=(await p.locator(skill).boundingBox()).width
      await p.locator('[aria-label="Button size"]').press('End')
      await p.locator('[aria-label="Button opacity"]').press('Home')
      assert.ok(Math.abs((await p.locator(skill).boundingBox()).width-original*1.5)<1)
      await p.selectOption(scope,'all')
      await near(skill,origin)
      await p.selectOption(scope,'142')
      await near(skill,aim)
      await capture('editor')
      assert.equal(await p.locator('.layoutTools').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
      await tap(apply)
      if(width===844)await p.locator('[name=stickMode]').press('Home')
      await tap('form.settings .gold')
      await p.reload()
      await tap('#play')
      await tap('.roster button:nth-child(2)')
      await p.evaluate(async()=>{
        const {xpNeeded}=await import('./skill-order.js')
        const opening=xpNeeded(1)+xpNeeded(2)+xpNeeded(3)
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.player.xp=opening
            this.settings.auto=false
            // Slow touch dispatch can turn a drag into a long press.
            // hold-skill.cjs covers the separate inspection gesture.
            this.settings.holdSkillInfo=false
          }
          tick.call(this,dt)
        }
      })
      await tap('.confirm button')
      // Allow for match startup before timing the in-game controls.
      const loading={timeout:60000}
      await p.waitForSelector('#score b',loading)
      await p.waitForFunction(()=>window.game?.time>0,null,loading)
      const editorFiles=await p.evaluate(()=>performance.getEntriesByType('resource')
        .map(r=>new URL(r.name).pathname).filter(path=>/\/layout-(editor|feedback|art|burst)\./.test(path)))
      assert.deepEqual(editorFiles,[],'battle loaded the touch editor')
      await near('#common',before)
      await near('.spell.s0',aim)
      assert.equal(await p.locator('.spell.s0').evaluate(el=>getComputedStyle(el).opacity),'0.4')
      const upgrade=await center('.upgrade.s0')
      assert.ok(Math.hypot(upgrade.x-aim.x,upgrade.y-aim.y)<1.2*original)
      await p.touchscreen.tap(upgrade.x,upgrade.y)
      await p.waitForFunction(()=>game.player.ranks[0]===2)
      if(width===844){
        const home={x:width*.37,y:height*.6}
        await near('#stick',home)
        const point={x:width*.46,y:height*.68}
        await dispatch('touchStart',point)
        await near('#stick',point)
        await dispatch('touchEnd')
        await near('#stick',home)
      }
      const stick={...await center('#stick'),id:1}
      const moving={...stick,x:stick.x+16}
      const cast={...await center('.spell.s0'),id:2}
      await dispatch('touchStart',stick)
      await dispatch('touchMove',moving)
      await dispatch('touchStart',moving,cast)
      await dispatch('touchMove',moving,{...cast,y:cast.y-42})
      await p.waitForFunction(()=>game.input.move.x>0&&game.input.preview?.y<0)
      await capture('live')
      await dispatch('touchEnd')
      await p.waitForFunction(()=>game.player.cd[0]>game.time)
      const insets=width>height?{left:40,right:40,bottom:20}:{top:36,bottom:30}
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets})
      const insetAim={x:(insets.left||0)+.55*(width-(insets.left||0)-(insets.right||0)),y:(insets.top||0)+.52*(height-(insets.top||0)-insets.bottom)}
      await p.waitForFunction(({x,y})=>{
        const r=document.querySelector('.spell.s0').getBoundingClientRect()
        return Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)<2
      },insetAim)
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{}})
      await p.setViewportSize({width:height,height:width})
      await p.waitForFunction(()=>!document.querySelector('.spell.s0').classList.contains('positioned'))
      await p.setViewportSize({width,height})
      await p.waitForSelector('.spell.s0.positioned')
      await near('.spell.s0',aim)
      await p.keyboard.down('w')
      await p.waitForSelector('main.desktop')
      await p.keyboard.up('w')
      assert.equal(await p.locator('.spell.s0').evaluate(el=>getComputedStyle(el).opacity),'1')
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(3)')
      await launch()
      await tap('.restoreLayout')
      await tap('.layoutConfirm .gold')
      await tap(apply)
      await tap('#resume')
      if(compact)assert.deepEqual(await compactControls(false),compact,'Compact controls differ from editor')
      await near('.spell.s0',origin)
      await near('#common',before)
      assert.deepEqual(errors,[])
      console.log(width,height,'cancel, swap, per-hero drag, size, opacity, cast, rotation, desktop and live reset OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
