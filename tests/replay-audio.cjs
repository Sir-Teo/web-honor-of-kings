const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const manifest=require('../web/assets/audio/sources.json')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:740,height:320},hasTouch:true})
    const errors=[]
    p.setDefaultTimeout(12000)
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.addInitScript(()=>{
      window.heard=[]
      const proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop
      const connect=AudioNode.prototype.connect,destinations=new WeakMap()
      AudioNode.prototype.connect=function(target,...args){
        destinations.set(this,target)
        return connect.call(this,target,...args)
      }
      proto.start=function(when,offset,...args){
        const gain=destinations.get(this),pan=destinations.get(gain)?.pan
        heard.push({node:this,seconds:this.buffer.duration,offset,pan:pan?.value||0,rate:this.playbackRate.value})
        return start.call(this,when,offset,...args)
      }
      proto.stop=function(...args){
        const item=heard.find(s=>s.node===this)
        if(item)item.stopped=true
        return stop.apply(this,args)
      }
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
      const {beginRecording,captureFrame}=await import('./map-recording.js')
      const {recordMatch}=await import('./history.js')
      const game=new Match(heroes.find(h=>h.id===538))
      Object.assign(game.player,{x:50,y:50})
      Object.assign(game.heroes[1],{x:43,y:50})
      Object.assign(game.heroes[5],{x:80,y:10})
      beginRecording(game)
      game.time=.05
      game.cue(game.heroes[1],'tower-generate-blue')
      game.cue(game.heroes[5],'538-2')
      game.recordVoice(game.player,'q')
      captureFrame(game)
      game.time=3
      game.player.recall=10
      captureFrame(game)
      game.time=10
      game.player.recall=0
      game.cue(game.player,'crimson-dead')
      captureFrame(game)
      game.time=17
      game.winner=0
      recordMatch(game)
    })
    await p.tap('#history')
    await p.tap('.matchRow')
    await p.tap('[data-panel="5"]')
    await p.tap('.trackView')
    await p.waitForSelector('.trackAudio[aria-pressed="true"]')
    const duration=key=>manifest[key].samples/24000
    const count=key=>p.evaluate(t=>heard.filter(h=>Math.abs(h.seconds-t)<.001).length,duration(key))
    const played=async(key,n=1)=>{
      const handle=await p.waitForFunction(([t,n])=>heard.filter(h=>Math.abs(h.seconds-t)<.001)[n-1],[duration(key),n])
      return handle.evaluate(({node,...info})=>info)
    }
    const seek=t=>p.locator('.trackTools input').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
    const speed=v=>p.selectOption('.trackTools select:first-of-type',String(v))
    const shot=async name=>{
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'sound-'+name+'.jpg'})
    }
    assert.equal(await count('tower-generate-blue'),0)
    await p.tap('.trackPlay')
    assert.ok((await played('tower-generate-blue')).pan<-.25)
    assert.equal((await played('voice-538-q')).pan,0)
    assert.equal(await count('538-2'),0)
    await p.tap('[data-track="5"]')
    assert.equal((await played('538-2')).pan,0)
    assert.equal((await played('tower-generate-blue')).stopped,true)
    await p.tap('.trackAudio')
    assert.equal((await played('538-2')).stopped,true)
    assert.equal(await p.getAttribute('.trackAudio','aria-pressed'),'false')
    await seek(4)
    await p.tap('[data-track="0"]')
    await shot('muted')
    await p.keyboard.press('m')
    await speed(.5)
    await p.tap('.trackPlay')
    const recall=await played('recall')
    assert.equal(recall.rate,.5)
    assert.ok(recall.offset>=1&&recall.offset<2,recall.offset)
    await p.tap('.trackPlay')
    assert.equal((await played('recall')).stopped,true)
    await speed(2)
    await p.tap('.trackPlay')
    assert.equal((await played('recall',2)).rate,2)
    await speed(4)
    assert.equal((await played('recall',2)).stopped,true)
    assert.ok(await p.isDisabled('.trackAudio'))
    await seek(4)
    await speed(1)
    await p.tap('.trackPlay')
    await played('recall',3)
    await p.tap('.trackView')
    assert.equal((await played('recall',3)).stopped,true)
    await seek(10)
    await p.tap('.trackView')
    await shot('ready')
    let release
    const pending=new Promise(resolve=>{release=resolve})
    const request=p.waitForRequest('**/audio/crimson-dead.wav')
    await p.route('**/audio/crimson-dead.wav',async route=>{
      await pending
      await route.continue()
    })
    await p.tap('.trackPlay')
    await request
    await p.tap('[data-panel="0"]')
    const downloaded=p.waitForResponse('**/audio/crimson-dead.wav')
    release()
    await downloaded
    await p.waitForTimeout(350)
    assert.equal(await count('crimson-dead'),0)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
