const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const manifest=require('../web/assets/audio/sources.json')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[],requests=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>{if(r.url().includes('/audio/'))requests.push(r.url().split('/').at(-1))})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.addInitScript(()=>{
        window.played=[]
        const proto=AudioBufferSourceNode.prototype,start=proto.start
        proto.start=function(...args){played.push(this.buffer.duration);return start.apply(this,args)}
      })
      const heard=key=>p.waitForFunction(seconds=>played.some(d=>Math.abs(d-seconds)<.005),manifest[key].samples/24000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const suffix of ['','-alt2','-alt3','']){
        for(const [id,name] of [[105,'Lian Po'],[169,'Hou Yi'],[142,'Angela']]){
          await p.evaluate(()=>played.length=0)
          await press('.roster button:has-text("'+name+'")')
          await heard('voice-'+id+'-select'+suffix)
        }
      }
      await press('.roster button:has-text("Garuda")')
      await press('.confirm button')
      await heard('voice-110-start')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=voices]')
      assert.equal(await p.isChecked('[name=sound]'),true)
      await press('#resume')
      await p.reload()
      await press('#settings')
      assert.equal(await p.isChecked('[name=voices]'),false)
      await press('.settings .gold')
      requests.length=0
      await press('#play')
      await press('.roster button:has-text("Lian Po")')
      await heard('105-select')
      assert.ok(requests.includes('105-select.wav'))
      assert.ok(!requests.some(k=>k.startsWith('voice-')))
      assert.deepEqual(errors,[])
      console.log(width,height,'Showcase and match voice playback, saved independent mute OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
