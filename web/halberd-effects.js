import {attackMaps,halberdAttacks,swingFrame} from './halberd-attacks.js'
import {arenaPool} from './halberd-arena.js'
import {motion} from './models.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {soulMaps,soulShield} from './soul-shield.js'
import {halberdTrails} from './halberd-trails.js'
import {enchantDuration,landing,arenaDuration,arenaRadius,sweepEcho,sweepLifetime,slashContact,slashReach,soulActive,soulDuration} from './lu-bu.js'
import {enchantPool} from './halberd-enchant.js'

// Practice allows mirror matches. Each visible cast needs its own transforms,
// UV animation and skeleton. Keep the second instance only if casts overlap.
function perCast(method,create){
  const instances=[create(false)]
  let used=0
  return {
    [method](...args){
      if(used===instances.length)instances.push(create(true))
      return instances[used++][method](...args)
    },
    finish(){
      for(const instance of instances)instance.finish()
      used=0
    }
  }
}

export async function halberdPools(scene,quality){
  const loader=new T.TextureLoader()
  async function assets(){
    const data=await fetch('assets/lu-bu.json').then(r=>r.json())
    const [trails,shield,attacks]=await Promise.all([
      Promise.all(data.trails.layers.map(layer=>loader.loadAsync('assets/'+layer.texture))),
      soulMaps(loader,data.souls),attackMaps(loader,data.attacks,quality)
    ])
    return {data,trails,shield,attacks}
  }
  const [{data,trails,shield,attacks},clip,arena,trail,glow,soul]=await Promise.all([
    assets(),motion('halberds','rise'),
    ...['halberds','arthur-trail','ember','soul-blast'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const [orb,stream,mask]=shield
  // Both turns use the same two Texture2Ds as Impaling Thrust. Separate
  // UV transforms let the delayed copy and mirrored casts run together.
  const turns=perCast('draw',()=>halberdTrails(scene,data,trails.map(map=>map.clone()),true))
  const pools={
    sweep:{
      draw(age,p,yaw,reduced){
        if(reduced||age<0||age>=sweepLifetime)return
        turns.draw(age,p,yaw)
        if(age>=sweepEcho)turns.draw(age-sweepEcho,p,yaw+Math.PI)
      },
      finish:turns.finish
    },
    enchant:perCast('draw',()=>enchantPool(scene,data.enchant,attacks.get('halberd-attack-core.png'),stream,quality==='eco')),
    attacks:perCast('draw',copy=>halberdAttacks(scene,data,attacks,copy)),
    arena:perCast('take',()=>arenaPool(scene,data.arena,arena,clip)),
    trails:perCast('draw',copy=>halberdTrails(scene,data,copy?trails.map(map=>map.clone()):trails)),
    shield:perCast('draw',copy=>soulShield(scene,data,[orb,copy?stream.clone():stream,mask]))
  }
  for(const [name,map] of Object.entries({rim:trail,warning:trail,impact:glow,blade:trail,slash:glow,soul})){
    pools[name]=effectPool(scene,data[name],map,{blending:T.AdditiveBlending})
  }
  return pools
}

export async function halberdEffects(scene,game){
  const pools=await halberdPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,models,reduced,displayPoint=u=>u,now=game.time)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==123||!u.hp)continue
      if(u.enchant>t&&!hidden.has(u)&&visible(u)){
        pools.enchant.draw(models.get(u)?.polearm,t-u.enchant+enchantDuration,reduced)
      }
      if(!reduced&&!hidden.has(u)&&visible(u)){
        const swing=swingFrame(u,t,now)
        if(swing)pools.attacks.draw(swing.index,swing.age,displayPoint(u),swing.yaw,swing.fade)
      }
      if(soulActive(u,t)&&!hidden.has(u)&&visible(u)){
        pools.shield.draw(t-u.soulUntil+soulDuration,u,u.halberd&&models.get(u)?.leapRoot,reduced,displayPoint(u))
      }
      if(u.halberdSlash&&!u.halberdSlash.sweep&&!hidden.has(u)&&visible(u)){
        const slash=u.halberdSlash
        pools.trails.draw(t-slash.at+slashContact,displayPoint(u),slash.dir,reduced)
      }
      if(u.halberd&&seen(u.halberd.to)){
        const progress=Math.min(1,(t-u.halberd.start)/landing)
        place('warning',u.halberd.to,.12,t*2,arenaRadius/.46,.4+.6*progress)
      }
      if(!u.arena||!seen(u.arena.center))continue
      const p=u.arena.center,left=u.arena.until-t,age=arenaDuration-left
      const rise=Math.min(1,age*5,left*3)
      // The supplied arena mesh extends six units from its pivot.
      const arena=pools.arena.take()
      arena.position.set(p.x,0,p.y)
      arena.scale.setScalar(arenaRadius/6)
      arena.pose(age,arenaDuration,reduced)
      place('rim',p,.18,age*.45,13.4*arenaRadius/6,.78*rise)
      if(age<.55){
        const a=age/.55
        place('impact',p,.2,age*3,3.2*Math.sqrt(a),1-a)
      }
    }
    for(const f of game.fx){
      if(!f.halberd||!seen(f.p))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const fade=Math.min(1,2*(1-a))
      if(f.halberd==='sweep'){
        pools.sweep.draw(t-f.start,f.p,f.yaw,reduced)
        continue
      }
      // Sector effects store the unit aim vector in end. Local +Y faces -Z.
      const yaw=-Math.PI/2-Math.atan2(f.end.y,f.end.x)
      if(f.halberd==='soul'){
        const fan=place('soul',f.p,.25,yaw,1,fade)
        fan.scale.set(15,7*(1-.8*a),1)
      }else{
        pools.trails.draw(t-f.start+slashContact,f.p,f.end,reduced)
        const edge=place('blade',f.p,.7,yaw,slashReach/5.84,fade)
        edge.material.color.setRGB(1,.52,.57)
        const ground=place('slash',f.p,.5,yaw+Math.PI,14*slashReach/6,.5*fade)
        ground.material.color.setRGB(1,.22,.32)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
