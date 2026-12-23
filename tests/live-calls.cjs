const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sounds=require('../web/assets/audio/sources.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>touch?p.tap(sel):p.click(sel)
      const heard=key=>p.waitForFunction(n=>cues.some(c=>Math.abs(c-n)<3),sounds[key].samples)
      await p.addInitScript(()=>{
        window.cues=[]
        const proto=AudioBufferSourceNode.prototype,play=proto.start
        proto.start=function(...args){
          cues.push(Math.round(this.buffer.duration*24000))
          return play.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.time=60
            window.tower=tier=>game.defenses.find(d=>d.team===0&&d.lane===1&&d.tier===tier)
          }
          this.time+=dt*.1
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      if(touch){
        await press('#expandMap')
        await press('[data-call=attack]')
        await press('#signalMap canvas')
      }else{
        await p.mouse.move(width*.6,height*.5)
        await p.keyboard.press('j')
      }
      await heard('announcer-attack')
      await p.evaluate(()=>{game.time+=2;game.hurt(game.heroes[5],tower(3),100)})
      await heard('announcer-tower')
      const alert=p.locator('#defendAlert')
      await alert.waitFor()
      assert.match(await alert.textContent(),/Defend Mid Lane.*Outer tower/)
      assert.doesNotMatch(await alert.textContent(),/NaN/)
      const check=()=>p.evaluate(()=>{
        const a=document.querySelector('#defendAlert').getBoundingClientRect()
        const overlap=el=>{
          const b=el.getBoundingClientRect()
          return b.width&&b.height&&a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y
        }
        return [...document.querySelectorAll('#mini,#allies,#expandMap,#quick,#score,#pause,#shop,#status,#buffs')].filter(overlap).map(e=>e.id)
      })
      assert.deepEqual(await check(),[])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/call'+width+'.jpg'})
      if(!touch){
        await p.keyboard.down('w')
        await p.waitForFunction(()=>game.input.move.y<-.9)
        await p.keyboard.press('Shift+i')
        assert.ok(await p.evaluate(()=>game.input.move.y<-.9))
        await p.keyboard.up('w')
      }else if(process.env.WEBKIT!=='1'&&width!==390){
        const session=await p.context().newCDPSession(p)
        const input=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
        const point=async(locator,id)=>{
          const r=await locator.boundingBox()
          return {id,x:r.x+r.width/2,y:r.y+r.height/2}
        }
        const stick=await point(p.locator('#stick'),1),defend=await point(alert,2)
        if(width===740){
          // The native click is hit-tested again after lift. A replacement
          // in the same spot must not inherit the first finger's command.
          await input('touchStart',defend)
          await p.evaluate(()=>{
            window.other=game.defenses.find(d=>!d.team&&d.lane===0&&d.tier===3)
            other.underAttackUntil=game.time+5
          })
          await p.waitForFunction(()=>document.querySelector('#defendAlert')?.textContent.includes('Clash Lane'))
          await input('touchEnd')
          assert.equal(await p.evaluate(()=>game.call.type),'attack')
          await p.evaluate(()=>{
            other.underAttackUntil=0
            game.player.ranks=[1,1,1]
          })
          await p.waitForFunction(()=>document.querySelector('#defendAlert')?.textContent.includes('Mid Lane'))
          // Observe the actual press, before another HUD refresh can
          // conceal a warning that briefly moved underneath the drag.
          const skill=await point(p.locator('.spell.s1'),1)
          const slot=await p.locator('#announcement').boundingBox()
          await p.evaluate(()=>document.addEventListener('pointerdown',()=>{
            window.warningOnPress=!!document.querySelector('#defendAlert')
          },{once:true}))
          await input('touchStart',skill)
          assert.equal(await p.evaluate(()=>window.warningOnPress),false)
          await input('touchMove',{...skill,x:skill.x-38})
          await p.waitForSelector('#cancelCast')
          assert.equal(await alert.count(),0)
          assert.deepEqual(await p.locator('#announcement').boundingBox(),slot)
          await input('touchCancel')
          await alert.waitFor()
          assert.deepEqual(await point(alert,2),defend)
        }
        stick.x+=19
        await input('touchStart',stick)
        await p.waitForFunction(()=>game.input.move.x>.9)
        const outside={...defend,y:defend.y+52}
        await input('touchStart',stick,defend)
        await input('touchMove',stick,outside)
        await input('touchEnd',outside)
        assert.ok(await p.evaluate(()=>game.input.move.x>.9&&game.call.type==='attack'))
        // Crossing the alert again on the way back is still a drag.
        await input('touchStart',stick,defend)
        await input('touchMove',stick,outside)
        await input('touchMove',stick,defend)
        await input('touchEnd',defend)
        assert.ok(await p.evaluate(()=>game.input.move.x>.9&&game.call.type==='attack'))
        await input('touchStart',stick,defend)
        await input('touchEnd',defend)
        assert.ok(await p.evaluate(()=>game.input.move.x>.9&&game.call.objective===tower(3)))
        await input('touchEnd')
        await p.waitForFunction(()=>!game.input.move.x)
      }else await press('#defendAlert')
      await alert.waitFor({state:'hidden'})
      assert.ok(await p.evaluate(()=>game.call.type==='gather'&&game.call.objective===tower(3)))
      await p.evaluate(()=>{
        tower(3).hp=tower(2).hp=0
        game.hurt(game.heroes[5],tower(1),100)
      })
      await heard('announcer-high-ground')
      await alert.waitFor()
      assert.ok(await alert.isDisabled())
      await p.evaluate(()=>{tower(1).hp=0;game.hurt(game.heroes[5],game.bases[0],100)})
      await heard('announcer-crystal')
      assert.match(await alert.textContent(),/Defend crystal/)
      await p.evaluate(()=>game.time+=2)
      await alert.waitFor({state:'hidden'})
      if(!touch)await p.keyboard.press('Shift+i')
      assert.ok(await p.evaluate(()=>game.call.objective===tower(3)))
      for(const key of ['attack','tower','high-ground','crystal']){
        const count=await p.evaluate(n=>cues.filter(c=>Math.abs(c-n)<3).length,sounds['announcer-'+key].samples)
        assert.equal(count,1,key)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'command, tower, high ground and crystal played once')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
