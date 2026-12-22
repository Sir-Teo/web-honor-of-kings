import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {tremorRadius} from './lian-po-timing.js'
import {contacts,tremorTail} from './lian-po.js'

// Each instance needs independent UV offsets when two impacts overlap.
function shift(mat,key,source,x,y){
  if(mat[key]===source)mat[key]=source.clone()
  mat[key].offset.set(x,y)
}

export function tremorPool(scene,parts,low,images){
  const data=parts.tremorMotion,pools={}
  function texture(image,[sx,sy,x,y]){
    const map=images[image].clone()
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(sx,sy)
    map.offset.set(x,y)
    return map
  }
  function layer(key,mesh,image,alpha,normal=false){
    const config=data[key]
    const map=texture(image,config.map)
    const alphaMap=alpha?texture(alpha,config.mask):null
    const pool=effectPool(scene,parts[mesh],map,{alphaMap,
      blending:normal?T.NormalBlending:T.AdditiveBlending})
    pools[key]={...pool,map,alphaMap}
  }
  for(const side of ['ally','enemy'])layer(side,'finish','band','cloud')
  layer('flash','ground','flash')
  layer('light','ground','light')
  layer('halo','orbit','halo')
  layer('ray','orbit','spiral','band')
  // Crack detail is stored in alpha. A Three alphaMap reads green,
  // which is almost solid white on this texture.
  for(const key of ['cracks','fracture'])layer(key,'ground','cracks')
  if(low){
    for(const key of ['burst','surge'])layer(key,'pull','vortex')
  }else{
    layer('crater','ring','crater',null,true)
    layer('pull','pull','vortex')
    layer('lava','pull','band','tide')
  }

  // Preserve the stage framing. Fit the full-size prefab to the action radius.
  function place(key,point,w,h,alpha,r,g,b,lift){
    const pool=pools[key],mesh=pool.take(alpha)
    const scale=point?tremorRadius/6:.31
    mesh.userData.tremor=key
    mesh.position.set(point?.x??0,.045+scale*lift,point?.y??0)
    mesh.scale.set(w*scale,h*scale,scale)
    mesh.rotation.set(-Math.PI/2,0,0)
    mesh.material.color.setRGB(r,g,b)
    return mesh
  }

  function emit(key,age,point,scale,lift,opacity=1){
    const layer=data[key],frame=particleFrame(layer,age-layer.delay)
    if(!frame||frame.width<=0||frame.height<=0)return
    const size=layer.size*scale
    const rgb=frame.rgb.map((v,i)=>v/255*layer.tint[i]*layer.gain)
    if(key==='cracks'||key==='fracture'){
      // Use the accompanying light to tint the monochrome fissures.
      const tint=data[key==='cracks'?'light':'halo'].color[1]
      for(let i=0;i<3;i++)rgb[i]*=tint[i+1]
    }
    return place(key,point,size*frame.width,size*frame.height,
      frame.alpha*layer.tint[3]*opacity,...rgb,lift)
  }

  function surface(key,phase,age,point){
    const layer=data[key],pool=pools[key]
    const frame=sample(layer,age)
    if(frame[0]<1||frame.at(-1)<=0)return
    const [r,g,b,a]=frame.slice(-4)
    const width=data.sizes[phase+key]
    const mesh=place(key,point,width,width,a,r*layer.gain,g*layer.gain,b*layer.gain,.14)
    if(key==='pull'){
      shift(mesh.material,'map',pool.map,frame[3],frame[4])
      mesh.material.map.repeat.set(frame[1],frame[2])
    }
  }

  function warning(elapsed,point,enemy,reduced){
    const key=enemy?'enemy':'ally',pool=pools[key]
    const age=elapsed<contacts[0]?elapsed:elapsed-contacts[2]+data[key].life
    if(age<0||age>=data[key].life)return
    // On xuan_van_03_2 the center of the strip (v=.5) is at radius
    // .40, inside the transparent edge. place() scales the six-unit prefab.
    const fit=6/(.40*data[key].size*data[key].width[0][1])
    const mesh=emit(key,reduced?.2:age,point,fit,.1,.83)
    if(!mesh||low)return
    const [u,v]=sample(data[key+'Scroll'],reduced?0:age)
    shift(mesh.material,'map',pool.map,u,0)
    shift(mesh.material,'alphaMap',pool.alphaMap,v,0)
  }

  function impact(stage,age,point,reduced){
    if(age<0||age>=tremorTail)return
    const first=stage==='first',last=stage==='finish'
    if(reduced){
      if(age<.35)emit(first&&!low?'crater':last?'fracture':'cracks',.22,point,first&&!low?.62:1.8,.06)
      return
    }
    // The linked planes use different local units. Fit the crater and
    // projected lights to the same footprint as the animated vortex.
    if(first){
      if(!low)emit('crater',age,point,.62,.06)
      emit('flash',age,point,.09,.1,.73)
    }else{
      emit(last?'fracture':'cracks',age,point,2.35,.06,.77)
      if(last){
        emit('halo',age,point,7,.12,.27)
        emit('ray',age,point,16,.17)
      }else emit('light',age,point,1,.1,.7)
    }
    if(low){
      if(!last)emit(first?'burst':'surge',age,point,1,.15)
    }else{
      if(!last)surface('pull',first?'A':'B',age,point)
      if(!first)surface('lava',last?'C':'B',age,point)
    }
  }
  return {warning,impact,preview(t,reduced){
    warning(t,null,false,reduced)
    for(const [i,stage] of ['first','second','finish'].entries())impact(stage,t-contacts[i],null,reduced)
  },finish(){
    for(const pool of Object.values(pools))pool.finish()
  }}
}
