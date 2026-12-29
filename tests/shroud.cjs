const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,id,canvas] of [[1280,720,109,false],[740,320,152,false],[390,844,109,true],[320,568,152,true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,
        reducedMotion:canvas?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#solo')
      await press('.roster button:has-text("Wukong")')
      await press('#practice')
      await press('.opponents [value="'+id+'"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.me=this.player
          window.caster=this.heroes[1]
          this.wave=Infinity
          this.defend=()=>{}
          Object.assign(caster,{x:43,y:50})
          Object.assign(me,{x:50,y:50})
          if(!this.cast(caster,1,{x:1,y:0,distance:7}))throw Error('Cast failed')
          window.step=n=>{for(let i=0;i<n;i++)tick.call(game,1/30)}
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game&&window.step)
      const clear=()=>p.waitForSelector('.spell.s0:not([data-block])')
      const ready=()=>p.waitForSelector('.spell.s0[data-block]:has-text("Block")')
      const button=p.locator('.spell.s0')
      await clear()
      await p.evaluate(id=>step(id===109?8:16),id)
      await ready()
      const name=id===109?'Strike a Pose':'Frigid Prison'
      const wait=await button.getAttribute('data-block')
      assert.ok((await button.getAttribute('aria-description')).includes('Block '+name+' in '+wait))
      if(hasTouch&&id===109){
        const stick=await skillGesture(p,p.locator('#stick'),true)
        const blockIn=seconds=>p.waitForSelector('.spell.s0[data-block="'+seconds+'s"]')
        await stick.down()
        await stick.move(-38,0)
        await blockIn('0.4')
        if(process.env.CAPTURE)await p.screenshot({path:'.work/block-toward-'+width+'.jpg'})
        await stick.move(38,0)
        await blockIn('0.7')
        assert.match(await button.getAttribute('aria-description'),/Block Strike a Pose in 0[.]7s/)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/block-away-'+width+'.jpg'})
        await stick.move(0,0)
        await stick.up()
        await blockIn('0.5')
      }
      await p.evaluate(()=>game.settings.shotWarnings=false)
      await clear()
      assert.doesNotMatch(await button.getAttribute('aria-description'),/Block/)
      await p.evaluate(()=>game.settings.shotWarnings=true)
      await ready()
      await p.evaluate(()=>step(4))
      await p.waitForFunction(wait=>document.querySelector('.spell.s0').dataset.block!==wait,wait)
      await ready()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/block-'+width+'.jpg'})
      await p.evaluate(()=>caster.hiddenUntil=10)
      await clear()
      assert.doesNotMatch(await button.getAttribute('aria-description'),/Block/)
      await p.evaluate(()=>{caster.hiddenUntil=0;me.silence=3})
      await p.waitForSelector('.spell.s0[data-blocked]:not([data-block])')
      await p.evaluate(()=>me.silence=0)
      await ready()
      if(hasTouch)await press('.spell.s0')
      else await p.keyboard.press('q')
      await p.waitForSelector('.spell.s0.cool:not([data-block])')
      assert.ok(await p.evaluate(()=>me.shroud>game.time))
      await p.evaluate(()=>step(30))
      assert.ok(await p.evaluate(()=>me.hp===me.max&&me.shield>0&&!me.shroud&&!me.stun))
      assert.deepEqual(errors,[])
      console.log(width,height,name,'Shroud countdown, vision, control, cast and shield passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
