const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.stack))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Garuda")')
      const demo=p.waitForResponse(r=>r.url().endsWith('/110-spell3_4.json'))
      await press('.skills button[title="Wings of Judgment"]')
      await demo
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:58,y:50,hp:10000,max:10000})
          }
          tick.call(this,dt*.55)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const session=await p.context().newCDPSession(p)
      const point=async(selector,id)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {x:x+width/2,y:y+height/2,id}
      }
      const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      const stick=hasTouch&&await point('#stick',1)
      const cast=async i=>{
        if(!hasTouch)return p.keyboard.press('qer'[i])
        const skill=await point('.spell.s'+i,2)
        await touch('touchStart',stick,skill)
        await touch('touchEnd',skill)
      }
      if(hasTouch){
        stick.x+=20
        await touch('touchStart',stick)
      }else{
        await p.mouse.move(width*.75,height*.5)
        await p.keyboard.down('d')
      }
      await cast(2)
      await p.waitForFunction(()=>actor.last==='Spell3_3_Run'&&actor.openWing.visible)
      await p.waitForSelector('#buffs span:has-text("arrows")')
      await cast(0)
      await p.waitForFunction(()=>actor.last==='Spell1_Run'&&game.fx.some(f=>f.kind==='formation'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/garuda'+width+'.jpg'})
      await cast(1)
      await p.waitForFunction(()=>actor.last==='Spell2_Run'&&game.player.shield>0)
      await cast(2)
      await p.waitForFunction(()=>actor.last==='Spell3_4_Run'&&!game.player.volley)
      if(hasTouch)await touch('touchEnd')
      else await p.keyboard.up('d')
      assert.ok(await p.evaluate(()=>game.player.x>50))
      assert.deepEqual(errors,[])
      console.log(width,'moving barrage and recast OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
