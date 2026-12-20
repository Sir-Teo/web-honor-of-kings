const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

async function main(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(15000)
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      // Drive the actual battle loop with a deterministic refresh rate.
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawAt){
            window.game=g
            window.fieldView=view
            window.drawAt=seconds=>frame(last+seconds*1000)
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:45,y:50,spawnedAt:-10,guardUntil:0,shield:400,shieldUntil:20,whirlUntil:5})
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)\n',`
          poseActors(t,visible)
          window.actor=models.get(player)
          window.battleScene=scene
          window.projected=screen(player)
          window.fallback=!!flat
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.click('.confirm button')
      await p.evaluate(async()=>{
        const {models}=await (await fetch('assets/shields.json')).json()
        window.shieldX=()=>battleScene.getObjectByName(models.hero.mesh.name)?.position.x
        const {shield}=await (await fetch('assets/arthur.json')).json()
        window.orbitX=()=>battleScene.getObjectByName(shield.name)?.parent.position.x
      })
      await p.waitForFunction(()=>{
        if(!window.drawAt)return false
        drawAt(0)
        return !!window.actor&&shieldX()!=null&&orbitX()!=null
      })
      assert.equal(await p.evaluate(()=>fallback),flat)
      await p.keyboard.down('d')
      const frames=await p.evaluate(()=>{
        drawAt(.1+.000001)
        drawAt(.1)
        return Array.from({length:5},(_,i)=>{
          drawAt(i?1/120:0)
          const bones=Object.values(actor.bones).filter(b=>/Foot|Calf|Thigh/.test(b.name))
          return {time:game.time,x:game.player.x,model:actor.position.x,camera:fieldView.cameraCenter().x,
            shield:shieldX(),orbit:orbitX(),screen:projected,aim:fieldView.aim(640,360),
            pose:bones.flatMap(b=>b.quaternion.toArray())}
        })
      })
      const stride=frames[4].x-frames[0].x
      assert.ok(stride>0)
      for(const [i,f] of frames.entries()){
        close(f.model,frames[0].model+i*stride/4)
        close(f.camera,f.model)
        close(f.shield,f.model)
        close(f.orbit,f.model)
        close(f.screen[0],640)
        close(f.screen[1],360)
        close(f.aim.x,0)
        close(f.aim.y,0)
        if(i<4){
          close(f.x,frames[0].x)
          close(f.time,frames[0].time)
          assert.notDeepEqual(f.pose,frames[i+1].pose)
        }
      }
      await p.keyboard.up('d')
      const to=await p.evaluate(()=>fieldView.groundPoint(728,360))
      await p.mouse.click(728,360,{button:'right'})
      const goal=await p.evaluate(()=>game.input.order?.goal)
      close(goal.x,to.x)
      close(goal.y,to.y)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>{
        drawAt(0)
        return actor.position.x===game.player.x
      })
      const snap=await p.evaluate(()=>{drawAt(0);return actor.position.x})
      close(snap,frames[4].x)
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','120 Hz walk, leg animation, shield, camera, mouse targeting and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
