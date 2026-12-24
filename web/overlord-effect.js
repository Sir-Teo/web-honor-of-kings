import {animate,bodyFactory,motion} from './models.js'

// Only one Shadow Overlord can be claimed during a summon window.
export function overlordEffect(scene,game,point=u=>u){
  let nextLoad=0,create,clip,body
  return (hidden,visible,reduced)=>{
    const t=game.time
    // Practice can grant the summon at any match time.
    const windowOpen=t>=570&&t<1260
    if(!create&&!windowOpen&&!game.practice)return
    const carrier=game.heroes.find(h=>h.summonUntil>t)
    if(!create){
      if(t>=nextLoad&&(windowOpen||carrier)){
        nextLoad=Infinity
        Promise.all([bodyFactory('overlord-buff'),motion('overlord-buff','rise')])
          .then(assets=>{[create,clip]=assets;game.onReplayAsset?.()})
          .catch(()=>{nextLoad=game.time+10})
      }
      return
    }
    if(!carrier||hidden.has(carrier)||!visible(carrier)){
      if(body)body.visible=false
      return
    }
    // Instantiate on a live render, so leaving during the fetch cannot
    // attach an orphan skeleton to a disposed scene.
    if(!body){
      body=create()
      body.name='Shadow Overlord summon'
      body.scale.set(-.87,.87,.87)
      scene.add(body)
    }
    body.visible=true
    const {x,y}=point(carrier)
    body.position.set(x,.1,y)
    animate(body,clip,reduced?0:t-carrier.summonAt)
  }
}
