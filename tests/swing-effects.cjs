const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const punch='ms_CPgt_wlt_414',cut='daoguang_van_13',armor='daoguang_df_01'
const heavy='LianPo_Dunpai_01_Mid'

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(8500)
      const errors=[]
      if(process.env.CANVAS==='1')await p.addInitScript(()=>{
        if(innerWidth===740)localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'}))
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const patch=(file,edit)=>p.route('**/'+file,async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:edit(await response.text())})
      })
      if(process.env.CANVAS==='1')await patch('canvas-actors.js',s=>s.replace('f.ready=pose(body,f)',`
        f.ready=pose(body,f)
        if(f.ready)body.userData.paintedAt=t`))
      await patch('client.js',s=>s.replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
        .replace('renderer.render(scene,camera)',`
          window.ready=model.showSkill&&pick.name;window.suit=model.suit?.visible;window.comboIndex=attackIndex
          window.visible=model.children.filter(m=>m.visible).map(m=>m.name)
          renderer.render(scene,camera)`))
      await patch('field.js',s=>s.replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',`
        skills.draw(hidden,visible,models,reduced.matches,aspect)
        window.field=skillScene.children.filter(m=>m.visible).map(m=>m.name)
        window.loaded=fx.slam&&fx.kaizer&&models.has(game.player)
        window.actor=models.get(game.player)
        window.knight=models.get(game.heroes[3])
        window.drawnAt=game.time`))
      await patch('game.js',s=>s.replace('matchTeams(pick,pool)',
        '[[105,117,123,193,166],[118,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))'))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const [name,mesh] of [['Kaizer',cut],['Lian Po',punch]]){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForFunction(n=>window.ready===n,name)
        assert.ok(!await p.evaluate(names=>names.some(n=>visible.includes(n)),[cut,armor]))
        await p.evaluate(name=>window.sample=name==='Kaizer'?7/30:.36,name)
        if(hasTouch)await press('.stage canvas')
        else await p.keyboard.press('Space')
        await p.waitForFunction(m=>visible.includes(m),mesh)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+width+mesh+'.jpg'})
        await p.evaluate(()=>window.sample=.95)
        await p.waitForFunction(m=>!visible.includes(m),mesh)
        if(name==='Kaizer'){
          const blade=async(i,suit)=>{
            const frame=(suit?[9,9,8,9]:[7,8,9,9])[i]
            await p.evaluate(frame=>window.sample=frame/30+.03,frame)
            await press('.stage canvas')
            const layers=[suit?armor:cut,'Plane_a_0002']
            if(!suit&&i)layers.push(armor)
            if(suit&&i===3)layers.push('daoguang_ryan_015')
            await p.waitForFunction(([i,layers])=>comboIndex===i&&layers.every(n=>visible.includes(n)),[i,layers])
            if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'blade'+width+'-'+(i+4*suit)+'.jpg'})
            await p.evaluate(()=>window.sample=.8)
            await p.waitForFunction(layers=>!layers.some(n=>visible.includes(n)),layers)
          }
          for(let i=1;i<4;i++)await blade(i,false)
          await press('.skills button[title="Invincible Warrior"]')
          await p.waitForFunction(()=>window.suit)
          for(let i=0;i<4;i++)await blade(i,true)
        }else{
          for(let i=1;i<=4;i++){
            await p.evaluate(()=>window.sample=7/30)
            await press('.stage canvas')
            await p.waitForFunction(([i,name,n])=>comboIndex===i&&visible.filter(m=>m===name).length===n,
              [i,i<3?punch:heavy,i<3?2:1])
            if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'punch'+width+'-'+i+'.jpg'})
            await p.evaluate(()=>window.sample=.72)
            await p.waitForFunction(names=>!visible.some(n=>names.includes(n)),[punch,heavy])
          }
        }
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10;this.wave=Infinity;this.bot=this.defend=()=>{}
          const h=this.heroes
          window.step=dt=>tick.call(this,dt)
          window.hit=(i,suit,miss)=>{
            const u=h[i],v=h[i+5]
            Object.assign(u,{x:49,y:i===0?50:54,next:0,busy:0,armorUntil:suit?30:0})
            Object.assign(v,{x:52,y:u.y,hp:9000,max:9000})
            this.attack(u,v)
            if(miss)v.x=58
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.loaded&&window.game)
      await p.evaluate(()=>{hit(0,false,true);step(.21)})
      assert.ok(await p.evaluate(()=>!game.fx.some(f=>f.sweep)))
      await p.evaluate(()=>{hit(0);hit(3);step(.21)})
      await p.waitForFunction(([a,b])=>field.includes(a)&&field.includes(b),[punch,cut])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+width+'battle.jpg'})
      await p.evaluate(()=>{
        step(.4)
        hit(3,true)
        game.heroes[3].armorUntil=game.time+.02
        step(.21)
      })
      await p.waitForFunction(([a,b,c])=>!field.includes(a)&&!field.includes(b)&&field.includes(c),[punch,cut,armor])
      assert.deepEqual(await p.evaluate(()=>[knight.last,knight.suit.visible]),['Atk2_Suit',false])
      await p.evaluate(()=>step(.4))
      await p.waitForFunction(m=>!field.includes(m),armor)
      await p.evaluate(()=>{
        game.player.ranks[0]=1
        game.player.ramHits=2
        hit(0)
        const impact=game.shots.find(s=>s.u===game.player).meleeAt
        step(impact-game.time-.01)
      })
      await p.waitForFunction(m=>drawnAt===game.time&&field.includes(m),heavy)
      assert.equal(await p.evaluate(()=>game.player.ramHits),2)
      if(process.env.CANVAS==='1'){
        if(width===740)assert.equal(await p.evaluate(()=>game.settings.quality),'eco')
        assert.ok(await p.evaluate(()=>actor.userData.paintedAt===game.time))
      }
      await p.evaluate(()=>step(1/30))
      await p.waitForFunction(m=>drawnAt===game.time&&field.includes(m),heavy)
      if(process.env.CANVAS==='1')assert.ok(await p.evaluate(()=>actor.userData.paintedAt===game.time))
      assert.deepEqual(await p.evaluate(()=>[game.player.ramHits,actor.last]),[0,'Atk1_Suit'])
      const sampled=await p.evaluate(()=>{
        const clip=actor.clips.Atk1_Suit
        let offset=0
        for(const [key,prop] of clip.tracks){
          const value=actor.bones[key][prop]
          const expected=value.clone().fromArray(clip.rows[7],offset)
          if(prop==='quaternion')expected.normalize()
          const delta=prop==='quaternion'?value.angleTo(expected):value.distanceTo(expected)
          if(delta>.0001)return {bone:actor.bones[key].name,prop,delta,motion:game.player.swingMotion}
          offset+=prop==='quaternion'?4:3
        }
        return true
      })
      assert.equal(sampled,true,JSON.stringify(sampled))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'heavy'+width+'.jpg'})
      await p.evaluate(()=>step(.45))
      await p.waitForFunction(m=>!field.includes(m),heavy)
      assert.deepEqual(errors,[])
      console.log(width,height,'Attack previews, misses, simultaneous hits and armored attacks passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
