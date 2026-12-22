const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas,reduced] of [
      [1280,720,'high',false,false],[740,320,'eco',false,false],
      [390,844,'standard',true,false],[320,568,'standard',true,true]
    ]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const capture=async kind=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'fan-'+kind+width+'.jpg'})
      }
      await p.addInitScript(({canvas,quality})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        window.fanState=(model,scene)=>{
          const blade=scene.children.find(o=>o.name==='sanzi_xjj_01'&&o.visible)
          const wake=scene.children.filter(o=>o.name==='zhongxin01'&&o.visible)
          const pos=m=>m.getWorldPosition(m.position.clone())
          const prop=model.getObjectByName('Bip001 Prop1')
          return {gap:blade&&pos(blade).distanceTo(pos(prop)),visible:!!blade,
            spin:blade?.rotation.y,x:blade?.position.x,count:wake.length,
            indices:model.children.find(o=>o.isSkinnedMesh).geometry.drawRange.count}
        }
      },{canvas,quality})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`renderer.render(scene,camera)
            if(pick.id===106&&model.showSkill)window.preview={model,t,slot:skillSlot}`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('frames.prepare(remainder,','frames.prepare(0,')
          .replace('if(renderer||ending==null)skills.draw(hidden,visible,models,reduced.matches,aspect)',`
            skills.draw(hidden,visible,models,reduced.matches,aspect)
            if(fx.qiao&&models.get(player))window.battle={model:models.get(player),scene:skillScene,t:game.time}`)
        await route.fulfill({response,body})
      })
      await p.goto('http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Xiao Qiao")')
      await p.waitForFunction(()=>!!window.preview)
      await p.evaluate(()=>window.sample=12/30)
      await press('.skills button[title="Blossoming Fan"]')
      async function stage(t){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(()=>preview.slot===0&&preview.t===sample)
        return p.evaluate(()=>fanState(preview.model,preview.model))
      }
      assert.equal((await stage(.265)).visible,false)
      const first=await stage(.266)
      assert.ok(first.gap<.0001&&first.indices===2400,JSON.stringify(first))
      await stage(.366)
      const advanced=await stage(.496)
      const trail=!reduced&&quality!=='eco'
      assert.equal(advanced.count,trail?3:0)
      await capture('stage')
      assert.equal((await stage(1.94)).indices,2712)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity;this.time=40
          Object.assign(this.player,{x:44,y:50,level:4,ranks:[2,1,1]})
          window.advance=n=>{while(n--)tick.call(game,1/30)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.battle&&window.game)
      await p.evaluate(()=>game.cast(game.player,0,{x:1,y:0}))
      async function step(n){
        await p.evaluate(n=>advance(n),n)
        await p.waitForFunction(()=>battle.t===game.time)
        return p.evaluate(()=>fanState(battle.model,battle.scene))
      }
      assert.equal((await step(7)).visible,false)
      const start=await step(1)
      assert.ok(start.gap<.05&&start.indices===2400,JSON.stringify(start))
      await step(3);await step(3)
      const moving=await step(1)
      assert.equal(moving.count,trail?3:0)
      assert.ok(Math.abs(moving.spin-(reduced?0:20.94395065*(15/30-.266)))<1e-6)
      await capture('flight')
      const near=await step(42)
      assert.ok(near.gap<1.5&&near.indices===2400,JSON.stringify(near))
      const back=await step(1)
      assert.equal(back.indices,2712)
      assert.ok(!back.visible&&!back.count)
      // A normal shot shares the wake mask, but not its timing or glow.
      await p.evaluate(()=>{
        const target=game.heroes[5]
        Object.assign(target,{x:50,y:50,stun:100,hp:5000,max:5000})
        game.attack(game.player,target)
        let n=0
        while(!game.shots.some(s=>s.u===game.player&&s.travel>=2)){
          if(++n>30)throw Error('Xiao Qiao did not release her attack')
          advance(1)
        }
      })
      await p.waitForFunction(()=>battle.t===game.time)
      const bullet=()=>p.evaluate(async()=>{
        const {rangedPoint}=await import('./ranged.js')
        const projectile=game.shots.find(s=>s.u===game.player)
        const shots=name=>battle.scene.children.filter(m=>m.name===name&&m.visible)
        const wake=shots('zhongxin01')
        return {count:wake.length,glow:shots('zhongxin02').length,
          x:wake.map(m=>m.position.x),core:shots('zhongxin02')[0]?.position.x,
          tip:projectile&&rangedPoint(projectile).x}
      })
      const shot=await bullet()
      assert.ok(reduced?shot.count===1:shot.count>=2&&shot.count<=3,JSON.stringify(shot))
      assert.equal(!!shot.glow,trail)
      if(trail)assert.equal(shot.core,shot.tip)
      assert.ok(shot.x[0]<=shot.tip&&shot.tip-shot.x[0]<.6)
      assert.ok(shot.x.every((x,i)=>!i||x<shot.x[i-1]))
      await capture('basic')
      await step(10)
      const end=await bullet()
      assert.deepEqual([end.count,end.glow],[0,0])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','preview, fan launch, spin, catch and basic shot passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
