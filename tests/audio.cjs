const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    const page=await browser.newPage({hasTouch:true})
    page.setDefaultTimeout(6500)
    await page.addInitScript(()=>{
      window.played=[];window.stopped=0;window.panners=[]
      const create=AudioContext.prototype.createStereoPanner
      AudioContext.prototype.createStereoPanner=function(){
        const node=create.call(this)
        panners.push(node)
        return node
      }
      const p=AudioBufferSourceNode.prototype,start=p.start,stop=p.stop
      p.start=function(...args){window.played.push(this.buffer.duration);return start.apply(this,args)}
      p.stop=function(...args){window.stopped++;return stop.apply(this,args)}
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.waitForFunction(()=>played.length>0)
    const takes=await page.evaluate(async()=>{
      const {sound}=await import('./audio.js')
      const buffers=[]
      for(let i=0;i<4;i++){
        const first=sound('537-attack'),repeat=sound('537-attack')
        if(await repeat)throw Error('Repeated cue escaped throttle')
        buffers.push((await first).buffer)
        await new Promise(resolve=>setTimeout(resolve,140))
      }
      return [new Set(buffers).size,buffers[0]===buffers[3]]
    })
    assert.deepEqual(takes,[3,true])
    await page.tap('.back')
    await page.waitForFunction(()=>stopped>0)
    await page.tap('#settings')
    await page.uncheck('[name=sound]')
    await page.tap('.settings .gold')
    await page.reload()
    await page.tap('#play')
    await page.locator('.roster button').nth(1).tap()
    await page.waitForSelector('.stage canvas')
    assert.deepEqual(await page.evaluate(()=>played),[])
    await page.tap('.back')
    await page.tap('#settings')
    assert.equal(await page.isChecked('[name=sound]'),false)
    await page.check('[name=sound]')
    await page.tap('.settings .gold')
    await page.tap('#play')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        this.bot=()=>{}
        tick.call(this,dt)
      }
    })
    await page.tap('.confirm button')
    await page.waitForSelector('#score b')
    await page.waitForFunction(()=>window.game?.audioView)
    await page.waitForFunction(()=>played.some(d=>Math.abs(d-44095/24000)<.001))
    assert.equal(await page.evaluate(()=>played.filter(d=>Math.abs(d-44095/24000)<.001).length),1)
    await page.evaluate(()=>{
      const ally=game.heroes[1]
      game.input.camera={x:50,y:50}
      Object.assign(ally,{x:43,y:50})
    })
    await page.waitForFunction(()=>game.audioView.x===50)
    await page.evaluate(()=>game.cue(game.heroes[1],'538-cut'))
    await page.waitForFunction(()=>panners.some(node=>node.pan.value<-.25))
    await page.evaluate(()=>{
      game.heroes[1].x=57
      game.cue(game.heroes[1],'538-return')
    })
    await page.waitForFunction(()=>panners.some(node=>node.pan.value>.25))
    await page.evaluate(()=>game.input.camera=null)
    await page.tap('.spell.s0')
    await page.waitForFunction(()=>played.some(d=>Math.abs(d-44513/24000)<.001))
    const bonus=page.waitForResponse(r=>r.url().endsWith('/audio/kill-bonus.wav'))
    await page.evaluate(()=>{
      played.length=0
      game.hurt(game.player,game.heroes[5],1e6)
    })
    assert.ok((await bonus).ok())
    await page.waitForFunction(()=>played.some(d=>Math.abs(d-62624/24000)<.001))
    const before=await page.evaluate(()=>stopped)
    await page.tap('#pause')
    assert.ok(await page.evaluate(()=>stopped)>before)
    console.log('Playback, stop, saved mute, Angela skill and First Blood bonus audio OK')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
