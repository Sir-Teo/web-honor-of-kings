const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,id] of [[1280,720,166],[740,320,169],[390,844,109],[320,568,112]]){
      const touch=width<1000,canvas=width<400,inspect=width===390
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:canvas?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      if(!inspect){
        await press('#settings')
        await press('[aria-controls=optionsSkills]')
        await press('[name=holdSkillInfo]')
        await press('.settings .gold')
      }
      await press('#solo')
      await press('.roster button:has-text("Consort Yu")')
      await press('#practice')
      await press('.opponents [value="'+id+'"]')
      await p.evaluate(async()=>{
        const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText
        proto.fillText=function(text,x,y,...rest){
          if(this.canvas.id==='overlay'&&/^(Arrow ·|Cannon ·|Tower shot incoming)/.test(text)){
            const metrics=this.measureText(text)
            window.alertText=text
            window.alertBox={left:x-metrics.width/2,right:x+metrics.width/2,top:y-metrics.actualBoundingBoxAscent,bottom:y+metrics.actualBoundingBoxDescent}
          }
          return fill.call(this,text,x,y,...rest)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.me=this.player
          const caster=this.heroes[1],id=caster.hero.id
          this.wave=Infinity
          this.defend=()=>{}
          Object.assign(caster,{x:42,y:50,ranks:[1,1,1]})
          Object.assign(me,{x:id===109?49.5:50,y:50,hp:2200})
          if(id===166){
            const tower=this.defenses.find(d=>d.team===1&&d.kind==='tower')
            Object.assign(tower,{x:56,y:50,atk:800})
            this.attack(tower,me)
          }else if(!this.cast(caster,id===169?2:1,{x:1,y:0,distance:8}))throw Error('Cast failed')
          if(id===109)me.x=50
          window.step=n=>{for(let i=0;i<n;i++)tick.call(game,1/30)}
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game&&window.step)
      const button=p.locator('.spell.s1')
      const ready=label=>p.waitForSelector('.spell.s1[data-block]:has-text("'+label+'")')
      if(id!==166){
        await p.waitForSelector('.spell.s1:not([data-block])')
        await p.evaluate(id=>step(id===169?9:id===109?18:6),id)
      }
      if(id===169){
        await ready('Guard')
        await p.evaluate(()=>step(4))
      }
      const label=id===169||id===109?'Resist':'Guard'
      await ready(label)
      const description=await button.getAttribute('aria-description')
      assert.ok(description.includes(label))
      await p.evaluate(()=>game.settings.shotWarnings=false)
      await p.waitForSelector('.spell.s1:not([data-block])')
      assert.doesNotMatch(await button.getAttribute('aria-description'),/Resist|Guard/)
      await p.evaluate(()=>game.settings.shotWarnings=true)
      await ready(label)
      if(id===112)assert.match(description,/Save ~[1-9]\d* HP · Still lose ~[1-9]\d* HP/)
      if(id===109)assert.match(description,/Resist control .*Still lose ~[1-9]\d* HP/)
      if(id===166)assert.match(description,/Guard tower shot .*Save ~800 HP/)
      const {down,up}=await skillGesture(p,button,touch)
      await down()
      const hint=inspect?'#skillTip:visible':'#status span'
      await p.waitForSelector(hint+':has-text("'+label+'")')
      if(!inspect)await p.waitForFunction(()=>{
        const b=document.querySelector('#status span').getBoundingClientRect(),r=window.alertBox
        return r&&(r.top>b.bottom||r.bottom<b.top||r.left>b.right||r.right<b.left)
      })
      if(process.env.CAPTURE)await p.screenshot({path:'.work/winds-'+width+'.jpg'})
      const box=await p.locator(hint).boundingBox()
      assert.ok(box.x>=0&&box.x+box.width<=width,JSON.stringify(box))
      if(id===169||id===112){
        const wait=await button.getAttribute('data-block')
        assert.equal(await p.evaluate(()=>window.alertText),(id===169?'Arrow':'Cannon')+' · '+wait)
      }
      await up()
      if(inspect){
        assert.ok(await p.evaluate(()=>!me.winds))
        await press('.spell.s1')
      }
      await p.waitForSelector('.spell.s1.cool:not([data-block])')
      assert.ok(await p.evaluate(()=>me.winds>game.time))
      await p.evaluate(()=>step(28))
      const state=await p.evaluate(()=>({hp:me.hp,stun:me.stun}))
      assert.equal(state.stun,0)
      const expected=Number(description.match(/Still lose ~(\d+)/)?.[1]??0)
      assert.equal(Math.round(2200-state.hp),expected)
      assert.deepEqual(errors,[])
      console.log(width,height,description,'forecast and live protection passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
