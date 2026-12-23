const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
    const requests=[],errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url().endsWith('/combat/166.wav'))requests.push(r.url())})
    await page.addInitScript(()=>{
      window.notes=[]
      const source=AudioBufferSourceNode.prototype,start=source.start
      source.start=function(when,offset,duration){
        if(duration!=null)notes.push({offset,duration,rate:this.playbackRate.value,buffer:this.buffer})
        return start.apply(this,arguments)
      }
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.tap('.roster button:has-text("Arthur")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.game){
          window.game=this
          this.bot=this.defend=()=>{}
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
          Object.assign(this.heroes[5],{x:52,y:50,hp:50000,max:50000})
        }
        tick.call(this,dt)
      }
    })
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.game?.time>1)
    await page.evaluate(()=>{
      notes.length=0
      game.attack(game.player,game.heroes[5])
    })
    await page.waitForFunction(()=>notes.length>=2)
    const result=await page.evaluate(async()=>{
      const {playClip,stopSounds}=await import('./audio.js')
      const {clips}=await import('./sound-clips.js')
      stopSounds()
      const [swing,hit]=notes
      const key='166-hit-alt2',duration=clips[key][2]/24000
      const seek=await playClip(key,.35,undefined,.125,false,0,2)
      const beyond=await playClip(key,.35,undefined,duration,false,0,2)
      const close=(a,b)=>Math.abs(a-b)<.00001
      // Live starts compensate for decode and event-loop delay. The end
      // stays fixed even when playback starts partway through the slice.
      const within=(note,k,t)=>{
        const [,start,count]=clips[k],elapsed=note.offset-start/24000
        return (t==null?elapsed>=0&&elapsed<count/24000:close(elapsed,t))&&close(note.duration,count/24000-elapsed)
      }
      const checks={
        swing:within(swing,'166-attack'),hit:within(hit,'166-hit'),
        seek:within(notes[2],key,.125)&&notes[2].rate===2,
        shared:seek.buffer===swing.buffer&&swing.buffer===hit.buffer,
        end:!beyond&&notes.length===3
      }
      stopSounds()
      return checks
    })
    assert.deepEqual(result,{swing:true,hit:true,seek:true,shared:true,end:true})
    assert.equal(requests.length,1)
    assert.deepEqual(errors,[])
    console.log('One download and decode, separate swing and impact, bounded 2x replay seek OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
