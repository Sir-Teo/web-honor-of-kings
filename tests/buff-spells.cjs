const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const meshes={
  sprint:['sprintUntil','raylang_guanyu_m22'],
  frenzy:['rageUntil','fangpian_van_01'],
  cleanse:['purifyUntil','jinghua_01_RM']
}

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;window.clock=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {commonSkills}=await import('./common.js')
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this;window.stopAt=Infinity
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50})
          }
          const spell=commonSkills[this.player.common]
          if(this.player[spell.timer]&&stopAt===Infinity)
            window.stopAt=this.player[spell.timer]-spell.duration+.25
          if(this.time<stopAt){
            if(stopAt!==Infinity)this.input.move={x:1,y:0}
            tick.call(this,dt)
          }
        }
      })
      await press('#play')
      for(const [key,[timer,model]] of Object.entries(meshes)){
        await press('#commonPick')
        await press('[data-common='+key+']')
        await press('.confirm button')
        await p.waitForFunction(k=>window.g?.player.common===k&&g.time>0,key)
        if(hasTouch)await press('#common')
        else await p.keyboard.press('g')
        const name=width===320&&key==='sprint'?'fangpian_van_01':model
        await p.waitForFunction(name=>clock>=stopAt&&world.getObjectByName(name)?.visible,name)
        const icon='#buffs img[src$="common-'+key+'.png"]'
        await p.waitForSelector(icon)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/buff-'+key+width+'.jpg'})
        const position=()=>p.evaluate(n=>world.getObjectByName(n).position.x,name)
        const before=await position()
        await p.evaluate(()=>window.stopAt+=.2)
        await p.waitForFunction(()=>clock>=stopAt)
        assert.ok(await position()>before)
        if(key==='sprint'){
          await p.evaluate(()=>Object.assign(g.player,{darkReign:true,reign:g.time+10}))
          await press('#pause')
          await press('.pauseMenu nav button:has-text("Stats")')
          const stats=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.pauseMenu dl div')].map(row=>
            [row.querySelector('dt').textContent,row.querySelector('dd').textContent])))
          assert.equal(stats['Sprint movement speed'],'+50%')
          assert.equal(stats['Dark Tyrant movement speed'],'+15%')
          await press('#resume')
        }
        if(key==='cleanse')assert.match(await p.innerText('#buffs'),/Purify 1\.[012]s/)
        if(hasTouch)await p.evaluate(timer=>{g.player[timer]=g.time},timer)
        else{
          await p.evaluate(()=>g.hurt(g.heroes[5],g.player,100000,false,true))
          assert.equal(await p.evaluate(timer=>g.player[timer],timer),0)
        }
        await p.waitForFunction(n=>!world.getObjectByName(n).visible,name)
        await p.waitForSelector(icon,{state:'detached'})
        await press('#pause')
        await press('#leave')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Sprint, Frenzy and Purify movement, timers and cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
