const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const punch='ms_CPgt_wlt_414',cut='daoguang_van_13',armor='daoguang_df_01'

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(8500)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const patch=(file,edit)=>p.route('**/'+file,async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:edit(await response.text())})
      })
      await patch('client.js',s=>s.replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
        .replace('renderer.render(scene,camera)',`
          window.ready=model.showSkill&&pick.name;window.suit=model.suit?.visible
          window.visible=model.children.filter(m=>m.visible).map(m=>m.name)
          renderer.render(scene,camera)`))
      await patch('field.js',s=>s.replace('renderer.render(scene,camera)',
        'window.field=scene.children.filter(m=>m.visible).map(m=>m.name);renderer.render(scene,camera)'))
      await patch('game.js',s=>s.replace('const teams=matchTeams(pick,pool)',
        'const teams=[[105,117,123,193,166],[118,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))'))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const [name,mesh] of [['Kaizer',cut],['Lian Po',punch]]){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForFunction(n=>window.ready===n,name)
        assert.ok(!await p.evaluate(names=>names.some(n=>visible.includes(n)),[cut,armor]))
        await p.evaluate(()=>window.sample=.36)
        if(hasTouch)await press('.stage canvas')
        else await p.keyboard.press('Space')
        await p.waitForFunction(m=>visible.includes(m),mesh)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+width+mesh+'.jpg'})
        await p.evaluate(()=>window.sample=.95)
        await p.waitForFunction(m=>!visible.includes(m),mesh)
        if(name==='Kaizer'){
          await press('.skills button[title="Invincible Warrior"]')
          await p.waitForFunction(()=>window.suit)
          await p.evaluate(()=>window.sample=.42)
          await press('.stage canvas')
          await p.waitForFunction(m=>visible.includes(m),armor)
          if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+width+'armor.jpg'})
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
      await p.waitForFunction(()=>window.field&&window.game)
      await p.evaluate(()=>{hit(0,false,true);step(.15)})
      assert.ok(await p.evaluate(()=>!game.fx.some(f=>f.sweep)))
      await p.evaluate(()=>{hit(0);hit(3);step(.15)})
      await p.waitForFunction(([a,b])=>field.includes(a)&&field.includes(b),[punch,cut])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/swing-'+width+'battle.jpg'})
      await p.evaluate(()=>{step(.4);hit(3,true);step(.14)})
      await p.waitForFunction(([a,b,c])=>!field.includes(a)&&!field.includes(b)&&field.includes(c),[punch,cut,armor])
      await p.evaluate(()=>step(.4))
      await p.waitForFunction(m=>!field.includes(m),armor)
      assert.deepEqual(errors,[])
      console.log(width,height,'Attack previews, misses, simultaneous hits and armored attacks passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
