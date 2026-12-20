const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const viewport=touch?{width:390,height:844}:{width:1280,height:720}
      const p=await browser.newPage({viewport,hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.setDefaultTimeout(9000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(touch)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.includes('webgl')?null:get.call(this,kind,...args)
        }
      })
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          const rig=model.transformed?.visible?model.transformed:model.base||model
          const point=new T.Vector3()
          const {x,y}=rig.getObjectByName('Bip001 Head').getWorldPosition(point).project(camera)
          window.shot={hero:pick.name,model,rig,camera,x,y,zoom:camera.zoom,angle:model.rotation.y,
            attack:!!attacking,skill:skillSlot,action:opening&&entrance.action,expanded:viewer.active(),
            sized:Math.abs(aspect-stage.clientWidth/stage.clientHeight)<.001}
          if(attacking)window.attacked=true
          if(window.ageForm){armorAt-=12000;window.ageForm=false}
          shot.held=viewer.held()
          shot.alternate=pick.id===105?model.children.some(o=>o.name==='LianPo_ci'&&o.visible):
            !!(model.transformed?.visible||model.openWing?.visible||model.suit?.visible)
          shot.heavyIdle=pick.id===105&&clip===armoredIdle
          shot.heavyAttack=pick.id===105&&attackIndex===3
          shot.age=now-armorAt
          shot.playing=!!preview
        `)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const frame=()=>p.waitForFunction(()=>window.shot?.expanded&&shot.sized&&shot.hero===document.querySelector('.viewerTop strong').textContent)
      const visible=()=>p.evaluate(()=>[...document.querySelectorAll('#heroViewer button:not([hidden])')].filter(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        return x<0||y<0||x+width>innerWidth||y+height>innerHeight||
          !b.contains(document.elementFromPoint(x+width/2,y+height/2))
      }).map(b=>b.outerHTML))
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/viewer-'+viewport.width+'-'+label+'.jpg'})
      }
      const centered=()=>p.waitForFunction(()=>Math.abs(shot.x)<.001&&Math.abs(shot.y-.19)<.001)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(touch?'#heroes':'#play')
      await p.waitForSelector('#heroView')
      if(touch)await press('#heroView')
      else await key('c')
      const seen=new Set()
      for(let i=0;i<21;i++){
        await frame()
        assert.deepEqual(await visible(),[])
        const [name,edge,zoom,alignment]=await p.evaluate(()=>{
          const {rig,camera}=shot,v=camera.position.clone()
          let edge=0
          for(const m of rig.children){
            if(!m.isSkinnedMesh||!m.visible)continue
            for(let i=0;i<m.geometry.attributes.position.count;i++){
              m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).project(camera)
              edge=Math.max(edge,Math.abs(v.x),Math.abs(v.y))
            }
          }
          window.body=shot.model
          const stage=document.querySelector('.stage')
          const floor=stage.offsetTop+(1-v.set(0,0,0).project(camera).y)*stage.clientHeight/2
          const style=getComputedStyle(document.querySelector('.draft'),'::before')
          const center=parseFloat(style.top)+new DOMMatrix(style.transform).m42+.74*parseFloat(style.height)
          return [shot.hero,edge,shot.zoom,Math.abs(center-floor)]
        })
        assert.ok(edge>.69&&edge<1.01,name+' full body extent '+edge)
        assert.ok(alignment<3,name+' platform alignment '+alignment)
        seen.add(name)
        const label={Devara:'Legacy',Garuda:'Wings',Kaizer:'Armor','Lian Po':'Heavy'}[name]
        assert.equal(await p.isVisible('.viewForm'),!!label)
        assert.equal(await p.getAttribute('.viewForm','aria-pressed'),'false')
        if(label){
          assert.equal(await p.innerText('.viewForm'),label)
          const change=()=>touch?press('.viewForm'):key('3')
          await change()
          await p.waitForFunction(()=>shot.held&&shot.alternate)
          await p.evaluate(()=>window.ageForm=true)
          await p.waitForFunction(()=>shot.age>11000&&shot.alternate)
          if(name==='Lian Po')assert.ok(await p.evaluate(()=>shot.heavyIdle))
          if(name==='Kaizer')assert.ok(await p.evaluate(()=>shot.rig.normal.visible&&shot.rig.suit.visible))
          assert.deepEqual(await visible(),[])
          await capture(label)
          if(touch)await press('.stage')
          else await key('Space')
          await p.waitForFunction(()=>shot.attack&&shot.alternate)
          if(name==='Lian Po')assert.ok(await p.evaluate(()=>shot.heavyAttack))
          if(touch)await press('.viewSkills button:first-child')
          else await key('q')
          await p.waitForFunction(()=>shot.playing&&shot.skill===0&&shot.alternate)
          if(name==='Devara')assert.match(await p.getAttribute('.viewSkills img','src'),/537-0-legacy/)
          await change()
          await p.waitForFunction(()=>!shot.held&&!shot.alternate&&!shot.playing)
          await p.evaluate(()=>window.attacked=false)
        }
        if(name==='Gao Changgong')assert.equal(await p.locator('.viewSkills button').count(),4)
        if(['Lu Bu','Arthur','Angela'].includes(name))await capture(name+'-full')
        if(touch)await press('[aria-label="Close-up"]')
        else await key('2')
        await centered()
        assert.ok(await p.evaluate(z=>shot.model===window.body&&shot.zoom>z,zoom),name)
        if(['Lu Bu','Arthur','Angela'].includes(name))await capture(name+'-close')
        if(touch)await press('[aria-label="Full body"]')
        else await key('1')
        await p.waitForFunction(z=>Math.abs(shot.zoom-z)<.001,zoom)
        if(label)await press('.viewForm')
        if(touch)await press('[aria-label="Next hero"]')
        else await key('ArrowRight')
      }
      assert.equal(seen.size,21)
      await frame()
      assert.equal(await p.evaluate(()=>shot.hero),'Arthur')
      const wide=await p.evaluate(()=>shot.zoom)
      if(touch&&browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const gesture=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:360,id}))})
        await gesture('touchStart',170)
        await gesture('touchStart',170,220)
        await gesture('touchMove',85,310)
        await gesture('touchEnd')
        await centered()
        assert.ok(!await p.evaluate(()=>window.attacked))
      }else{
        await p.mouse.move(viewport.width/2,viewport.height/2)
        await p.mouse.wheel(0,-180)
        await p.waitForFunction(z=>shot.zoom>z+.03,wide)
      }
      await key('1')
      await p.waitForFunction(z=>Math.abs(shot.zoom-z)<.001,wide)
      const yaw=await p.evaluate(()=>shot.angle)
      await p.mouse.move(170,240)
      await p.mouse.down()
      await p.mouse.move(240,240,{steps:4})
      await p.mouse.up()
      await p.waitForFunction(y=>shot.angle>y+.8,yaw)
      assert.ok(!await p.evaluate(()=>window.attacked))
      await press('.stage')
      await p.waitForFunction(()=>window.attacked)
      if(touch)await press('.viewSkills button:nth-child(2)')
      else await key('e')
      await p.waitForFunction(()=>shot.skill===1)
      assert.equal(await p.getAttribute('.viewSkills button:nth-child(2)','aria-pressed'),'true')
      await key('2')
      await centered()
      if(touch)await press('.viewActions')
      else await key('v')
      await p.waitForSelector('.actionPicker')
      if(touch)await press('[data-action="Run"]')
      else await key('1')
      await p.waitForFunction(()=>shot.action==='Run')
      await centered()
      await p.emulateMedia({reducedMotion:'no-preference'})
      await key('1')
      await p.waitForFunction(()=>Math.abs(shot.x)>.02||Math.abs(shot.y-.19)>.02)
      await key('2')
      await centered()
      if(touch){
        for(const [width,height] of [[740,320],[320,568]]){
          await p.setViewportSize({width,height})
          await frame()
          await centered()
          assert.deepEqual(await visible(),[])
          await capture(width+'-resize')
        }
      }
      if(touch)await press('[aria-label="Previous hero"]')
      else await key('ArrowLeft')
      await frame()
      await centered()
      assert.equal(await p.evaluate(()=>shot.hero),'Devara')
      await press('.viewForm')
      await p.waitForFunction(()=>shot.held&&shot.alternate)
      assert.deepEqual(await visible(),[])
      await press('.viewSkills button:nth-child(3)')
      await p.waitForFunction(()=>!shot.held&&!shot.alternate&&shot.skill===2)
      await p.waitForFunction(()=>shot.rig===shot.model.transformed&&shot.rig.visible)
      await centered()
      assert.match(await p.getAttribute('.viewSkills img','src'),/537-0-legacy/)
      if(touch)await press('.leaveView')
      else await key('Escape')
      await p.waitForFunction(()=>!shot.expanded&&shot.sized&&!shot.camera.view?.enabled)
      assert.equal(await p.textContent('.bio h1'),'Devara')
      assert.ok(await p.isVisible('#heroView'))
      if(!touch)assert.ok(await p.isVisible('.roster [aria-pressed=true]:focus'))
      assert.deepEqual(errors,[])
      console.log(viewport.width,seen.size,'heroes, cameras, rotation, skill, attack and actions passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
