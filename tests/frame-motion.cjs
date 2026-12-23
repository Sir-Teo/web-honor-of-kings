const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const close=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`${a} vs ${b}`)

async function globalFlight(p){
  // Canvas requests the other heroes when they enter the camera.
  await p.evaluate(()=>{
    Object.assign(game.heroes.find(h=>h.hero.id===169),{x:44,y:49})
    Object.assign(game.heroes.find(h=>h.hero.id===112),{x:44,y:53})
  })
  await p.waitForFunction(()=>{
    drawAt(0)
    return !!window.launcher&&!!window.bowModel
  })
  const result=await p.evaluate(()=>{
    const bow=game.heroes.find(h=>h.hero.id===169)
    const luban=game.heroes.find(h=>h.hero.id===112)
    const east={x:1,y:0}
    Object.assign(bow,{x:44,y:49,ranks:[1,1,1]})
    Object.assign(luban,{x:44,y:53,ranks:[1,1,1]})
    if(!game.cast(bow,2,east))throw Error('first phoenix')
    const birds=()=>skillScene.children.filter(m=>m.name==='Burning Sun Arrow'&&m.visible)
    window.tracks=[]
    for(let i=0;i<8;i++)drawAt(1/30)
    if(birds().length||tracks.length)throw Error('phoenix displayed during draw')
    drawAt(1/30)
    bowModel.updateMatrixWorld(true)
    const hand=bowModel.getObjectByName('Bip001 L Hand')
    const origin=hand.matrixWorld.elements.slice(12,15)
    const release=birds()[0].position.toArray()
    drawAt(1/30)
    bow.cd[2]=0
    bow.busy=0
    bow.y=51
    if(!game.cast(bow,2,east))throw Error('second phoenix')
    for(let i=0;i<13;i++)drawAt(1/30)
    if(!game.cast(luban,1,east))throw Error('rocket')
    const flare=()=>skillScene.children.find(m=>m.name==='Shark Cannon glow'&&m.visible)
    for(let i=0;i<5;i++){
      window.tracks=[]
      drawAt(1/30)
      if(flare()||tracks.length!==2)throw Error('rocket displayed during windup')
    }
    drawAt(1/30)
    launcher.updateMatrixWorld(true)
    const mesh=launcher.children.find(m=>m.isSkinnedMesh)
    const tip=mesh.getVertexPosition(659,mesh.position.clone()).applyMatrix4(mesh.matrixWorld)
    const offset=tip.distanceTo(flare().position)
    const frames=Array.from({length:5},(_,i)=>{
      window.tracks=[]
      drawAt(i?1/120:1/30)
      return {map:tracks.slice(),birds:birds().map(m=>[m.position.x,m.position.z,
        Object.values(m.bones).find(b=>b.name==='tuowei').matrixWorld.elements[13]])}
    })
    game.sunArrows.shift()
    drawAt(0)
    const one=birds().map(m=>m.position.z)
    game.sunArrows.length=game.rockets.length=0
    drawAt(0)
    return {frames,one,remaining:birds().length,origin,release,offset}
  })
  for(let i=0;i<3;i++)close(result.release[i],result.origin[i],.0001)
  close(result.offset,0,.0001)
  for(const [i,{map,birds}] of result.frames.entries()){
    assert.equal(map.length,3)
    assert.equal(birds.length,2)
    assert.notEqual(birds[0][2],birds[1][2])
    // The canvas transform may store translation as float32.
    for(let j=0;j<3;j++){
      const dt=i/120
      const delta=j===2?(20+25/30)*dt+12.5*dt*dt:17.5*dt
      close(map[j][0],result.frames[0].map[j][0]+delta,1e-5)
      if(j===2)continue
      close(map[j][0],birds[j][0],1e-5)
      close(map[j][1],birds[j][1],1e-5)
    }
  }
  assert.deepEqual(result.one,[51])
  assert.equal(result.remaining,0)
}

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
      await p.route('**/game.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('matchTeams(pick,pool)',
          '[[166,109,169,112,153],[123,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
        await route.fulfill({response,body})
      })
      await p.route('**/minimap.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('ctx.translate(a.x*scale,a.y*scale)',
          'ctx.translate(a.x*scale,a.y*scale);window.tracks?.push([ctx.getTransform().e/scale,ctx.getTransform().f/scale])')
        await route.fulfill({response,body})
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawAt){
            ${require('./virtual-input.cjs')}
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
          window.teammate=models.get(game.heroes[1])
          window.bowModel=models.get(game.heroes.find(u=>u.hero.id===169))
          window.launcher=models.get(game.heroes.find(u=>u.hero.id===112))
          window.battleScene=scene
          window.skillScene=skillScene
          window.hasBolts=!!(fx.ranged&&fx.lane&&fx.bow&&fx.luban)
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
        const {mesh:shield}=await (await fetch('assets/arthur-whirl.json')).json()
        window.orbitX=()=>battleScene.getObjectByName(shield.name)?.parent.position.x
      })
      await p.waitForFunction(()=>{
        if(!window.drawAt)return false
        drawAt(0)
        return !!window.actor&&shieldX()!=null&&orbitX()!=null&&hasBolts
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
      const shots=await p.evaluate(async()=>{
        const {heart}=await (await fetch('assets/ranged.json')).json()
        const {shell}=await (await fetch('assets/lane-shots.json')).json()
        game.input.order=null
        game.player.whirlUntil=0
        const daji=game.heroes.find(h=>h.hero.id===109)
        Object.assign(daji,{x:46,y:48})
        const cannon=game.add(0,'minion',{x:46,y:52},2000,100,8)
        cannon.skin='cannon0'
        const targets=[48,52].map(y=>game.add(1,'minion',{x:54,y},5000,10,1))
        for(const target of targets)target.skin='warrior1'
        game.attack(daji,targets[0])
        game.attack(cannon,targets[1])
        const heroShot=game.shots.find(s=>s.u===daji)
        cannon.windup.release=heroShot.launch.at
        const mesh=name=>skillScene.children.find(m=>m.visible&&m.name===name)
        for(let i=0;i<30&&heroShot.launch;i++)drawAt(1/30)
        const snapshots=Array.from({length:5},(_,i)=>{
          drawAt(i?1/120:0)
          const ball=mesh(shell.name)
          return {time:game.time,hp:targets.map(v=>v.hp),world:heroShot.x,heart:mesh(heart.name).position.toArray(),
            shell:ball.position.toArray(),spin:ball.rotation.x}
        })
        for(let i=0;i<16&&game.shots.length;i++)drawAt(1/30)
        return {snapshots,hp:targets.map(v=>v.hp),removed:!mesh(heart.name)&&!mesh(shell.name)}
      })
      const first=shots.snapshots[0],last=shots.snapshots[4]
      assert.ok(last.world>first.world&&last.shell[0]>first.shell[0])
      for(const [i,f] of shots.snapshots.entries()){
        if(i<4){
          close(f.time,first.time)
          close(f.world,first.world)
        }
        assert.deepEqual(f.hp,[5000,5000])
        for(let k=0;k<3;k++)close(f.heart[k],first.heart[k]+(last.heart[k]-first.heart[k])*i/4)
        close(f.shell[0],first.shell[0]+(last.shell[0]-first.shell[0])*i/4)
        close(f.spin,first.spin+18*i/120)
      }
      assert.ok(shots.hp.every(n=>n<5000)&&shots.removed)
      await globalFlight(p)
      await p.keyboard.down('7')
      const peek=await p.evaluate(async()=>{
        const {walkGround}=await import('./locomotion.js')
        const ally=game.heroes[1],bot=game.bot
        game.bot=u=>{if(u===ally)walkGround(u,{x:1,y:0},.12)}
        drawAt(1/30)
        const samples=Array.from({length:5},(_,i)=>{
          drawAt(i?1/120:0)
          return {model:teammate.position.x,camera:fieldView.cameraCenter().x,audio:game.audioView.x}
        })
        game.bot=bot
        return samples
      })
      for(const [i,f] of peek.entries()){
        close(f.model,peek[0].model+i*.03)
        close(f.camera,f.model)
        close(f.audio,f.model)
      }
      await p.keyboard.up('7')
      await p.keyboard.down('d')
      await p.evaluate(()=>drawAt(1/30))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>{
        drawAt(0)
        return actor.position.x===game.player.x
      })
      await p.keyboard.up('d')
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','120 Hz walk, leg animation, shield, camera, mouse targeting, Daji, cannon, phoenix pair, map tracks and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
