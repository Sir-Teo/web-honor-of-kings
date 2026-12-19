import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function echoPools(scene,data){
  const loader=new T.TextureLoader()
  const [weapon,ring,flash,core,line]=await Promise.all(
    ['echo-weapon','thunder-ring','thunder-flash','thunder-core','healing-streak']
      .map(name=>loader.loadAsync('assets/'+name+'.png')))
  // Both ring meshes unwrap their circumference along U.
  line.center.set(.5,.5)
  line.rotation=Math.PI/2
  line.wrapS=line.wrapT=T.RepeatWrapping
  const pools={}
  for(const [key,map] of Object.entries({weapon,rim:line,spread:line,aura:ring,cracks:core,rise:ring,lightning:flash})){
    pools[key]=effectPool(scene,data[key],map,key==='weapon'?{}:{
      blending:T.AdditiveBlending,color:map===line?0x54dfff:0xffffff
    })
  }
  return pools
}

export function ascent(place,t,yaw,reduced=false){
  const k=Math.min(1,t*6,(1.5-t)*5)
  const pulse=reduced?.5:(t%.3)/.3
  const radius=2+2*(1.5-t)
  place('rim',0,.15,0,2*radius,.65*k,-Math.PI/2)
  place('rise',0,.18,0,(2.5+1.5*pulse)*k,.62*(1-.7*pulse),-Math.PI/2,reduced?0:t*3)
  // Spell03_w's weapon pivot sits 2.19 units up and .62 behind the caster.
  const blade=place('weapon',-.62*Math.sin(yaw),2.19,-.62*Math.cos(yaw),2.2,k,-Math.PI/2,yaw)
  blade.rotateY(reduced?0:t*Math.PI*2)
}

export function landing(place,a,reduced=false){
  const k=1-a,r=reduced?6:6*Math.sqrt(a)
  place('cracks',0,.13,0,2.15,.9*k,-Math.PI/2)
  place('spread',0,.22,0,r/.35,.86*k,-Math.PI/2)
  place('lightning',0,3.5,0,8,.84*k,0)
}

export async function echoEffects(scene,game){
  const pools=await echoPools(scene,await fetch('assets/echo.json').then(r=>r.json()))
  const hero=game.heroes.find(u=>u.hero.id===537)
  function at(p){
    return (key,x,y,z,size,opacity,pitch,yaw=0)=>{
      const mesh=pools[key].take(opacity)
      mesh.position.set(p.x+x,y,p.y+z)
      mesh.scale.setScalar(size)
      mesh.rotation.set(pitch,yaw,0,'YXZ')
      return mesh
    }
  }
  return (hidden,visible,reduced)=>{
    const t=game.time
    if(hero.hp&&!hidden.has(hero)&&visible(hero)){
      if(hero.rising>t)ascent(at(hero),Math.max(0,1.5+t-hero.rising),Math.atan2(hero.face.x,hero.face.y),reduced)
      if(hero.legacyUntil>t)at(hero)('aura',0,.13,0,1.25,.6*Math.min(1,(hero.legacyUntil-t)*4),-Math.PI/2,reduced?0:t*1.6)
    }
    for(const f of game.fx){
      if(f.echo&&visible(f.p)&&inSight(game,f.p,game.player.team))landing(at(f.p),(t-f.start)/f.duration,reduced)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
