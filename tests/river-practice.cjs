const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const training=()=>touch?press('#training'):key('7')
      const bosses=()=>touch?press('[data-river]'):key('r')
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/river-'+name+width+'.jpg'})
      }
      const inspect=async name=>{
        await p.waitForFunction(()=>[...document.querySelectorAll('.riverPractice img')].every(img=>img.naturalWidth))
        await capture(name)
        const fit=await p.locator('dialog[open]').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
        assert.ok(fit.every(n=>n<2),width+' '+name+' overflow '+fit)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('#practice')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(game,1/30)}
          advance(5)
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>0)
      await training()
      await capture('panel')
      await bosses()
      await p.waitForSelector('.riverPractice')
      if(touch){
        await press('[data-stage="1"]')
        await press('[data-site="1"]')
      }else{
        await key('2')
        await key('ArrowRight')
      }
      await inspect('shadow')
      assert.match(await p.innerText('.campInfo'),/Dark Tyrant/)
      if(touch)await press('[data-back]')
      else await key('Escape')
      assert.equal(await p.evaluate(()=>!!game.practice.river),false)
      await bosses()
      await press('[data-stage="1"]')
      await press('[data-pit="1"]')
      await press('[data-special]')
      await p.evaluate(()=>advance(32))
      assert.equal(await p.evaluate(()=>game.bosses[1].impact.count),6)
      await training()
      await bosses()
      if(touch)await press('[data-stage="2"]')
      else await key('3')
      await inspect('tempest')
      assert.ok(await p.isHidden('[data-special]'))
      if(touch)await press('[data-fight]')
      else await key('Enter')
      await p.evaluate(()=>advance(6))
      assert.ok(await p.evaluate(()=>game.storm.hp===50000&&game.storm.pitIndex===1&&game.player.x>game.storm.x))
      await capture('fight')
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.innerText('.river-report'),/Tempest Dragon/)
      assert.match(await p.innerText('.river-clock'),/River stage fixed/)
      await press('#resume')
      await training()
      await bosses()
      await press('[data-clock]')
      await p.evaluate(()=>advance(1))
      assert.ok(await p.evaluate(()=>!game.practice.river&&!game.storm.hp&&game.bosses.every(b=>!b.hp&&b.deadUntil===240)))
      await training()
      await press('[data-jungle]')
      await press('[data-refresh]')
      assert.ok(await p.evaluate(()=>game.camps.every(c=>c.hp&&c.hp===c.max)&&game.player.x>66))
      assert.deepEqual(errors,[])
      console.log(width,height,'River preview, attacks, dragon, timing and camp refresh OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
