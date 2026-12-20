const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas] of [[1280,720,'high',false],[740,320,'eco',false],[360,780,'standard',true],[320,568,'eco',false],[640,320,'standard',true]]){
      const reduced=width===640,hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?"reduce":"no-preference"})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12500)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async key=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'team-'+key+width+'.jpg'})
      }
      await p.addInitScript(({quality,canvas})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
      },{quality,canvas})
      await p.route('**/team-stage.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','renderer.render(scene,camera);window.line={actors,scene,camera,renderer}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.waitForSelector('.stage canvas')
      await capture('solo')
      const ready=async()=>{
        await p.waitForFunction(()=>document.querySelectorAll('#teamActors .posed').length===5&&window.line?.scene.children.length===5&&
          [...document.querySelectorAll('#teamActors button')].every(card=>line.actors.get(+card.dataset.hero)?.body))
        assert.deepEqual(await p.locator('#teamActors .teamPose img').evaluateAll(list=>list.map(img=>img.src)),
          await p.locator('.ally img').evaluateAll(list=>list.map(img=>img.src)))
        assert.equal(await p.locator('.stage canvas').count(),1)
        await p.waitForFunction(()=>{
          const {camera,actors}=window.line
          const panel=document.querySelector('#teamActors').getBoundingClientRect()
          return [...document.querySelectorAll('#teamActors button')].every(card=>{
            const pose=card.firstElementChild.getBoundingClientRect()
            const {scale,box,body}=actors.get(+card.dataset.hero)
            const center=box.getCenter(body.position.clone()).multiplyScalar(body.scale.x/scale.x)
              .add(body.position).project(camera)
            const x=panel.left+(1+center.x)*panel.width/2,y=panel.top+(1-center.y)*panel.height/2
            return Math.abs(x-pose.left-pose.width/2)<2&&y>=pose.top&&y<pose.bottom
          })
        })
      }
      if(hasTouch)await press('#teamView')
      else await p.keyboard.press('y')
      await ready()
      await p.waitForTimeout(600)
      await capture('open')
      const checkLabels=async()=>assert.ok(await p.locator('.teamPlate').evaluateAll(list=>
        list.every(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top)))
      await checkLabels()
      if(width===1280){
        const roster=p.locator('.roster button')
        for(let i=0;i<await roster.count();i++){
          await roster.nth(i).click()
          await ready()
          assert.equal(await p.innerText('#teamActors button:first-child b'),await roster.nth(i).locator('span').last().innerText())
          await checkLabels()
        }
        await roster.first().click()
        await ready()
        console.log(await roster.count(),'hero poses checked')
      }
      if(width===360){
        await p.setViewportSize({width:780,height:360})
        await ready();await checkLabels()
        await p.setViewportSize({width,height})
        await ready()
      }
      if(hasTouch)await press('#teamActors button:nth-child(2)')
      else await p.keyboard.press('2')
      assert.equal(await p.getAttribute('.teamPairs [aria-pressed=true] img','src'),await p.getAttribute('#teamActors button:nth-child(2) .teamPose img','src'))
      await p.selectOption('#botSpell','execute')
      await press('#applyTeams')
      assert.match(await p.getAttribute('#teamActors button:nth-child(2) .teamSpell','src'),/execute/)
      await press('#teamActors button:first-child')
      await press('[data-position="jungle"]')
      await press('#applyLane')
      await ready()
      assert.equal(await p.innerText('#teamActors button:first-child small'),'Jungle')
      await press('.roster button:has-text("Cai Yan")')
      await ready()
      assert.equal(await p.innerText('#teamActors button:first-child b'),'Cai Yan')
      await capture('cai')
      if(width===320||width===1280){
        await press('.roster button:has-text("Gao Changgong")')
        await ready()
        await p.waitForTimeout(150)
        await checkLabels()
        await capture('gao')
      }
      if(hasTouch)await press('#teamView')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('.stage canvas')
      assert.equal(await p.isVisible('#teamActors'),false)
      assert.equal(await p.evaluate(()=>window.line.actors.size),0)
      if(width===1280||width===320){
        await p.keyboard.press('y')
        await p.keyboard.press('ArrowRight')
        await ready()
        await p.keyboard.press('q')
        await p.waitForSelector('.bio .skills button[aria-pressed=true]')
        await press('#teamView')
        await ready()
        const lineup=await p.locator('#teamActors button').evaluateAll(list=>list.map(el=>[
          +el.dataset.hero,el.querySelector('small').textContent,el.querySelector('.teamSpell').src.split('common-')[1].split('.')[0]
        ]))
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js'),tick=Match.prototype.tick
          Match.prototype.tick=function(dt){
            window.game=this
            tick.call(this,dt)
          }
        })
        await press('.confirm button')
        await p.waitForFunction(()=>window.game?.time>0)
        assert.deepEqual(await p.evaluate(()=>game.heroes.filter(u=>!u.team).map(u=>[u.hero.id,u.hero.lane,u.common])),lineup)
        assert.equal(await p.evaluate(()=>window.line.actors.size),0)
      }
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
