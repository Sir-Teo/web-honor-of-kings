import {animate,bodyFactory,motion} from './models.js'

// Only one Shadow Overlord can be claimed during a summon window.
export function overlordEffect(scene,game,point=u=>u){
  let nextLoad=570,create,clip,body
  return (hidden,visible,reduced)=>{
    const t=game.time
    if(!create){
      if(t>=nextLoad&&t<1260){
        nextLoad=Infinity
        Promise.all([bodyFactory('overlord-buff'),motion('overlord-buff','rise')])
          .then(assets=>{[create,clip]=assets})
          .catch(()=>{nextLoad=game.time+10})
      }
      return
    }
    const carrier=game.heroes.find(h=>h.summonUntil>t)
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
