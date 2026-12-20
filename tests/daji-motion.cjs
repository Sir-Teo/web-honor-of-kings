const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const wave='ms_CPgt_wlt_130',wake='ms_CPgt_wlt_095',cage='ms_CPgt_wlt_126'
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas] of [[1280,720,'high',false],[740,320,'eco',false],[360,780,'standard',true]]){
      const hasTouch=width<1000,low=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12500)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async key=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'daji-'+key+width+'.jpg'})
      }
      await p.addInitScript(({quality,canvas})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
      },{quality,canvas})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)','renderer.render(scene,camera);window.previewState={model,camera,t}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Daji")')
      await p.waitForFunction(()=>window.previewState?.model?.showSkill)
      await p.evaluate(()=>window.sample=.68)
      await press('.skills button:nth-child(1)')
      await p.waitForFunction(name=>previewState.model.getObjectByName(name)?.visible,wave)
      const pose=await p.evaluate(wave=>{
        const {camera,model}=previewState
        const mesh=model.getObjectByName(wave),v=mesh.position.clone(),positions=mesh.geometry.attributes.position
        let max=0
        for(let i=0;i<positions.count;i++){
          v.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).project(camera)
          max=Math.max(max,Math.abs(v.x),Math.abs(v.y))
        }
        return {max,height:camera.position.y}
      },wave)
      assert.ok(pose.height>2&&pose.max<=1,JSON.stringify(pose))
      await capture('stage')
      await p.evaluate(async()=>{
        window.sample=undefined
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(o=>o.name==='ms_CPgt_wlt_130')){
            window.stage=this
            window.shown=name=>stage.children.filter(o=>o.name===name&&o.visible)
          }
          return add.apply(this,objects)
        }
        const {Match}=await import('./game.js'),{advanceDaji}=await import('./daji.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=30
          window.me=Object.assign(g.player,{x:45,y:50,ranks:[3,1,1],level:6})
          window.enemy=Object.assign(g.heroes[5],{x:54,y:50,revealed:50,hp:8000,max:8000})
          window.step=dt=>{g.time+=dt;advanceDaji(g,dt)}
          g.cast(me,0,{x:1,y:0})
          step(.12)
        }
      })
      await press('.confirm button')
      const check=(name,count)=>p.waitForFunction(([n,c])=>window.shown?.(n).length===c,[name,count])
      await check(wave,1)
      await check(wake,low?0:2)
      await capture('wave')
      await p.evaluate(()=>step(.13))
      await check('ms_CPgt_wlt_124_a01',1)
      await p.evaluate(()=>step(.27))
      await p.waitForFunction(()=>!g.dajiShots.length)
      await check(wave,1)
      await p.evaluate(()=>step(.2))
      await check(wave,0)
      await p.evaluate(()=>{g.cast(me,1);step(.3);step(.16)})
      await check('Plane_a_0002',low?2:3)
      await check(cage,low?0:2)
      if(!low)assert.ok(await p.evaluate(key=>{
        const [a,b]=shown(key)
        return a.material.map!==b.material.map&&a.material.map.repeat.x===2&&a.material.map.offset.y<0
      },cage))
      await capture('charm')
      await p.evaluate(()=>step(.58))
      await check(cage,0)
      await check('Plane_a_0002',low?1:2)
      await p.evaluate(()=>{enemy.common='cleanse';enemy.commonReady=0;g.useCommon(enemy)})
      await check('Plane_a_0002',0)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','stage, flight, impact, charm loop and cleanse passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
