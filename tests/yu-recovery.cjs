const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844]]){
      const touch=width<800
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(14000)
      if(width===390)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)\n',
          '    poseActors(t,visible);window.actor=models.get(player);window.frameTime=t;window.webgl=!!renderer\n')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Consort Yu")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {animate}=await import('./models.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity;this.time=10;this.defend=this.bot=()=>{}
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4,bonus:{speed:80}})
          Object.assign(this.heroes[5],{x:56,y:50,hp:12000,max:12000})
          window.steps=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          window.matchesPose=(name,t)=>{
            const clip=actor.clips[name],bones={}
            for(const [key,prop] of clip.tracks){
              bones[key]??={}
              bones[key][prop]=actor.bones[key][prop].clone()
            }
            animate({bones},clip,t,false,true)
            return actor.visible&&actor.last===name&&clip.tracks.every(([key,prop])=>
              bones[key][prop].toArray().every((x,j)=>Math.abs(actor.bones[key][prop].toArray()[j]-x)<1e-5))
          }
        }
      })
      await press('.confirm button')
      const ready=()=>p.waitForFunction(()=>window.actor&&window.g&&frameTime===g.time)
      await ready()
      if(width===390)assert.equal(await p.evaluate(()=>webgl),false)
      const step=async n=>{await p.evaluate(n=>steps(n),n);await ready()}
      const cast=async i=>{
        if(touch)await press('.spell.s'+i)
        else await p.keyboard.press('qer'[i])
        await p.waitForFunction(i=>g.player.castMotion?.action==='Spell'+(i+1),i)
      }
      if(!touch)await p.mouse.move(width*.7,height*.5)
      await cast(0)
      assert.equal(await p.evaluate(()=>g.player.oak.rate),1.4)
      await step(36)
      assert.ok(await p.evaluate(()=>g.time>g.player.busy&&!g.player.oak&&matchesPose('Spell1',1.2*1.4)),'Oak Bolt after release')
      await cast(1)
      await step(27)
      assert.ok(await p.evaluate(()=>g.player.winds>g.time&&g.time>g.player.busy&&matchesPose('Spell2',.9)),'Protecting Winds')
      await cast(2)
      await step(40)
      assert.ok(await p.evaluate(()=>!g.player.vault&&g.player.vaultSpeed>g.time&&matchesPose('Spell3',40/30)),'Vaulting Shot after landing')
      await step(17)
      assert.equal(await p.evaluate(()=>actor.last),'Idle')
      assert.deepEqual(errors,[])
      console.log(width,'Oak Bolt, Protecting Winds and Vaulting Shot bones and recovery passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
