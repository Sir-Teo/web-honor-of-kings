const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[740,320,false],[320,568,true],[390,844,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.addInitScript(canvas=>{
        if(canvas){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
        const draw=CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...args){
          if(window.blastLabels&&/^(Blast|Bomb follows)/.test(label))
            blastLabels[label.split(' · ')[0]]={x,y,width:this.measureText(label).width}
          if(label==='Spread out'||label==='Move out'){
            window.alertDraw={label,x,y,width:this.measureText(label).width}
          }
          return draw.call(this,label,x,y,...args)
        }
      },canvas)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      // Put Sun Bin in the opposing Roaming slot for Arthur's draft.
      await p.evaluate(()=>{window.random=Math.random;Math.random=()=>.39})
      await press('#play')
      await p.waitForSelector('.confirm button')
      await p.evaluate(async()=>{
        Math.random=window.random
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.me=this.player
          window.ally=this.heroes[1]
          window.caster=this.heroes.find(u=>u.team===1&&u.hero.id===118)
          this.time=30
          this.wave=Infinity
          this.bot=this.defend=this.playerActions=()=>{}
          Object.assign(caster,{x:43,y:50,ranks:[1,1,1]})
          window.fire=carrier=>{
            Object.assign(me,{x:carrier?50:52,y:50})
            Object.assign(ally,{x:carrier?52:50,y:50})
            caster.cd[0]=0
            if(!this.cast(caster,0,{x:1,y:0}))throw Error('Time Bomb unavailable')
            for(let i=0;i<28;i++)tick.call(this,1/30)
          }
          window.step=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          fire(false)
        }
      })
      await press('.confirm button')
      const alert=p.locator('#buffs [data-effect=nearbyBomb]')
      async function check(label){
        await p.waitForFunction(label=>window.alertDraw?.label===label,label)
        const rect=await p.evaluate(()=>window.alertDraw)
        assert.ok(rect.x>0&&rect.x+rect.width<width&&rect.y>0&&rect.y<height)
        if(process.env.CAPTURE){
          await p.waitForTimeout(350)
          await p.screenshot({path:'.work/bomb-'+width+'-'+label.split(' ')[0]+'.jpg'})
        }
      }
      await alert.waitFor()
      assert.match(await alert.getAttribute('aria-label'),/Time Bomb.*Move out/)
      await check('Move out')
      if(canvas){
        // Leave the visible blast, then reverse before the next tick.
        // Neither reading the countdown nor steering can consume it.
        await p.evaluate(()=>step(54))
        const stick=await skillGesture(p,p.locator('#stick'),true)
        await stick.down()
        await stick.move(36)
        await alert.waitFor({state:'hidden'})
        if(process.env.CAPTURE)await p.screenshot({path:'.work/bomb-walk-clear-'+width+'.jpg'})
        await p.evaluate(()=>{window.alertDraw=null})
        await stick.move(-36)
        await alert.waitFor()
        assert.match(await alert.getAttribute('aria-label'),/Time Bomb.*Move out/)
        await check('Move out')
        await stick.move(0)
        await stick.up()
      }
      await p.evaluate(()=>{me.x=54;step(3);window.alertDraw=null})
      await alert.waitFor({state:'hidden'})
      await p.waitForTimeout(180)
      assert.equal(await p.evaluate(()=>window.alertDraw),null)
      await p.evaluate(()=>{step(85);fire(true)})
      await check('Spread out')
      const timer=p.locator('#buffs [data-effect=timeBomb]')
      assert.match(await timer.getAttribute('aria-label'),/Time Bomb.*Spread out/)
      assert.ok(await alert.isHidden())
      await p.evaluate(()=>{ally.y+=5;step(4);window.alertDraw=null})
      await p.waitForTimeout(180)
      assert.equal(await p.evaluate(()=>window.alertDraw),null)
      assert.doesNotMatch(await timer.getAttribute('aria-label'),/Spread out/)
      if(canvas){
        await p.evaluate(()=>{
          me.common='flash'
          me.commonReady=0
          Object.assign(ally,{x:55,y:50})
          window.blastLabels={}
        })
        const {down,move,up}=await skillGesture(p,p.locator('#common'),hasTouch)
        await down()
        await move(55,0)
        await p.waitForFunction(()=>blastLabels.Blast&&blastLabels['Blast near ally'])
        const {Blast:a,'Blast near ally':b}=await p.evaluate(()=>blastLabels)
        assert.ok(Math.abs(a.y-b.y)>=18||Math.abs(a.x-b.x)>(a.width+b.width)/2+8)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/bomb-ally.png'})
        await move(-55,0)
        await p.waitForFunction(()=>blastLabels['Bomb follows'])
        await up()
      }
      await p.evaluate(()=>{step(90)})
      assert.equal(await p.evaluate(()=>!!me.bomb||!!ally.bomb),false)
      assert.deepEqual(errors,[])
      console.log('Time Bomb carrier and bystander warnings passed',width,height)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
