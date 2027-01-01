const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('let t=(now-played)/1000','let t=(now-played)/1000;if(window.freezeFan&&skillSlot===0)t=Math.min(.7,t)')
          .replace('renderer.render(scene,camera)','window.previewModel=model;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.mesh=name=>scene.getObjectByName(name);renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Xiao Qiao")')
      await p.waitForFunction(()=>window.previewModel?.showSkill)
      await p.evaluate(()=>window.freezeFan=true)
      await press('.skills button[title="Blossoming Fan"]')
      await p.waitForFunction(()=>previewModel.getObjectByName('sanzi_xjj_01')?.visible)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/showfan'+width+'.jpg'})
      await p.evaluate(()=>window.freezeFan=false)
      await p.waitForFunction(()=>!previewModel.getObjectByName('sanzi_xjj_01').visible)
      await p.evaluate(async()=>{
        const {BufferGeometry}=await import('./lib/three.module.min.js')
        const setRange=BufferGeometry.prototype.setDrawRange
        BufferGeometry.prototype.setDrawRange=function(first,n){
          if(this.index?.count===2712&&this.attributes.skinIndex)window.bodyIndices=n
          setRange.call(this,first,n)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:42,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:50,y:50,hp:8000,max:8000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(window.warning&&this.fx.some(f=>f.kind==='whirlwind'&&!f.active))window.freeze=true
          if(this.player.fan?.x>=46&&window.capture)window.freeze=true
          // Sample on the return line before the final four units blend to the handle.
          if(this.player.fan?.left===0&&this.player.fan.x<48&&window.returning)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*(.5+8/45),height*.5)
      await p.evaluate(()=>window.warning=true)
      await cast(1)
      await p.waitForFunction(()=>window.freeze&&mesh('yuanhuan_a_0009_1')?.visible)
      assert.ok(await p.evaluate(()=>!mesh('other_bo_33')?.visible))
      await p.evaluate(()=>window.warning=window.freeze=false)
      await p.waitForFunction(()=>game.heroes[5].launchedUntil>game.time&&mesh('other_bo_33')?.visible)
      assert.ok(await p.evaluate(()=>!mesh('yuanhuan_a_0009_1').visible))
      await cast(2)
      await p.waitForFunction(()=>game.player.meteorUntil>game.time)
      await p.evaluate(()=>window.capture=true)
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&window.bodyIndices===2400)
      assert.ok(await p.evaluate(()=>mesh('sanzi_xjj_01')?.visible&&mesh('huazhen_xjj_02_1')?.visible))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/fan'+width+'.jpg'})
      await p.evaluate(()=>{window.returning=true;window.capture=window.freeze=false})
      await p.waitForFunction(()=>window.freeze&&mesh('sanzi_xjj_01').position.x===game.player.fan.x)
      assert.equal(await p.evaluate(()=>window.bodyIndices),2400)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/returnfan'+width+'.jpg'})
      await p.evaluate(()=>window.returning=window.freeze=false)
      await p.waitForFunction(()=>!game.player.fan&&window.bodyIndices===2712&&!mesh('sanzi_xjj_01').visible)
      assert.ok(await p.evaluate(()=>game.heroes[5].hp<6900))
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const menu=p.locator('.pauseMenu')
      assert.match(await menu.innerText(),/first hit/)
      assert.match(await menu.innerText(),/minimum per hit/)
      assert.match(await menu.innerText(),/per repeat hit/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/qiao-ranks-'+width+'-'+process.env.WEBKIT+'.jpg'})
      assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await menu.innerText(),/Encouraging Thoughts/)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Xiao Qiao combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
