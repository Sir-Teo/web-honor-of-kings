import {recallDuration,recallProgress} from './recall.js'
import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'

function transform(object,node){
  object.position.fromArray(node.position)
  object.quaternion.fromArray(node.rotation)
  object.scale.fromArray(node.scale)
}

// Share the two geometries but give simultaneous channels independent UV offsets.
export async function recallEffects(scene,game){
  const [{models,effects},column,lift,circle]=await Promise.all([
    fetch('assets/recall.json').then(r=>r.json()),
    ...['recall-column','recall-lift','map-recall'].map(key=>new T.TextureLoader().loadAsync('assets/'+key+'.png'))
  ])
  circle.colorSpace=T.SRGBColorSpace
  const floor=new T.PlaneGeometry(5.2,5.2)
  floor.rotateX(-Math.PI/2)
  const geometry={}
  for(const [key,data] of Object.entries(models)){
    const g=geometry[key]=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
    g.setIndex(data.index)
  }
  function make(name){
    const {root,parts,rate}=effects[name]
    const group=new T.Group()
    group.name='Recall '+name
    transform(group,root)
    const layers=Object.entries(parts).map(([key,node])=>{
      const map=key==='column'?column:lift.clone()
      if(key==='lift')map.wrapS=T.RepeatWrapping
      const material=new T.MeshBasicMaterial({[key==='column'?'alphaMap':'map']:map,side:T.DoubleSide,transparent:true,
        depthWrite:false,blending:T.AdditiveBlending})
      const mesh=new T.Mesh(geometry[key],material)
      transform(mesh,node)
      group.add(mesh)
      return {material,frames:node.frames}
    })
    const ring=new T.Mesh(floor,new T.MeshBasicMaterial({map:circle,transparent:true,depthWrite:false}))
    ring.name='Recall ring'
    ring.position.y=-root.position[1]/root.scale[1]+.045
    ring.scale.set(1/root.scale[0],1,1/root.scale[2])
    group.add(ring)
    scene.add(group)
    return {group,play(point,seconds){
      group.visible=true
      group.position.set(point.x,root.position[1],point.y)
      ring.rotation.y=-seconds*2.4
      ring.material.opacity=name==='channel'?1:1-seconds
      const frame=seconds*rate
      for(const {material,frames} of layers){
        const index=Math.min(frames.length-1,Math.floor(frame))
        const [r,g,b,a,v]=frames[index]
        material.color.setRGB(r,g,b)
        material.opacity=a*(v==null?2.25:1)
        if(v!=null)material.map.offset.y=v
      }
    }}
  }
  const pool={channel:[],arrival:[]}
  return (hidden,visible)=>{
    const t=game.time
    for(const list of Object.values(pool))for(const entry of list)entry.group.visible=false
    function play(name,point,seconds){
      const list=pool[name]
      let entry=list.find(item=>!item.group.visible)
      if(!entry){entry=make(name);list.push(entry)}
      entry.play(point,seconds)
    }
    for(const u of game.heroes){
      if(u.hp&&u.recall>t&&!u.nimbus&&!hidden.has(u)&&visible(u))
        play('channel',u,recallDuration*recallProgress(u,t))
      const point=u.revivedAt
      if(point&&t-point.time<1&&visible(point)&&
        (u.team===game.player.team||inSight(game,point,game.player.team)&&!game.concealed(u,game.player.team)))
        play('arrival',point,t-point.time)
      const elapsed=t-u.returnedAt
      if(elapsed>=0&&elapsed<1&&visible(u.spawn)&&inSight(game,u.spawn,game.player.team))
        play('arrival',u.spawn,elapsed)
    }
  }
}
