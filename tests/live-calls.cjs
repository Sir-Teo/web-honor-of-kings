const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sounds=require('../web/assets/audio/sources.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>touch?p.tap(sel):p.click(sel)
      const heard=key=>p.waitForFunction(n=>cues.some(c=>Math.abs(c-n)<3),sounds[key].samples)
      await p.addInitScript(()=>{
        window.cues=[]
        const proto=AudioBufferSourceNode.prototype,play=proto.start
        proto.start=function(...args){
          cues.push(Math.round(this.buffer.duration*24000))
          return play.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.time=60
            window.tower=tier=>game.defenses.find(d=>d.team===0&&d.lane===1&&d.tier===tier)
          }
          this.time+=dt*.1
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      if(touch){
        await press('#expandMap')
        await press('[data-call=attack]')
        await press('#signalMap canvas')
      }else{
        await p.mouse.move(width*.6,height*.5)
        await p.keyboard.press('j')
      }
      await heard('announcer-attack')
      await p.evaluate(()=>{game.time+=2;game.hurt(game.heroes[5],tower(3),100)})
      await heard('announcer-tower')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/call'+width+'.jpg'})
      await p.evaluate(()=>{
        tower(3).hp=tower(2).hp=0
        game.hurt(game.heroes[5],tower(1),100)
      })
      await heard('announcer-high-ground')
      await p.evaluate(()=>{tower(1).hp=0;game.hurt(game.heroes[5],game.bases[0],100)})
      await heard('announcer-crystal')
      for(const key of ['attack','tower','high-ground','crystal']){
        const count=await p.evaluate(n=>cues.filter(c=>Math.abs(c-n)<3).length,sounds['announcer-'+key].samples)
        assert.equal(count,1,key)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'command, tower, high ground and crystal played once')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
