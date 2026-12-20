const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'no-preference'})
    const errors=[]
    p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const count=await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
      const {heroes}=await import('./heroes.js')
      const {replayStage}=await import('./replay-stage.js')
      const seen=new Set(),spells=new Set()
      for(let i=0;i<3;i++){
        const pool=[...heroes].sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id)))
        const game=new Match(pool[0],{},null,pool)
        game.heroes.forEach(u=>seen.add(u.hero.id))
        game.order({x:50,y:50})
        beginRecording(game)
        for(let j=0;j<30*300&&game.winner==null;j++){
          game.tick(1/30)
          captureFrame(game)
        }
        const track=structuredClone(finishRecording(game).field)
        const root=document.createElement('div')
        root.style.cssText='position:fixed;inset:0'
        document.body.append(root)
        const stage=await replayStage(root,game,track,()=>{})
        const tracks=track.actors.filter(a=>a.kind==='hero')
        for(const path of track.spells){
          if(spells.has(path.key))continue
          const index=tracks.indexOf(track.actors[path.from])
          if(index<0)throw Error('Unresolved caster for '+path.key)
          spells.add(path.key)
          stage.draw((path.at+(path.until??game.time))/2,index)
          stage.draw(Math.max(0,path.at-.05),index)
          stage.draw(path.at,index)
        }
        for(const [index,actor] of tracks.entries()){
          const actions=actor.changes.action,names=new Set()
          for(let j=actions.length-2;j>=0;j-=2){
            const name=actions[j+1]
            if(!name||names.has(name))continue
            names.add(name)
            try{stage.draw(Math.min(game.time,actions[j]+.14),index)}
            catch(e){throw Error('hero '+game.heroes[index].hero.id+' '+name+' '+e.stack)}
          }
          stage.draw(game.time,index)
          stage.draw(0,index)
        }
        stage.dispose()
        root.remove()
      }
      return {heroes:seen.size,spells:Array.from(spells)}
    })
    assert.equal(count.heroes,21)
    assert.ok(count.spells.length)
    console.log(count.spells.join(', '))
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
