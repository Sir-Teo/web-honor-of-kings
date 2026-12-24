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
        if(process.env.CAPTURE)await p.screenshot({path:'.work/contacts-'+tag+width+'.jpg'})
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
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')

      await press('#solo')
      await press('.roster button:has-text("Angela")')
      await press('#practice')
      await press('.opponents [value="152"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>.1)
      const panel=async()=>{
        if(touch)await press('#training')
        else await p.keyboard.press('7')
        await press('#damageToggle')
      }
      await p.evaluate(()=>{
        const p=game.player,v=game.heroes[1]
        v.shield=550
        game.hurt(p,v,150,false,true,false,'Execute')
      })
      await panel()
      assert.ok(await p.isDisabled('#actionDamage'))
      assert.ok(await p.isEnabled('#recentHits'))
      assert.ok(await p.isEnabled('[data-action=resetDamage]'))
      await press('#recentHits')
      const history='.practiceHits'
      const rows=p.locator(history+' tbody tr')
      assert.equal(await rows.count(),1)
      assert.match(await rows.first().innerText(),/Frozen Heart/)
      await press('[data-hits=taken]')
      assert.match(await rows.first().innerText(),/No hits/)
      await press('#backDamage')
      await press('[data-action=resetDamage]')
      assert.ok(await p.isDisabled('#recentHits'))
      await press('#resume')
      await p.evaluate(()=>{
        const p=game.player,v=game.heroes[1]
        p.shield=400
        for(let i=0;i<15;i++)game.hurt(v,p,10,false,true)
        game.hurt(v,p,400,false,true,false,v.hero.skills[0][0])
        v.invulnerable=game.time+2
        v.moonUntil=v.invulnerable
        game.hurt(p,v,400,true,false,false,p.hero.skills[0][0])
        v.invulnerable=v.moonUntil=0
        Object.assign(v,{stormShield:75,stormUntil:game.time+8,shield:200})
        game.hurt(p,v,600,true,false,false,p.hero.skills[2][0],true)
        v.stormUntil=0
      })
      await panel()
      await press('#recentHits')
      await capture('all')
      assert.equal(await rows.count(),18)
      assert.match(await rows.first().innerText(),/Tempest Dragon/)
      assert.match(await rows.first().innerText(),/Crit/)
      assert.match(await rows.nth(1).innerText(),/Blocked/)
      assert.match(await p.innerText(history+' output'),/675 absorbed/)
      assert.ok(await p.evaluate(()=>{
        const d=document.querySelector('.practiceHits').closest('dialog')
        const timeline=document.querySelector('.practiceTimeline')
        return d.scrollHeight<=d.clientHeight+1&&timeline.scrollHeight>timeline.clientHeight&&timeline.scrollWidth<=timeline.clientWidth+1
      }),'panel fits '+width)
      await p.locator('.practiceTimeline').evaluate(el=>el.scrollTop=el.scrollHeight)
      await press('[data-hits=dealt]')
      assert.equal(await rows.count(),2)
      assert.equal(await p.locator('.practiceTimeline').evaluate(el=>el.scrollTop),0)
      await capture('dealt')
      await press('[data-hits=taken]')
      assert.equal(await rows.count(),16)
      await press('#backDamage')
      assert.equal(await p.locator('#recentHits:focus').count(),1)
      assert.ok(await p.isVisible('#actionDamage'))
      await press('[data-action=resetDamage]')
      assert.ok(await p.evaluate(()=>!game.practice.recentHits.length&&game.player.damage>0))
      assert.deepEqual(errors,[])
      console.log('Recent practice hits',width,height,'passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
