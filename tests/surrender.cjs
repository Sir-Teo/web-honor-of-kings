const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[844,390],[320,568]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=sel=>touch?p.tap(sel):p.click(sel)
      const settings=async()=>{
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await settings()
      assert.ok(await p.isDisabled('#startVote'))
      await p.evaluate(()=>game.time=360)
      await press('#resume')
      await settings()
      await press('#startVote')
      assert.ok(await p.locator('.liveSettings').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/voteSettings'+width+'.jpg'})
      await press('#cancelVote')
      assert.ok(await p.evaluate(()=>!game.vote))
      await press('#startVote')
      await press('#startVote')
      await p.waitForSelector('#vote')
      await p.evaluate(()=>game.time=game.vote.start+2)
      await p.waitForSelector('#vote i:nth-child(2):not(:empty)')
      assert.deepEqual(await p.evaluate(()=>{
        const v=document.querySelector('#vote').getBoundingClientRect()
        return ['#allies','#score','#status','#quick','#pause'].filter(id=>{
          const r=document.querySelector(id).getBoundingClientRect()
          return r.width&&r.right>v.left&&r.left<v.right&&r.top<v.bottom&&r.bottom>v.top
        })
      }),[])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vote'+width+'.jpg'})
      await p.evaluate(()=>game.time=game.vote.start+4)
      await p.waitForSelector('#vote:has-text("Vote failed")')
      await settings()
      assert.ok(await p.isDisabled('#startVote'))
      await p.evaluate(()=>{game.time=game.voteReady;game.score=[1,16]})
      await press('#resume')
      await p.waitForSelector('#vote',{state:'hidden'})
      await settings()
      await press('#startVote')
      await press('#startVote')
      await p.evaluate(()=>game.time=game.vote.start+6)
      await p.waitForSelector('#lobby')
      assert.match(await p.innerText('.results header'),/Surrender/)
      await press('[data-panel="2"]')
      assert.match(await p.innerText('.timeline'),/Surrender/)
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.history.v1')).length),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'Surrender lock, cancel, refusal, retry, defeat and history OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
