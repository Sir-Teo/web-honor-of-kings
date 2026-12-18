const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const hasTouch of [false,true]){
      const p=await browser.newPage({viewport:hasTouch?{width:740,height:320}:{width:1280,height:720},hasTouch})
      p.setDefaultTimeout(7000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.wave=Infinity
            this.bot=()=>{};this.defend=()=>{}
            const tower=this.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
            const pos={x:tower.x-1,y:tower.y}
            Object.assign(this.player,pos)
            Object.assign(this.heroes[5],pos)
            this.add(1,'minion',pos,500,40,2)
            this.add(1,'minion',pos,100,40,2)
            window.targets=[]
            this.attack=(u,v)=>{if(u===this.player)targets.push([v?.kind,v?.max])}
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      for(const [selector,key,kind] of [['#lastHit','z','minion'],['#attackTower','c','tower'],['#attack',' ','hero']]){
        await p.evaluate(()=>targets.length=0)
        if(hasTouch)await press(selector)
        else await p.keyboard.press(key)
        await p.waitForFunction(()=>targets.length)
        const chosen=await p.evaluate(()=>targets.slice())
        assert.ok(chosen.every(([type])=>type===kind),JSON.stringify(chosen))
        if(kind==='minion')assert.equal(chosen[0][1],100)
      }
      await p.reload()
      await press('#settings')
      await press('[name=advanced]')
      await press('form button.gold')
      await p.reload()
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.equal(await p.locator('.aux').count(),0)
      console.log(hasTouch?'Touch':'Keyboard','target routing and saved simple controls OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
