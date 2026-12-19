const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=sel=>touch?p.tap(sel):p.click(sel)
      await p.goto(url)
      const roster=await p.evaluate(async()=>{
        const {heroes}=await import('./heroes.js')
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
        // Inspect both cards just before the battlefield replaces the loading screen.
        const remove=Element.prototype.remove
        Element.prototype.remove=function(){
          if(this.matches('.loading'))window.cards=[...this.querySelectorAll('.heroProgress')].map(b=>
            [b.parentNode.dataset.team,b.parentNode.dataset.hero,b.getAttribute('aria-valuenow')])
          return remove.call(this)
        }
        return heroes.map(h=>h.id)
      })
      await press('#heroes')
      for(let i=[1280,320,740].indexOf(width);i<roster.length;i+=3){
        const id=String(roster[i])
        await press('.roster button:nth-child('+(i+1)+')')
        await press('#practice')
        await press('.opponents [value="'+id+'"]')
        assert.match(await p.textContent('.opponentName'),/Mirror/)
        assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1))
        if(process.env.CAPTURE&&i<3)await p.screenshot({path:'.work/mirror-'+width+'.jpg'})
        await press('.practicePicker .gold')
        await p.waitForFunction(id=>String(window.game?.player.hero.id)===id&&game.time>.15,id)
        assert.deepEqual(await p.evaluate(()=>cards),[['0',id,'100'],['1',id,'100']])
        await p.evaluate(()=>{
          const [a,b]=game.heroes
          game.cast(a,a.hero.id===110?1:0)
          game.cast(b,b.hero.id===110?1:0)
          window.started=game.time
        })
        await p.waitForFunction(()=>game.time>started+.4)
        await press('#training')
        assert.match(await p.textContent('.trainees section:first-child b'),/^You · /)
        assert.match(await p.textContent('.trainees section:last-child b'),/^Enemy · /)
        await press('.trainees section:last-child [data-action=guard]')
        assert.deepEqual(await p.evaluate(()=>game.heroes.map(u=>game.practice.guard.has(u))),[false,true])
        await press('#leave')
        await p.waitForSelector('#practice')
        assert.deepEqual(errors,[])
        console.log(width,height,'Mirror',id,'OK')
      }
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
