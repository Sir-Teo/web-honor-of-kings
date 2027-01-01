const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
// A correctly named, visible mesh can still have empty pixels from a bad
// UV transform, shader variant, clip plane or instancing transform.
async function renderLayers(flat){
  const T=await import('./lib/three.module.min.js')
  const {canvasStage}=await import('./canvas-stage.js')
  const {spawnEffects}=await import('./spawn-effects.js')
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.1,100)
  camera.position.set(0,10,10)
  camera.lookAt(0,1,0)
  const stage=flat?canvasStage('standard'):new T.WebGLRenderer({alpha:true})
  stage.setSize(192,192)
  const player={hp:1,spawnedAt:0,spawn:{x:0,y:0},team:0}
  const draw=await spawnEffects(scene,{settings:{quality:'standard'},heroes:[player],player},camera)
  draw(new Set(),()=>true,false,.44)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=192
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const counts=[]
  for(const item of scene.children){
    for(const mesh of scene.children)mesh.visible=mesh===item
    stage.render(scene,camera)
    ctx.clearRect(0,0,192,192)
    ctx.drawImage(stage.domElement,0,0,192,192)
    const pixels=ctx.getImageData(0,0,192,192).data
    let count=0
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]>5&&pixels[i]+pixels[i+1]+pixels[i+2]>45)count++
    }
    counts.push([item.name,item.count||1,count])
  }
  stage.dispose?.()
  return counts
}

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[320,568,'standard',false],
      [740,320,'standard',false],[740,320,'standard',true],[390,844,'eco',true],[844,390,'eco',false]]){
      const hasTouch=width<1000,low=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[],requests=[]
      const shot='.work/'+(flat?'flat-':'')
      p.on('request',r=>requests.push(r.url().split('/').at(-1)))
      p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())})
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(!flat)return
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      },{quality,flat})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const skills=battleSkills(',
          'window.fieldScene=skillScene;window.flat=!renderer;const skills=battleSkills(')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {spiral,pillar,flash,revival}=await fetch('assets/spawn.json').then(r=>r.json())
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.time=10/30
          window.step=()=>tick.call(game,1/30)
          window.layers=(name,all=false)=>window.fieldScene?.children.filter(m=>m.name===name&&(all||m.visible))||[]
          window.columns=()=>layers(pillar.name)
          window.flashes=()=>layers(flash.name)
          window.mist=()=>layers(revival.floor.name)
          window.drops=()=>layers(revival.fall.name)
          window.ribbons=all=>layers(spiral.name,all)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.columns?.().length===5)
      assert.equal(await p.evaluate(()=>window.flat),flat)
      assert.equal(await p.evaluate(()=>game.settings.quality),quality)
      assert.equal(await p.evaluate(()=>flashes().length),5)
      assert.ok(await p.evaluate(()=>columns().every(m=>m.scale.x<.8&&m.scale.y>3)&&
        flashes().every(m=>m.scale.x>3&&m.position.y>0)))
      for(const name of ['glow','trail'])assert.equal(requests.includes('spawn-'+name+'.png'),!low)
      const geometry=()=>p.evaluate(()=>ribbons().map(m=>[m.count,m.material.map.offset.x,
        ...m.instanceMatrix.array.slice(0,m.count*16)]))
      const initial=await geometry()
      assert.equal(initial.length,low?0:10)
      if(!low){
        assert.deepEqual(initial.slice(0,2).map(a=>a[1]),require('../web/assets/spawn.json').clip.frames[10])
        assert.deepEqual(initial.map(a=>a[0]),[3,5,3,5,3,5,3,5,3,5])
        assert.notDeepEqual(initial[0],initial[2])
      }
      if(process.env.CAPTURE)await p.screenshot({path:shot+'spawn'+width+'.jpg'})
      async function seek(time,beam,flash,groups){
        await p.evaluate(t=>game.time=t,time)
        await p.waitForFunction(([b,f,r])=>columns().length===b&&flashes().length===f&&ribbons().length===r,
          [beam,flash,low?0:groups])
      }
      await seek(0,0,0,5)
      await seek(.11,0,5,5)
      await seek(.13,5,5,5)
      await seek(.201,5,5,10)
      await seek(1,5,5,5)
      await seek(1.63,0,5,5)
      await seek(1.701,0,0,0)
      await seek(10/30,5,5,10)
      assert.deepEqual(await geometry(),initial)
      await seek(2,0,0,0)
      await p.evaluate(()=>{
        const u=game.player
        game.hurt(game.heroes[5],u,100000,false,true)
        game.time=u.deadUntil
        step()
        game.time+=.24
      })
      await p.waitForFunction(n=>drops().length===3&&mist().length===n,low?0:1)
      assert.ok(await p.evaluate(()=>game.player.hp===game.player.max&&!columns().length&&!flashes().length&&!ribbons().length))
      const heights=await p.evaluate(()=>drops().map(m=>m.position.y))
      for(let i=0;i<3;i++)assert.ok(Math.abs(heights[i]-(10.086-147.15/2*(.24-.1*i)**2)/1.11)<.00001)
      await p.evaluate(()=>game.time=game.player.spawnedAt+.416)
      await p.waitForFunction(n=>drops().length===2&&mist().length===n,low?1:2)
      assert.equal(await p.evaluate(()=>layers('Recall arrival').length),0)
      assert.equal(await p.evaluate(()=>ribbons(true).length),low?0:10)
      if(process.env.CAPTURE)await p.screenshot({path:shot+'reborn'+width+'.jpg'})
      await p.waitForSelector("#buffs .bow")
      assert.match(await p.innerText('#buffs'),/Home Guard \+50%/)
      const wind=require('../web/assets/buff-spells.json').trail.name
      await p.evaluate(()=>{game.input.move.x=1;step();game.input.move.x=0})
      await p.waitForFunction(name=>layers(name).length===2,wind)
      await p.evaluate(()=>{
        const ally=game.heroes[1]
        ally.hp=0;ally.deadUntil=game.time
        step();game.time+=.36
      })
      await p.waitForFunction(n=>mist().length===n&&drops().length===2,low?2:4)
      assert.equal(await p.evaluate(()=>new Set(mist().map(m=>m.scale.x)).size),low?2:3)
      assert.ok(await p.evaluate(()=>mist().some(m=>m.position.x===game.player.spawn.x&&
        m.position.z===game.player.spawn.y&&game.player.x!==m.position.x)))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>mist().length===2&&!drops().length&&!ribbons().length&&!flashes().length)
      await p.evaluate(()=>{game.time+=2;game.input.camera=game.heroes[5].spawn;game.heroes[5].spawnedAt=game.time-.3})
      await p.waitForFunction(()=>!mist().length&&!drops().length)
      await p.evaluate(()=>game.scout(game.player,game.heroes[5].spawn,5,2))
      await p.waitForFunction(()=>mist().length===1)
      await p.evaluate(()=>game.time+=1.01)
      await p.waitForFunction(()=>!mist().length&&!drops().length)
      if(!low&&(width===1280||flat)){
        const pixels=await p.evaluate(renderLayers,flat)
        assert.equal(pixels.length,4)
        for(const [name,count,area] of pixels)assert.ok(area>20,name+' x '+count+' drew '+area+' pixels')
      }
      await p.evaluate(()=>{
        const p=game.player
        game.input.camera=null
        Object.assign(p,p.spawn,{hp:p.max*.5,springPulseAt:0})
        step()
      })
      const tile=p.locator('#buffs [data-effect=springPulseAt]')
      await tile.waitFor()
      const touch=hasTouch&&await require('./send-touch.cjs')(p)
      if(touch){
        const {x,y,width,height}=await tile.boundingBox()
        await touch('touchStart',{id:1,x:x+width/2,y:y+height/2})
      }else await tile.hover()
      const panel=p.locator('#effectInfo')
      await panel.waitFor()
      assert.match(await panel.innerText(),/5% of maximum HP.*every 0.25s/)
      const rect=await panel.boundingBox()
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+.1&&rect.y+rect.height<=height+.1)
      if(process.env.CAPTURE)await p.screenshot({path:shot+'spring-recovery'+width+'.jpg'})
      // Arthur can trigger Holy Vanguard between two fountain pulses.
      const remaining=await p.evaluate(()=>{
        for(let i=0;i<8;i++)step()
        const hero=game.player
        return Math.ceil((hero.max-hero.hp)/(.05*hero.max)-1e-8)
      })
      assert.ok(remaining>0&&remaining<9)
      await p.waitForFunction(n=>document.querySelector('#effectInfo').innerText.includes(n+' pulses left'),remaining)
      await p.evaluate(()=>{for(let i=0;i<62;i++)step()})
      if(touch){
        await p.waitForFunction(()=>document.querySelector('#effectInfo').innerText.includes('Ended'))
        await touch('touchEnd')
      }else await p.mouse.move(0,0)
      await tile.waitFor({state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,height,quality,flat?'Canvas':'WebGL','spawn layers, timing, respawn, fog and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
