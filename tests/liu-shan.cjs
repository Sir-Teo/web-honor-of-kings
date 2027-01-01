const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(13000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      for(const [name,from,to] of [
        ['client','renderer.render(scene,camera)',`renderer.render(scene,camera)
          if(jump&&t>.36&&t<.49&&!window.peak){
            const vertex=model.position.clone(),ys=[]
            model.traverse(m=>{
              if(!m.isSkinnedMesh)return
              for(let i=0;i<m.geometry.attributes.position.count;i++){
                m.getVertexPosition(i,vertex)
                ys.push(vertex.applyMatrix4(m.matrixWorld).project(camera).y)
              }
            })
            window.peak=[Math.min(...ys),Math.max(...ys)]
          }`],
        ['field','renderer.render(scene,camera)','window.actor=models.get(player);window.shown=name=>scene.getObjectByName(name)?.visible;renderer.render(scene,camera)']
      ])await p.route('**/'+name+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace(from,to)
          .replace('let t=(now-played)/1000','let t=(now-played)/1000; if(followUps?.length===0)t=Math.min(t,.4)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Liu Shan")')
      await press('.skills button:first-child')
      await p.waitForFunction(()=>window.peak)
      const [bottom,top]=await p.evaluate(()=>window.peak)
      assert.ok(bottom>=-1&&top<=1&&top>bottom,JSON.stringify({bottom,top}))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/liu-draft'+width+'.jpg'})
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:53,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.release&&this.player.mechJump&&this.time-this.player.mechJump.start>=.38)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await cast(0)
      await p.waitForFunction(()=>actor.last==='Spell1_idle'&&document.querySelector('#attack.empowered'))
      if(!hasTouch){
        await p.keyboard.down('d')
        await p.waitForFunction(()=>actor.last==='Spell1_run')
        await p.keyboard.up('d')
      }
      if(hasTouch){
        // The opponent starts 0.2 units beyond slam reach. Hold through the approach.
        const touch=await require('./send-touch.cjs')(p)
        const box=await p.locator('#attack').boundingBox()
        await touch('touchStart',{id:1,x:box.x+box.width/2,y:box.y+box.height/2})
        await p.waitForFunction(()=>!!game.player.mechJump)
        await touch('touchEnd')
        assert.ok(await p.evaluate(()=>game.player.x>=50.2-1e-6))
      }else await press('#attack')
      await p.waitForFunction(()=>window.freeze&&actor.last==='Spell1_atk'&&shown('Plan_CPxs_kx_002'))
      assert.equal(await p.evaluate(()=>game.heroes[5].hp),10000)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/liu-jump'+width+'.jpg'})
      await p.evaluate(()=>{window.release=true;window.freeze=false})
      await p.waitForFunction(()=>game.heroes[5].launchedUntil>game.time)
      await p.waitForFunction(()=>shown('ms_CPgt_zy_243'))
      await cast(2)
      await p.waitForFunction(()=>actor.last==='Spell3'&&shown('ms_CPgt_zy_246')&&shown('raylang_dimian_plane_2'))
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      await cast(1)
      await p.waitForFunction(()=>actor.last==='Spell2')
      await p.waitForFunction(()=>actor.last==='Spell3'&&game.player.mechSpin.count>=2)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/liu-spin'+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      assert.match(await p.innerText('.abilityList'),/per hit/)
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/Mech repair/)
      await press('#resume')
      await p.waitForFunction(()=>!game.player.mechSpin&&!shown('ms_CPgt_zy_246'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Liu Shan preview and combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
