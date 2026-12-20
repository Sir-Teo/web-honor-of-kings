const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const {name}=require('../web/assets/spears.json').rush
const clip=require('../web/assets/538-spell2_2.json')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,false],[390,844,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(18000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.startsWith('webgl')?null:get.call(this,kind,...args)
        }
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawAt){
            window.game=g
            window.view=view
            window.drawAt=dt=>frame(last+dt*1000)
            window.align=()=>{acc=0}
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:50,y:48,level:4,ranks:[1,1,1],spawnedAt:-10,guardUntil:0})
            Object.assign(g.heroes[5],{x:52,y:48,hp:20000,max:20000})
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)\n',`
          poseActors(t,visible)
          window.actor=models.get(player)
          window.skillScene=skillScene
          window.flatView=!!flat
          window.spearLoaded=!!fx.spear
        `)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(5)')
      await press('.confirm button')
      await p.waitForFunction(()=>{
        if(!window.drawAt)return false
        drawAt(0)
        return window.actor?.clips?.Spell2_2&&window.spearLoaded
      })
      assert.equal(await p.evaluate(()=>flatView),canvas)
      await p.evaluate(()=>{drawAt(1/30+.000001);align()})
      if(touch)await p.tap('.spell.s1')
      else{
        await p.mouse.move(990,360)
        await p.keyboard.down('e')
        await p.evaluate(()=>{
          if(game.player.chargingAt==null)throw Error('charge not started')
          for(let i=0;i<16;i++)drawAt(.1)
          align()
        })
        await p.keyboard.up('e')
      }
      const {cloudchaser}=await import('../web/assets/cloudchaser.js')
      const result=await p.evaluate(name=>{
        const u=game.player,dash=u.sweepDash
        if(!dash)throw Error('no dash '+u.action)
        const frames=[]
        for(let j=0;j<=24;j++){
          drawAt(j?1/120:.0000001)
          const hip=Object.values(actor.bones).find(b=>b.name==='Bip001')
          const flame=skillScene.children.find(m=>m.visible&&m.name===name)
          frames.push({x:u.x,y:u.y,hip:hip.position.z,actor:actor.position.x,cam:view.cameraCenter().x,
            fire:flame?.position.x,hp:game.heroes[5].hp})
        }
        return {frames,goal:dash.to.x,done:u.sweepDash===null}
      },name)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cloudchaser-'+width+'.jpg'})
      const length=touch?4:7
      near(result.goal,50+length)
      assert.ok(result.done)
      for(const [j,f] of result.frames.entries()){
        const tick=Math.floor(j/4),phase=j*42/120,i=Math.floor(phase),s=phase-i
        const at=frame=>{
          if(frame>=5)return 50+length
          const n=Math.floor(frame)
          return 50+length*(cloudchaser[n]+(frame-n)*(cloudchaser[n+1]-cloudchaser[n]))
        }
        const x=at(phase)
        near(f.x,at(tick*1.4))
        near(f.y,48)
        near(f.actor,x)
        near(f.cam,x)
        near(f.hip,clip.rows[i][6]*(1-s)+clip.rows[i+1][6]*s)
        if(phase>1)near(f.fire,x)
        assert.equal(f.hp<20000,tick>=(touch?3:2))
      }
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','25 actor, camera, hip, hit and flame samples passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
