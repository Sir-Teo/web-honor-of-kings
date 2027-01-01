const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1000,600],[390,844]]){
      const touch=width<500,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[],armorRequests=[]
      p.on('request',r=>{
        if(/tyrant-(jianbu|jiaobu|toubu|zhoubu)\.png$/.test(r.url()))armorRequests.push(r.url())
      })
      p.on('console',msg=>{if(msg.text().includes('Shader Error'))errors.push(msg.text())})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.models=new Map(models);window.frameAt=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await p.selectOption('[name=quality]',touch?'standard':'high')
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.danger=[]
        proto.drawImage=function(image,...args){
          if(image.src?.includes('/danger-'))danger.push([game.time,image.src.split('/').pop(),args[2]])
          return draw.call(this,image,...args)
        }
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.models&&window.game)
      const check=async(time,expected,label)=>{
        await p.evaluate(time=>game.time=time,time)
        // Jumping the clock skips the usual lead time for streaming.
        await p.waitForFunction(time=>frameAt===time&&models.has(monster),time)
        assert.equal(await p.evaluate(()=>models.get(monster).visible?models.get(monster).last:null),expected)
        if(label&&process.env.CAPTURE)await p.screenshot({path:'.work/monster-'+label+width+'.jpg'})
      }
      await p.evaluate(async()=>{
        window.monster=game.falcon
        const {sideTick}=await import('./portal.js')
        window.sideAt=t=>{game.time=t;sideTick(game,monster,0)}
        game.input.camera={...monster.spawn}
        Object.assign(game.player,monster.spawn,{x:monster.x-3})
        sideAt(30)
        game.hurt(game.player,monster,40)
        sideAt(33.3)
      })
      await check(33.6,'Spell1','gust-warning')
      assert.ok(await p.evaluate(()=>danger.some(([t,key])=>t===33.6&&key==='danger-rim.png')))
      await p.evaluate(()=>sideAt(34))
      await check(34.05,'Spell1','gust-contact')
      assert.ok(await p.evaluate(()=>danger.some(([t,key])=>t===34.05&&key==='danger-hit.png')))
      await p.evaluate(()=>{sideAt(35);window.danger=[]})
      await check(35.1,'Run')
      assert.equal(await p.evaluate(()=>danger.length),0)
      await p.evaluate(async()=>{
        window.monster=game.sprite
        const {sideTick}=await import('./portal.js')
        window.sideAt=t=>{game.time=t;sideTick(game,monster,0)}
        game.input.camera={...monster.spawn}
      })
      await check(59.4,null)
      await p.evaluate(()=>Object.assign(game.player,monster.spawn,{x:monster.x-5}))
      await check(59.45,'Rise')
      assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
      const heightOfHead=()=>p.evaluate(()=>{
        const head=models.get(monster).getObjectByName('Bip001 Head')
        return head.matrixWorld.elements[13]
      })
      const low=await heightOfHead()
      await check(59.7,'Rise','sprite-rise')
      assert.ok(await heightOfHead()>low+.7)
      await p.emulateMedia({reducedMotion:'reduce'})
      await check(59.8,null)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(()=>sideAt(60))
      await check(60.1,'Rise_idle','sprite')
      assert.ok(await p.evaluate(()=>game.canFocus(monster)))
      await p.evaluate(()=>sideAt(600))
      await check(600.1,'Rise_Out')
      await check(600.4,null)
      const golemLayer=()=>p.evaluate(()=>{
        const {mesh,body}=models.get(monster).defeatEffect
        return {active:mesh.visible,shadow:mesh.castShadow,visible:body.visible,fade:body.material.opacity,
          threshold:mesh.material.dissolve.value.x,offset:mesh.material.alphaMap.offset.toArray()}
      })
      for(const [id,at,exit] of [['azure',30,'Dead'],['crimson',50,'Dead'],['lizard',70,'Dead'],['bear',90,'Dead'],['overlord',240,'Dead'],['tyrant',260,'Leave']]){
        await p.evaluate(([id,at])=>{
          window.monster=game.units.find(u=>u.buff===id)
          monster.deadUntil=at
          game.input.camera={...monster.spawn}
          Object.assign(game.player,monster.spawn,{x:monster.spawn.x-5})
        },[id,at])
        await check(at-.65,id==='tyrant'?'Leave':'Born',id+'-arrival')
        assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
        await p.evaluate(async at=>{
          game.time=at
          if(monster.boss)(await import('./river.js')).riverTick(game,monster,0)
          else game.golem(monster,0)
        },at)
        await check(at+.1,'Idle',id+'-idle')
        if(id==='tyrant')assert.deepEqual(await p.evaluate(()=>models.get(monster).darkParts.map(m=>m.visible)),[false,false,false,false])
        if(id==='overlord'){
          const maps=await p.evaluate(()=>models.get(monster).children
            .filter(m=>m.isSkinnedMesh&&m.visible).map(m=>m.material.map.image.src.split('/').pop()).sort())
          assert.deepEqual(maps,['overlord-body.png','overlord-shenti.png'])
        }
        if(at<240){
          const count=await p.evaluate(()=>models.get(monster).children.find(c=>c.isMesh).geometry.index.count)
          assert.equal(count,{azure:[2676,8172],crimson:[2736,5088],lizard:[1188,2586],bear:[2352,2352]}[id][touch?0:1])
        }
        if(id==='lizard'){
          await p.evaluate(()=>{
            game.player.x=monster.x+6
            game.hurt(game.player,monster,10,false,true)
          })
          await check(at+.42,'Look','lizard-look')
          await check(at+1.6,'Idle')
          await p.evaluate(()=>{
            monster.x+=.3
            game.golem(monster,.05)
          })
          await check(at+1.85,'Run','lizard-dive')
          await check(at+2.5,'Born','lizard-return')
          await p.evaluate(()=>{game.time+=.75;game.golem(monster,0)})
          await check(at+3.3,'Idle')
          assert.ok(await p.evaluate(()=>!monster.returning&&monster.hp===monster.max))
        }
        if(id==='bear'){
          await p.evaluate(()=>game.attack(monster,game.player))
          await check(at+.33,'Atk1','bear-swipe')
          await p.evaluate(()=>{game.time=monster.next;game.attack(monster,game.player)})
          await check(at+1.7,'Atk2')
          await check(at+3,'Atk2')
          await check(at+3.1,'Idle')
        }
        if(id==='azure'){
          await p.evaluate(()=>game.attack(monster,game.player))
          await check(30.5,'Atk1','azure-atk1')
          await p.evaluate(()=>game.time=32)
          await p.evaluate(()=>game.attack(monster,game.player))
          await check(32.3,'Atk2','azure-atk2')
          await p.evaluate(()=>monster.stun=34)
          await check(33,'Stun')
          await p.evaluate(()=>{game.time=34;game.attack(monster,game.player)})
          await check(34.66,'Atk3','azure-slam')
          assert.ok(Math.abs(await p.evaluate(()=>monster.monsterStrike.at)-34.66)<1e-8)
        }
        if(id==='overlord'||id==='tyrant'){
          await p.evaluate(async()=>{
            monster.aggro=game.player
            monster.slam=game.time
            const {riverTick}=await import('./river.js')
            window.advancePit=()=>riverTick(game,monster,0)
            advancePit()
          })
          const slam=id==='overlord'?'Spell2':'Spell1'
          const impact=at+(id==='overlord'?1.1:1.6)
          await check((at+.1+impact)/2,slam,id+'-warning')
          const rims=await p.evaluate(()=>danger.filter(([t,name])=>t===game.time&&name==='danger-rim.png').slice(-2))
          assert.equal(rims.length,2)
          assert.ok(Math.abs(rims[0][2]/rims[1][2]-2)<.001)
          await p.evaluate(()=>{game.time=monster.impact.at;advancePit()})
          await check(impact+.05,slam,id+'-hit')
          assert.ok(await p.evaluate(()=>danger.some(([t,name])=>t===game.time&&name==='danger-hit.png')))
          await check(impact+.45,slam)
          assert.ok(await p.evaluate(()=>danger.every(([t])=>t!==game.time)))
        }
        await p.evaluate(at=>{game.time=at+5;game.hurt(game.player,monster,1e6)},at)
        await check(at+6,exit,id+'-exit')
        assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
        if(id==='azure'||id==='crimson'){
          const first=await golemLayer()
          assert.ok(first.active&&first.visible&&!first.shadow)
          assert.equal(first.fade,1)
          assert.equal(first.threshold,-.31)
          await check(at+7,'Dead',id+'-dissolve')
          const middle=await golemLayer()
          assert.ok(middle.fade>0&&middle.fade<1&&middle.threshold>0)
          assert.notDeepEqual(middle.offset,first.offset)
          await check(at+8.1,'Dead')
          const end=await golemLayer()
          assert.ok(!end.active&&!end.visible)
          await p.evaluate(at=>monster.deadUntil=at+11,at)
          await check(at+10.5,'Born')
          const reset=await golemLayer()
          assert.ok(!reset.active&&reset.visible&&reset.fade===1)
          await p.evaluate(()=>monster.deadUntil=Infinity)
        }
        await check(at+12,null)
      }
      for(const index of [0,1]){
        await p.evaluate(async index=>{
          const {riverTick}=await import('./river.js')
          window.monster=game.bosses[index]
          game.input.camera={...monster.spawn}
          Object.assign(game.player,monster.spawn,{x:monster.x-5})
          game.time=569
          riverTick(game,monster,0)
          game.time=570
          riverTick(game,monster,0)
        },index)
        await check(570.65,'Leave','retiring'+index)
        assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
        await check(572.2,null)
        await check(595.95,null)
        await check(598.7,index?'Leave':'Born','entering'+index)
        if(index)assert.ok(await p.evaluate(()=>models.get(monster).darkParts.every(m=>m.visible)))
      }
      await p.evaluate(()=>{
        game.time=600
        advancePit()
      })
      await check(600.1,'Idle','dark-tyrant')
      const armor=()=>p.evaluate(()=>models.get(monster).darkParts.filter(m=>m.visible).map(m=>m.material.map.image.src.split('/').pop()).sort())
      assert.deepEqual(await armor(),['tyrant-jianbu.png','tyrant-jiaobu.png','tyrant-toubu.png','tyrant-zhoubu.png'])
      await p.evaluate(()=>Object.assign(game.player,game.player.spawn))
      await check(601,null)
      await p.evaluate(()=>{
        Object.assign(game.player,monster.spawn,{x:monster.x-5})
        monster.aggro=game.player
        monster.slam=game.time
        advancePit()
      })
      await check(601.6,'Spell1','dark-tyrant-slam')
      assert.equal((await armor()).length,4)
      await p.evaluate(()=>{game.hurt(game.player,monster,1e6)})
      await check(602.2,'Leave','dark-tyrant-exit')
      assert.equal((await armor()).length,4)
      await check(610,null)
      await check(811,'Leave')
      assert.equal((await armor()).length,4)
      await p.evaluate(()=>{game.time=812;advancePit()})
      await check(812.1,'Idle')
      assert.equal((await armor()).length,4)
      assert.equal(armorRequests.length,4)
      await p.evaluate(async()=>{
        const {riverPhase,riverTick}=await import('./river.js')
        game.time=1196
        riverPhase(game)
        window.monster=game.storm
        riverTick(game,monster,0)
        game.input.camera={...monster.spawn}
        Object.assign(game.player,game.player.spawn)
      })
      await check(1197,null)
      await p.evaluate(()=>Object.assign(game.player,monster.spawn,{x:monster.spawn.x-4,hp:game.player.max}))
      await check(1198,'Born','storm-entrance')
      assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
      const smoke=()=>p.evaluate(()=>{
        const effects=models.get(monster).children.filter(m=>m.stormEffect)
        if(effects.length!==2||effects.some(m=>!m.visible||m.castShadow||!m.isSkinnedMesh||
          m.material.depthWrite||!m.material.transparent||m.geometry.attributes.color.itemSize!==4))
          throw Error('Missing or incorrectly shaded Tempest Dragon effect')
        const {map,alphaMap}=effects.find(m=>m.name.endsWith('02')).material
        return [alphaMap.offset.x,map.offset.x]
      })
      const start=await smoke()
      await check(1198.1,'Born')
      const moved=await smoke()
      assert.ok(Math.abs(moved[0]-start[0]-.07)<1e-6)
      assert.ok(Math.abs(moved[1]-start[1]-.03)<1e-6)
      await p.emulateMedia({reducedMotion:'reduce'})
      await check(1198.2,'Born')
      assert.deepEqual(await smoke(),[0,0])
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(async()=>{
        game.time=1200
        const {riverPhase}=await import('./river.js')
        riverPhase(game)
        advancePit()
      })
      await check(1200.1,'Idle')
      for(const [time,action] of [[1204,'Spell2'],[1216,'Spell1']]){
        await p.evaluate(([time,action])=>{
          // Exercise each action independently of the weighted basic roll.
          game.time=time
          monster.aggro=game.player
          monster.next=time+.2
          monster.slam=action==='Spell1'?time:time+1
          monster.special=action==='Spell2'?time:time+1
          advancePit()
        },[time,action])
        await check(time+.5,action,'storm-'+action)
        assert.ok(await p.evaluate(()=>danger.some(([t,name])=>t===game.time&&name==='danger-zone.png')))
        const first=await p.evaluate(()=>{game.time=monster.impact.at;advancePit();return game.time})
        await check(first+.05,action)
        assert.ok(await p.evaluate(()=>danger.some(([t,name])=>t===game.time&&name==='danger-hit.png')))
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Camps and river bosses passed animation, targeting and slam checks')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
