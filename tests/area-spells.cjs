const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const meshes={
  execute:['daoguang_van_12','ms_CPgt_zy_628'],
  stun:['juancao_van_03','xuanzeyuanhuan_van_02'],
  intimidate:['ruohua_luoxuan01_RM'],
  disrupt:['Disrupt · Disabled']
}

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      await p.addInitScript(eco=>localStorage.setItem('hok.preferences',
        JSON.stringify({holdSkillInfo:false,quality:eco?'eco':'high'})),width===740)
      p.setDefaultTimeout(10000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;window.clock=game.time;renderer.render(scene,camera)')
          .replace('function ring(x,y,r,color,thick=1.5){',
            'function ring(x,y,r,color,thick=1.5){if(game.input.preview)window.colors.add(color);')
        await route.fulfill({response,body})
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cdp=await p.context().newCDPSession(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this;window.hold=.11;window.colors=new Set()
            this.wave=Infinity;this.playerActions=this.bot=this.defend=()=>{}
            const x=this.player.common==='disrupt'?55:50
            Object.assign(this.player,{x,y:50})
            Object.assign(this.heroes[5],{x:x+3,y:50,hp:80,revealed:20})
          }
          const active=this.fx.some(f=>f.areaSpell)||this.defenses.some(d=>d.disabledBySpellUntil>this.time)
          if(active)this.castStart??=this.time
          window.castStart=this.castStart
          if(!active||this.time-this.castStart<hold)tick.call(this,dt)
        }
      })
      await press('#play')
      for(const [key,names] of Object.entries(meshes)){
        await press('#commonPick')
        await press('[data-common='+key+']')
        await press('.confirm button')
        await p.waitForFunction(k=>window.g?.player.common===k&&g.time>0,key)
        if(hasTouch){
          const b=await p.locator('#common').boundingBox()
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
        }else await p.keyboard.down('g')
        await p.waitForFunction(color=>colors.has(color),key==='execute'?'#ff6344':key==='disrupt'?'#ff8970':'#ffdb83')
          .catch(async e=>{console.error(key,width,await p.evaluate(()=>[g.time,g.player.hp,g.heroes[5].hp,...colors]));throw e})
        if(key==='disrupt')await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Disable enemy tower · 2s')
        if(hasTouch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        else await p.keyboard.up('g')
        await p.waitForFunction(names=>names.every(name=>world.getObjectByName(name)?.visible)&&
          clock===g.time&&clock-castStart>=hold,names)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/area-'+key+width+'.jpg'})
        if(key==='execute'){
          const blades=()=>p.evaluate(()=>world.children.filter(m=>m.visible&&m.name==='ms_CPgt_zy_628')
            .map(m=>[m.material.map.offset.x,m.material.map.offset.y,...m.quaternion.toArray()]))
          const early=await blades()
          assert.equal(early.length,width===740?1:2)
          assert.ok(early.every(([u,v])=>u===0&&v<0))
          if(early.length===2)assert.notEqual(early[0][1],early[1][1])
          await p.evaluate(()=>window.hold=.19)
          await p.waitForFunction(()=>clock-castStart>=hold)
          const late=await blades()
          if(width===320)assert.deepEqual(late,early)
          else assert.notDeepEqual(late,early)
        }
        await p.evaluate(()=>window.hold=Infinity)
        await p.waitForFunction(names=>names.every(name=>!world.getObjectByName(name).visible),names)
        await press('#pause')
        await press('#leave')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Area previews, cast meshes and cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
