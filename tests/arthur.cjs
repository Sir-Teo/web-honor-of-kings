const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const hasTouch of [true,false]){
      const p=await browser.newPage({hasTouch,viewport:hasTouch?{width:844,height:390}:{width:1280,height:720}})
      const errors=[],files=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url());else files.add(r.url().split('/').pop())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:first-child')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            Object.assign(this.heroes[5],{x:56,y:50,shield:0})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.ok(files.has('166-spell1_run.json')&&files.has('166-spell2_idle.json'))
      await cast(0)
      await p.waitForFunction(()=>g.player.charge>g.time&&g.player.busy<g.time&&actor.last==="Spell1_Idle")
      if(hasTouch)await p.tap('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>g.heroes[5].holyMark?.owner===g.player)
      await cast(1)
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Whirl'))
      await p.waitForFunction(()=>g.player.busy<g.time)
      if(!hasTouch){
        await p.keyboard.down('r')
        await p.waitForFunction(()=>g.input.preview&&g.input.shape.kind==='area')
        await p.keyboard.up('r')
      }else await cast(2)
      await p.waitForFunction(()=>g.fx.some(f=>f.kind==='seal'))
      assert.deepEqual(errors,[])
      console.log(hasTouch?'Touch':'Keyboard','Arthur charge, mark, orbit and seal OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
