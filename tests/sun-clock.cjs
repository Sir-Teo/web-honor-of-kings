const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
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
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'clock-'+key+width+'.jpg'})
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
      await press('.roster button:has-text("Sun Bin")')
      await p.waitForFunction(()=>window.previewState?.model?.showSkill)
      await p.evaluate(()=>{
        window.art=key=>previewState.model.children.find(m=>m.visible&&m.material?.map?.image?.src?.endsWith('/time-'+key+'.png'))
        window.sample=1
      })
      await press('.skills button:nth-child(1)')
      for(const [t,x,y] of [[1,0,0],[2,.5,.5],[3,0,.5]]){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(([x,y])=>{
          const uv=art('digits')?.material.map.offset
          return uv?.x===x&&uv.y===y
        },[x,y])
        if(t===1){
          const upright=await p.evaluate(()=>{
            const m=art('digits'),{position,uv}=m.geometry.attributes
            const x=i=>m.position.clone().fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).project(previewState.camera).x
            return (x(0)-x(1))*(uv.getX(0)-uv.getX(1))>0
          })
          assert.ok(upright,'Digit must read left to right')
          await capture('digit')
        }
      }
      await p.evaluate(()=>window.sample=.85)
      await press('.skills button:nth-child(2)')
      await p.waitForFunction(()=>art('needle')&&art('watch'))
      await capture('watch')
      await p.evaluate(async()=>{
        window.sample=undefined
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(o=>o.name==='sunbin_biao_wjf_002'||o.name==='ms_CPgt_yzw_019')){
            window.stage=this
            window.shown=name=>stage.children.find(o=>o.name===name&&o.visible)
          }
          return add.apply(this,objects)
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        proto.fillText=function(text,x,y,...more){
          if(this.canvas.id==='overlay'&&/^Azure Golem/.test(text)){
            const m=this.getTransform()
            window.campLabel=m.f+(y-12)*m.d
          }
          return fill.call(this,text,x,y,...more)
        }
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/time-digits.png')){
            const m=this.getTransform()
            window.lastDigit=[args[0],args[1],m.e,m.f+(args[5]+args[7])*m.d]
          }
          if(image.src?.endsWith('/time-needle.png'))window.lastWatch=g.time
          return draw.call(this,image,...args)
        }
        const {Match}=await import('./game.js'),{advanceTimeShots}=await import('./sun-bin.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=30
          window.me=Object.assign(g.player,{x:45,y:50,ranks:[3,1,1],level:6})
          window.enemy=Object.assign(g.heroes[5],{x:52,y:50,revealed:50,hp:8000,max:8000})
          window.step=dt=>{g.time+=dt;advanceTimeShots(g,dt)}
          g.cast(me,0,{x:1,y:0})
          step(.256)
        }
      })
      await press('.confirm button')
      const timer='sunbin_biao_wjf_002',dial='sunbin_biao_wjf_001'
      const digit=(x,y)=>p.waitForFunction(([x,y])=>window.lastDigit?.[0]===x&&lastDigit[1]===y,[x,y])
      await p.waitForFunction(()=>window.g?.timeShots[0]?.drawing)
      const release=async (name,dt,height)=>{
        assert.ok(!await p.evaluate(n=>!!window.shown?.(n),name))
        await p.evaluate(t=>step(t),dt)
        await p.waitForFunction(n=>window.shown?.(n),name)
        const error=await p.evaluate(async n=>{
          const {timePoint}=await import('./sun-bin.js')
          const spot=timePoint(g.timeShots[0]),pos=shown(n).position
          return [Math.hypot(spot.x-pos.x,spot.y-pos.z,spot.height-pos.y),pos.y]
        },name)
        assert.ok(error[0]<.001&&Math.abs(error[1]-height)<.001,JSON.stringify(error))
      }
      await release('ms_CPgt_yzw_019',.01,2.99702)
      await capture('bomb-hand')
      await p.evaluate(()=>{step(.3);g.cast(me,1);step(.35)})
      assert.ok(await p.evaluate(()=>enemy.bomb&&me.flux))
      await digit(0,64)
      await p.waitForFunction(n=>window.shown?.(n)&&window.lastWatch===g.time,timer)
      const before=await p.evaluate(()=>lastDigit[2])
      await capture('attached')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/Time Flux speed\s*\+130 for 1\.\ds/)
      await press('#resume')
      await p.evaluate(()=>{lastDigit=null;enemy.revealed=0;enemy.hiddenUntil=50})
      await p.waitForFunction(n=>!shown(n),timer)
      assert.equal(await p.evaluate(()=>lastDigit),null)
      await p.evaluate(()=>enemy.hiddenUntil=0)
      await digit(0,64)
      await p.evaluate(()=>{enemy.x-=3;step(.94)})
      await digit(64,0)
      assert.ok(await p.evaluate(()=>lastDigit[2])<before)
      await p.evaluate(()=>step(.92))
      await digit(0,0)
      await p.evaluate(()=>{enemy.common='cleanse';enemy.commonReady=0;g.useCommon(enemy)})
      await p.waitForFunction(n=>!enemy.bomb&&!shown(n),timer)
      await p.evaluate(()=>g.cast(me,2,{x:1,y:0}))
      await release('ms_CPgt_yy_02_a',.266,4.7448)
      await capture('lapse-hand')
      await p.evaluate(()=>{step(.22);step(1)})
      await p.waitForFunction(n=>shown(n),dial)
      const center=await p.evaluate(n=>shown(n).position.x,dial)
      await p.evaluate(()=>{enemy.x+=3;step(3)})
      await p.waitForFunction(()=>Math.abs(shown('zhizhen_van_02').rotation.y+88*Math.PI/180)<.01)
      assert.equal(await p.evaluate(n=>shown(n).position.x,dial),center)
      assert.equal(await p.evaluate(()=>!!shown('yuanhuan_a_0083')),!low)
      await capture('field')
      await p.evaluate(()=>step(1.1))
      await p.waitForFunction(n=>!shown(n),dial)
      assert.ok(await p.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const {timeEffects}=await import('./time-effects.js')
        const scene=new Scene(),field={x:me.x,y:me.y,shot:{u:me},until:g.time+1}
        const effects=await timeEffects(scene,{time:g.time,player:enemy,heroes:[me,enemy],settings:g.settings,
          timeFields:[field],units:[enemy],scouts:[],fx:[]})
        effects(new Set(),()=>true,u=>u,false,{time:g.time,timeShots:[]})
        const warning=scene.getObjectByName('xuanzeyuanhuan_van_01')
        return warning?.visible&&warning.material.color.r>warning.material.color.b
      }))
      // A camp can carry a bomb at the same time as its name and HP.
      await p.evaluate(()=>{
        const camp=g.camps.find(u=>u.buff==='azure')
        g.golem(camp,0)
        Object.assign(camp,{x:me.x-3,y:me.y,bomb:{until:g.time+2.55}})
        window.lastDigit=window.campLabel=null
      })
      await p.waitForFunction(()=>window.campLabel&&window.lastDigit)
      assert.ok(await p.evaluate(()=>lastDigit[3]<=campLabel),'Time Bomb covers the camp label')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','preview, moving bomb, cleanse, rewind and fixed clock passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
