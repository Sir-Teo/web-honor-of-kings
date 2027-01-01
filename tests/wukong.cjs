const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(img.src?.endsWith('/cudgel-mark.png'))window.flames++
          if(window.game?.input.dashPath?.victim&&img.src?.endsWith('/aim-zone.png'))window.landingDrawn=true
          return draw.call(this,img,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'renderer.render(scene,camera);window.actor=models.get(player);window.world=scene;window.flames=0;window.drawTime=game.time')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(7)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:20000,max:20000})
          }
          if(this.player.leap&&this.time-this.player.leap.start>.22&&!this.input.attack)return
          if(window.freeze)return
          tick.call(this,dt)
          if(this.player.sweepDash&&this.time-this.player.monkeyCast>=.095&&window.checkApproach)window.freeze=true
          if(this.fx.some(f=>f.monkey==='slam'&&this.time-f.start>.12)&&window.holdSlam)window.freeze=true
          if(this.player.nimbus){
            const n=this.player.nimbus,j=n.jumps[window.checkJump]
            if(j&&this.time>=n.start+n.launch+j.start+(j.end-j.start)*(j.name==='Run1_Jump2'?17:11)/41)window.freeze=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await p.selectOption('[name=dashAim]','move')
      await press('#resume')
      await p.evaluate(()=>window.freeze=true)
      let release
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const center=async (sel,id)=>{
          const b=await p.locator(sel).boundingBox()
          return {id,x:b.x+b.width/2,y:b.y+b.height/2}
        }
        const stick=await center('#stick',1),skill=await center('.spell.s1',2)
        await touch('touchStart',stick)
        stick.x-=25
        await touch('touchMove',stick)
        await touch('touchStart',stick,skill)
        // A westward free dash now ends four units from the caster.
        await p.waitForFunction(()=>{
          const end=game.input.dashPath?.end
          return end&&Math.hypot(end.x-46,end.y-50)<.01
        })
        await touch('touchMove',stick,{...skill,x:skill.x+33})
        release=()=>touch('touchEnd')
      }else{
        await p.mouse.move(900,360)
        await p.keyboard.down('e')
        release=()=>p.keyboard.up('e')
      }
      await p.waitForFunction(()=>window.landingDrawn&&game.input.dashPath?.victim===game.heroes[5])
      const predicted=await p.evaluate(()=>game.input.dashPath.contact)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vaultAim'+width+'.jpg'})
      await release()
      await p.waitForFunction(()=>!game.input.dashPath&&game.player.sweepDash)
      await p.evaluate(()=>{window.checkApproach=true;window.freeze=false})
      await p.waitForFunction(()=>window.freeze&&drawTime===game.time&&actor.last==='Spell2_1')
      assert.ok(await p.evaluate(x=>{
        const u=game.player
        return actor.position.x>50&&actor.position.x<x&&u.x>50&&u.x<x&&
          !u.double&&!actor.double.visible&&game.heroes[5].hp===20000
      },predicted.x))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vaultApproach'+width+'.jpg'})
      await p.evaluate(()=>window.checkApproach=window.freeze=false)
      await p.waitForFunction(()=>game.player.leap&&game.time-game.player.leap.start>.22)
      assert.equal(await p.evaluate(()=>game.player.double.x),predicted.x)
      assert.ok(await p.evaluate(()=>game.player.x>game.player.double.x&&game.heroes[5].hp<20000))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vault'+width+'.jpg'})
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>!game.player.leap&&game.player.action==='Atk4_2')
      await p.waitForFunction(()=>game.player.busy<game.time)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await cast(0)
      await p.waitForFunction(()=>world.getObjectByName('yuanzhu_xjj_02')?.visible&&game.time>game.player.busy)
      await p.evaluate(()=>window.holdSlam=true)
      await cast(2)
      await p.waitForFunction(()=>window.freeze&&drawTime===game.time&&flames===3)
      assert.ok(await p.evaluate(()=>world.getObjectByName('jingubang_van_01_High')?.visible))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cudgel'+width+'.jpg'})
      await p.evaluate(()=>window.holdSlam=window.freeze=false)
      await p.waitForFunction(()=>game.player.busy<game.time)
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>flames===2&&!world.getObjectByName('jingubang_van_01_High').visible)
      await p.evaluate(()=>{
        // Cross a narrow obstacle and then a wide one en route to the
        // forward fountain spawn, exercising both airborne animations.
        Object.assign(game.player,{x:48,y:33})
        window.checkJump=0
      })
      const recall=()=>hasTouch?press('#recall'):p.keyboard.press('f')
      await recall()
      await p.waitForSelector('#recall[aria-label="Ride Nimbus Cloud"]')
      await recall()
      await p.waitForSelector('#recall[aria-label="Cancel flight"]')
      const jumps=await p.evaluate(()=>game.player.nimbus.jumps.map(j=>j.name))
      assert.deepEqual(jumps,['Run1_Jump1','Run1_Jump1','Run1_Jump2','Run1_Jump1'])
      for(const [i,name] of jumps.entries()){
        await p.waitForFunction(name=>window.freeze&&actor.nimbus.visible&&actor.last===name,name)
        assert.ok(await p.evaluate(()=>actor.nimbus.children[0].material.transparent))
        assert.ok(await p.evaluate(()=>actor.rider.matrixWorld.elements[13]>5))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/cloud-'+width+'-'+i+'.jpg'})
        await p.evaluate(()=>{window.checkJump++;window.freeze=false})
      }
      assert.match(await p.textContent('#status'),/Nimbus Cloud/)
      await p.waitForFunction(()=>game.player.landedAt!=null)
      await p.waitForSelector('#recall[aria-label="Recall"]')
      await p.waitForFunction(()=>actor.last==='Home_Stop')
      await p.waitForFunction(()=>!actor.nimbus.visible&&actor.last==='Idle')
      assert.ok(await p.evaluate(()=>game.player.x===game.player.spawn.x&&game.player.y===game.player.spawn.y))
      await p.evaluate(()=>{
        window.freeze=true
        Object.assign(game.player,{stun:game.time+1,launchedUntil:game.time+.5,launchDuration:1})
      })
      await p.waitForFunction(()=>actor.last==='Float'&&!actor.nimbus.visible)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/float-'+width+'.jpg'})
      await p.evaluate(()=>game.time+=.55)
      await p.waitForFunction(()=>actor.last==='Stun')
      assert.deepEqual(errors,[])
      console.log(width,height,'Body double, vault, staff interrupt, Shroud, Cudgel marks and Nimbus recall OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
