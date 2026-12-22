const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const {heart}=require('../web/assets/daji.json')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('const skillScene=renderer?scene:new T.Scene()',
        'const skillScene=window.effects=renderer?scene:new T.Scene()')
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const time=await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
      const {heroes}=await import('./heroes.js')
      const {replayStage}=await import('./replay-stage.js')
      const hero=id=>heroes.find(h=>h.id===id)
      const game=new Match(hero(110),{},null,[hero(109),...heroes.filter(h=>h.id!==109)])
      game.bot=game.defend=()=>{}
      game.wave=Infinity
      const foe=game.heroes.find(h=>h.hero.id===109)
      Object.assign(game.player,{x:47,y:50,ranks:[1,1,1]})
      Object.assign(foe,{x:53,y:50,ranks:[1,1,1]})
      game.time=30
      beginRecording(game)
      if(!game.cast(game.player,2,{x:1,y:0}))throw Error('Volley failed')
      let t
      for(let i=0;i<65;i++){
        // The first dart leaves after 0.86 s. Start Heartbreaker 0.4 s
        // later so its fifth heart launches while that dart is in flight.
        if(i===12&&!game.cast(foe,2,{x:-1,y:0}))throw Error('Heartbreaker failed')
        game.tick(1/30)
        captureFrame(game)
        if(game.feathers.length&&game.dajiShots.length===5)t=game.time
      }
      const track=structuredClone(finishRecording(game).field)
      const root=document.createElement('div')
      root.className='trackField'
      root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
      document.body.append(root)
      window.stage=await replayStage(root,game,track,()=>{})
      return t
    })
    assert.ok(time>30)
    const sample=t=>p.evaluate(({t,heart})=>{
      stage.draw(t,0)
      const arrows=effects.getObjectByName('guangjian_01')
      const darts=arrows?.visible?arrows.geometry.drawRange.count/6:0
      const hearts=effects.children.filter(m=>m.visible&&m.name===heart)
        .map(m=>m.position.toArray())
      return {darts,hearts}
    },{t,heart:heart.name})
    const frame=await sample(time)
    assert.ok(frame.darts>0&&frame.hearts.length===5,JSON.stringify(frame))
    assert.ok(frame.hearts.flat().every(Number.isFinite))
    if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'volley.jpg'})
    assert.equal((await sample(time+1/30)).hearts.length,4)
    assert.equal((await sample(time+.5)).hearts.length,0)
    assert.deepEqual(await sample(30),{darts:0,hearts:[]})
    assert.deepEqual(await sample(time),frame)
    await p.evaluate(()=>stage.dispose())
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
