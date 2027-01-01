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
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.spearMeshes=scene.children.filter(m=>m.visible&&["ms_YunYing_shuaiyao_003","Knife_van_01b"].includes(m.name));window.actor=models.get(player);window.drawTime=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body:body.replace('const weight=u.hero?strideWeight',
          'if(u===player)window.stride={a,elapsed,pose};const weight=u.hero?strideWeight')})
      })
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace("variedPose(model.rest,pick.id,'Idle',now/1000)",
          "variedPose(model.rest,pick.id,'Idle',window.menuClock||0)").replace('if(pose?.weight!=null)layeredPose',
          'window.poseName=pose?.name;window.previewClip=preview;if(pose?.weight!=null)layeredPose')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(5)')
      await p.waitForFunction(()=>window.poseName==='Idle')
      await p.evaluate(()=>window.menuClock=10)
      await p.waitForFunction(()=>window.poseName==='Idle_Rest')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-throw'+width+'.jpg'})
      await p.evaluate(()=>window.menuClock=19.73333)
      await p.waitForFunction(()=>window.poseName==='Idle_Rest01')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-menu'+width+'.jpg'})
      await press('.skills button:nth-child(2)')
      await p.waitForFunction(()=>window.previewClip?.rows.length===21)
      await p.waitForFunction(()=>window.previewClip?.rows.length===54)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:55,y:50,hp:20000,max:20000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.checkedBurn&&this.fx.some(f=>f.style==='burn')){
            window.checkedBurn=true
            window.freeze=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const checkAttack=(n,name)=>p.waitForFunction(([n,name])=>{
        const button=document.querySelector('#attack')
        return button.ariaLabel===name&&getComputedStyle(button).backgroundImage.includes(n?'538-attack'+n+'.png':'assets/attack.png')
      },[n,n?'Attack · '+name:'Attack'])
      await checkAttack(0)
      await p.waitForFunction(()=>window.actor?.clips.Atk_Rest&&actor.clips.Atk_Rest01)
      await p.evaluate(()=>{
        window.freeze=true
        Object.assign(game.player,{moving:true,runYaw:0,runDistance:0})
      })
      await p.waitForFunction(()=>actor.cycle?.action==='Run')
      await p.evaluate(()=>game.player.runDistance=4.6*game.player.hero.move/100)
      await p.waitForFunction(()=>actor.last==='Atk_Rest')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-run'+width+'.jpg'})
      await p.evaluate(()=>Object.assign(game.player,{attackAt:game.time-.7,runDistance:0}))
      await p.waitForFunction(()=>actor.cycle?.action==='Run01')
      await p.evaluate(()=>game.player.runDistance=1.1*game.player.hero.move/100)
      await p.waitForFunction(()=>actor.last==='Atk_Rest01')
      await p.evaluate(()=>{
        delete game.player.attackAt
        game.player.runDistance=0
        window.freeze=false
      })
      const ult=()=>hasTouch?p.tap('.spell.s2'):p.keyboard.press('r')
      if(!hasTouch){
        await p.mouse.move(950,360)
        await p.keyboard.down('e')
        await p.waitForFunction(()=>game.player.chargingAt!=null)
        await p.keyboard.press('Escape')
        await p.keyboard.up('e')
        assert.equal(await p.evaluate(()=>game.player.cd[1]),0)
      }
      await ult()
      const mode=hasTouch?'circle':'sweep'
      await p.waitForSelector('.s2.extra img[src$="-'+mode+'.png"]')
      assert.ok(await p.locator('.spell.s2').evaluate(b=>{
        const left=parseFloat(b.style.getPropertyValue('--recast'))
        const ring=getComputedStyle(b,'::before')
        return left>0&&left<=100&&ring.backgroundImage.includes('skill-recast.png')&&
          ring.maskImage.includes('conic-gradient')&&ring.pointerEvents==='none'
      }))
      await checkAttack(1,'Peacemaker')
      await ult()
      await p.waitForFunction(name=>window.checkedBurn&&drawTime===game.time&&spearMeshes.some(m=>m.name===name),
        hasTouch?'ms_YunYing_shuaiyao_003':'Knife_van_01b')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-burn'+width+'.jpg'})
      await p.evaluate(()=>{window.freeze=false})
      await checkAttack(2,'Devastation')
      await p.waitForFunction(()=>game.player.stacks===2)
      assert.equal(await p.evaluate(()=>game.player.action),hasTouch?'Spell3_3':'Spell3_2')
      const cdp=await p.context().newCDPSession(p)
      if(hasTouch){
        const b=await p.locator('.spell.s1').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
      }else await p.keyboard.down('e')
      await p.waitForFunction(()=>document.querySelector('#buffs').innerText.includes('100%'))
      await p.waitForFunction(()=>game.player.chargingAt!=null&&actor.last==='Idle01')
      if(hasTouch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('e')
      await p.waitForFunction(()=>game.player.stacks===3&&game.player.chargingAt==null)
      await p.waitForFunction(()=>document.querySelector('.spear')?.textContent.includes('Wildfire'))
      await p.waitForFunction(()=>document.querySelector('#buffs img[src="assets/status-53809.png"]')?.naturalWidth===46)
      await checkAttack(3,'Wildfire')
      await p.evaluate(()=>{Object.assign(game.heroes[5],{x:game.player.x+6,y:game.player.y})})
      if(hasTouch){
        const b=await p.locator('#attack').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]})
      }else await p.keyboard.down('Space')
      await p.waitForFunction(()=>game.player.action==='Spell6'&&!game.player.stacks)
      await checkAttack(0)
      await p.waitForFunction(()=>actor.last==='Spell6_1')
      // Step through actual APK poses independently of the browser frame rate.
      await p.evaluate(()=>{
        window.freeze=true
        window.u=game.player
        Object.assign(u,{x:50,y:50,runYaw:0,moving:true,stacks:0})
        Object.assign(game.heroes[5],{x:52,y:50})
      })
      for(const [i,frame] of [5,6,9].entries()){
        const time=await p.evaluate(i=>{
          // Let the 10s swap window from Wildfire expire before Atk1.
          game.time+=i?1:10
          game.attack(u,game.heroes[5])
          game.time=game.shots.find(s=>s.u===u&&s.meleeAt>game.time).meleeAt
          return game.time
        },i)
        await p.waitForFunction(time=>drawTime===time,time)
        const result=await p.evaluate(frame=>{
          const clip=actor.clips[actor.last]
          const key=clip.tracks[0][0]
          return [actor.last,actor.bones[key].position.distanceTo({x:clip.rows[frame][0],y:clip.rows[frame][1],z:clip.rows[frame][2]})]
        },frame)
        assert.equal(result[0],'Atk'+(i+1)+'_Run')
        assert.ok(result[1]<.001)
      }
      await p.evaluate(()=>{
        game.time+=2;game.fx=[]
        Object.assign(u,{moving:false,stacks:1,willUntil:game.time+5})
        game.attack(u,game.heroes[5])
        game.time+=.23
      })
      await p.waitForFunction(()=>actor.last==='Spell4_Idle')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-still'+width+'.jpg'})
      await p.evaluate(()=>{game.time+=5})
      await p.waitForFunction(()=>actor.last==='Idle')
      await p.evaluate(()=>{game.time+=7})
      await p.waitForFunction(()=>actor.last==='Idle_Rest')
      // One base second of travel samples different APK clocks in
      // combat and in the regular stance, even with the match frozen.
      await p.evaluate(()=>{
        game.time+=1
        Object.assign(u,{moving:true,action:'Run',runDistance:u.hero.move/100,runYaw:.5})
      })
      await p.waitForFunction(()=>stride.a==='Run')
      assert.ok(Math.abs(await p.evaluate(()=>stride.elapsed)-1.05)<1e-6)
      await p.evaluate(()=>u.lastFight=game.time+=.3)
      await p.waitForFunction(()=>stride.a==='Run01')
      assert.ok(Math.abs(await p.evaluate(()=>stride.elapsed)-1)<1e-6)
      await p.evaluate(()=>game.time+=3.01)
      await p.waitForFunction(()=>actor.last==='Run_Rest')
      await p.evaluate(()=>game.time=actor.since+1.875)
      await p.waitForFunction(()=>stride.pose?.base==='Run')
      const blend=await p.evaluate(()=>stride.pose)
      assert.ok(Math.abs(blend.weight-.5)<1e-6)
      assert.ok(Math.abs(blend.baseTime-1.05)<1e-6)
      await p.evaluate(()=>game.time+=.2)
      await p.waitForFunction(()=>actor.last==='Run')
      assert.deepEqual(errors,[])
      console.log(width,height,mode,'Starburn, charged Cloudchaser, Wildfire and moving strikes OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
