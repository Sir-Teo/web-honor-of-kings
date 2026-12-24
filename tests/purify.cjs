const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const inspect=width===390
      if(!inspect){
        await press('#settings')
        await press('[aria-controls=optionsSkills]')
        await press('[name=holdSkillInfo]')
        await press('.settings .gold')
      }
      // Same draft as bomb-safety, with Sun Bin in the enemy Roaming slot.
      await p.evaluate(()=>{window.random=Math.random;Math.random=()=>.39})
      await press('#play')
      await press('#commonPick')
      await press('[data-common="cleanse"]')
      await p.evaluate(async()=>{
        Math.random=window.random
        const {Match}=await import('./game.js')
        const {disable}=await import('./rewards.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.me=this.player
          window.ally=this.heroes[1]
          const caster=this.heroes.find(u=>u.team===1&&u.hero.id===118)
          this.time=30
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          Object.assign(caster,{x:43,y:50,ranks:[1,1,1]})
          Object.assign(me,{x:50,y:50})
          Object.assign(ally,{x:52,y:50})
          if(!this.cast(caster,0,{x:1,y:0}))throw Error('Time Bomb unavailable')
          window.step=()=>tick.call(this,1/30)
          for(let i=0;i<28;i++)step()
          if(!me.bomb)throw Error('Time Bomb missed')
          disable(this,caster,me,this.time+1.5)
          window.full=me.hp
          window.allyHP=ally.hp
        }
        const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.mark=null
          return clear.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&text==='Blast')window.mark={x,y}
          return fill.call(this,text,x,y,...args)
        }
      })
      await press('.confirm button')
      const button=p.locator('#common')
      await p.waitForSelector('#common[data-purify=blast]')
      const {down,up}=await skillGesture(p,button,hasTouch)
      assert.match(await button.getAttribute('aria-description'),/Blast now.*1 ally/)
      await down()
      if(inspect)await p.waitForSelector('#skillTip:visible:has-text("1 ally")')
      else{
        await p.waitForFunction(()=>window.mark&&document.querySelector('#status span').textContent.includes('Blast now'))
        const {x,y}=await p.evaluate(()=>mark)
        assert.ok(x>16&&x<width-16&&y>9&&y<height-9)
      }
      if(process.env.CAPTURE){
        await p.waitForTimeout(300)
        await p.screenshot({path:'.work/purify-'+width+'.jpg'})
      }
      await p.evaluate(()=>{me.hp=1;ally.x=56})
      if(!inspect)await p.waitForFunction(()=>!window.mark&&document.querySelector('#status span').textContent==='Blast now · Fatal')
      if(inspect){
        await p.waitForSelector('#skillTip:visible:has-text("Fatal")')
        await up()
        await p.evaluate(()=>step())
        assert.ok(await p.evaluate(()=>me.hp===1&&me.bomb&&!me.purifyUntil))
      }
      await p.evaluate(()=>{me.hp=full})
      if(inspect)await press('#common')
      else await up()
      await p.evaluate(()=>step())
      await p.waitForSelector('#common.cool:not([data-purify])')
      assert.ok(await p.evaluate(()=>me.hp>0&&me.hp<full&&me.purifyUntil>game.time&&!me.bomb&&!me.stun&&ally.hp===allyHP))
      await p.evaluate(()=>{me.commonReady=me.indomitable=me.purifyUntil=0;me.stun=game.time+1.1})
      await p.waitForSelector('#common[data-purify=break]')
      assert.match(await button.getAttribute('aria-description'),/Stunned.*1\.1s/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/purify-break-'+width+'.jpg'})
      await p.evaluate(()=>{me.stun=0})
      await p.waitForSelector('#common:not([data-purify])')
      assert.equal(await button.getAttribute('aria-description'),null)
      assert.deepEqual(errors,[])
      console.log(width,height,'Purify warning, release and control break passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
