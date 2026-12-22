const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1024,768],[1280,720],[740,320],[390,844],[320,568],[768,1024]]){
      const touch=width<800
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      const errors=[]
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>errors.push(e.message))
      if(width===390)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          window.shot={name:pick.name,front:portraitYaw[pick.id],yaw:model.rotation.y,
            expanded:viewer.active(),atRest,camera,model,sized:Math.abs(aspect-stage.clientWidth/stage.clientHeight)<.001}
        `)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const ready=name=>p.waitForFunction(name=>window.shot?.name===name&&shot.sized&&shot.atRest,name)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:`.work/selection-${width}-${name}.jpg`})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.waitForSelector('.roster')
      const names=await p.locator('.roster button span').allTextContents()
      assert.equal(names.length,21)
      const covered=()=>p.evaluate(()=>[...document.querySelectorAll('.selectionTools button:not([hidden])')].filter(button=>{
        const {x,y,width,height}=button.getBoundingClientRect()
        return x<0||y<0||x+width>innerWidth||y+height>innerHeight||
          !button.contains(document.elementFromPoint(x+width/2,y+height/2))
      }).map(button=>button.id))
      for(const [index,name] of names.entries()){
        if(touch)await p.locator('.roster button').nth(index).tap()
        else if(index)await key('ArrowRight')
        await ready(name)
        assert.equal(await p.isVisible('#heroCards'),['Angela','Hou Yi','Lian Po','Xiao Qiao'].includes(name))
        assert.deepEqual(await covered(),[],name+' controls')
        const projection=await p.evaluate(()=>{
          const {model,camera,yaw,front}=shot
          const v=model.position.clone(),rig=model.base||model
          let edge=0,foot=0
          for(const mesh of rig.children){
            if(!mesh.visible||!mesh.isSkinnedMesh)continue
            for(let i=0;i<mesh.geometry.attributes.position.count;i++){
              mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).project(camera)
              edge=Math.max(edge,Math.abs(v.x),Math.abs(v.y))
              foot=Math.min(foot,v.y)
            }
          }
          return {edge,foot,yaw,front}
        })
        assert.equal(projection.yaw,projection.front,name)
        assert.ok(projection.edge<1&&projection.foot<-.65,name+' '+JSON.stringify(projection))
        if(['Wukong','Kaizer','Lu Bu','Sun Bin','Arthur'].includes(name))await capture(name)
      }
      await press('.roster button:has-text("Wukong")')
      await ready('Wukong')
      const front=await p.evaluate(()=>shot.front)
      await key('Shift+ArrowRight')
      await p.waitForFunction(y=>Math.abs(shot.yaw-y-Math.PI/12)<1e-5,front)
      await key('Shift+ArrowLeft')
      await p.waitForFunction(y=>shot.yaw===y,front)
      const box=await p.locator('.stage').boundingBox()
      const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height*.55)
      if(touch&&browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const swipe=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map(x=>({x,y}))})
        await swipe('touchStart',x)
        await swipe('touchMove',x+60)
        await swipe('touchEnd')
      }else{
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x+60,y,{steps:4})
        await p.mouse.up()
      }
      await p.waitForFunction(y=>shot.yaw>y+.7,front)
      const yaw=await p.evaluate(()=>shot.yaw)
      if(touch)await press('#heroView')
      else await key('c')
      await p.waitForFunction(()=>shot.expanded&&shot.sized)
      assert.equal(await p.evaluate(()=>shot.yaw),yaw)
      if(touch)await press('.leaveView')
      else await key('Escape')
      await p.waitForFunction(()=>!shot.expanded&&shot.sized)
      assert.equal(await p.evaluate(()=>shot.yaw),yaw)
      await key('0')
      await p.waitForFunction(y=>shot.yaw===y,front)
      assert.deepEqual(errors,[])
      console.log(width,'all hero selection poses, rotation, view switch and reset passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
