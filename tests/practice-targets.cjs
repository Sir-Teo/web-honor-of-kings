const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[844,390],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(16000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async tag=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/targets-'+tag+width+'.jpg'})
        assert.ok(await p.evaluate(()=>{
          const d=document.querySelector('dialog[open]')
          return !d||d.scrollWidth<=d.clientWidth+1
        }),tag+' fits '+width)
      }
      if(width===320)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      if(!touch)await p.addInitScript(()=>{
        localStorage.setItem('hok.preferences',JSON.stringify({keyboard:'azerty'}))
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsSkills]')
      await press('[name=groupAim]')
      await press('.settings .gold')
      await press('#solo')
      await press('.roster button:has-text("Wang Zhaojun")')
      await press('#practice')
      await press('.opponents [value="166"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>.1)
      await p.evaluate(()=>window.original=game.player)
      const panel=async()=>{
        if(touch)await press('#training')
        else await p.keyboard.press('7')
        await p.waitForSelector('.practiceCommands:visible')
      }
      const targets=async()=>{
        if(touch)await press('[data-targets]')
        else await p.keyboard.press('t')
        await p.waitForSelector('.targetPractice')
      }
      const place=async(key,n,hotkey)=>{
        const time=await p.evaluate(()=>game.time)
        if(!touch&&hotkey==='2'){
          // An unshifted French number key produces a letter on the event.
          await p.locator('.targetPractice').dispatchEvent('keydown',{key:'é',code:'Digit2'})
        }else if(!touch&&hotkey)await p.keyboard.press(hotkey)
        else await press('[data-formation='+key+']')
        await p.waitForFunction(([t,n])=>game.heroes.length===n&&game.time>t+.12,[time,n])
        assert.ok(await p.evaluate(()=>game.player===original))
      }
      await panel()
      await capture('panel')
      await targets()
      assert.ok(await p.isDisabled('[data-formation=clear]'))
      await capture('picker')
      await place('triangle',4,'2')
      await capture('field')
      await press('.spell.s1')
      await p.waitForFunction(()=>game.practice.combo?.targets.size===3)
      await p.waitForFunction(()=>game.time>game.practice.combo.end+2.6)
      await panel()
      await press('#damageToggle')
      await press('#targetDamage')
      await capture('damage')
      assert.ok(await p.locator('#damageStats').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.practicePanel footer').getBoundingClientRect().top+1))
      for(const name of ['Arthur','Hou Yi','Angela'])assert.ok((await p.innerText('#damageStats')).includes(name))
      await press('#actionDamage')
      assert.match(await p.innerText('#damageStats'),/3 hits/)
      await press('#damageToggle')
      await press('#changeEnemy')
      assert.equal(await p.locator('.opponents button').count(),19)
      await press('.practicePicker footer button:first-of-type')
      await targets()
      await place('line',4,'3')
      await panel()
      await targets()
      await place('pair',3,'1')
      await panel()
      await targets()
      await place('clear',2)
      assert.ok(await p.evaluate(()=>game.practice.combo.targets.size===3&&game.player.damage>0))
      await panel()
      await targets()
      await press('#targetBack')
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Practice targets',width,height,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
