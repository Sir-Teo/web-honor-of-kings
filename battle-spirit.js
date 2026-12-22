import * as T from './lib/three.module.min.js'
import {impactSprites} from './effect-pool.js'
import {particleFrame,curveValue} from './particle-frame.js'

// Enumerate only live bursts. Repainting a paused match or skipping frames
// produces the same particles without advancing the combat random stream.
export function spiritBursts(layer,clock,emit){
  const t=clock-layer.delay
  if(t<0)return
  const oldest=t-Math.max(...layer.life)
  for(let cycle=Math.max(0,Math.floor(oldest/layer.period));cycle*layer.period<=t;cycle++){
    for(const [offset,count] of layer.bursts){
      const at=cycle*layer.period+offset
      if(at<=oldest||at>t)continue
      for(let i=0;i<count;i++)emit(t-at,cycle*17+offset*100+i)
    }
  }
  if(layer.rate)for(let i=Math.max(1,Math.floor(oldest*layer.rate)+1);i<=t*layer.rate;i++)
    emit(t-i/layer.rate,i*23+7)
}

const range=([a,b],k)=>a+(b-a)*k
const mix=x=>x-Math.floor(x)
const sockets=new WeakMap()
function vents(body){
  if(!sockets.has(body))sockets.set(body,['02','01'].map(n=>body.getObjectByName('Bone  artillery'+n)))
  return sockets.get(body)
}

export async function spiritEffects(scene,quality){
  const tiers=await fetch('assets/battle-spirit-'+(quality==='eco'?4:3)+'.json').then(r=>r.json())
  const loader=new T.TextureLoader(),pools={}
  await Promise.all(Object.entries(tiers[0]).map(async([key,layer])=>{
    const map=await loader.loadAsync('assets/'+layer.file)
    pools[key]=impactSprites(scene,'LianPo_'+key,map,true)
  }))
  for(const set of tiers)for(const layer of Object.values(set))layer.curves={...layer,life:1}
  const view=new T.Vector3(),relative=new T.Matrix4(),inverse=new T.Matrix4()
  const points=new T.Vector3(),axis=new T.Vector3()
  // The vent runs along local -X. Project that axis to orient the stretched
  // billboards even when the viewer turns the model past the camera.
  function draw(body,camera,right,strong,time,reduced){
    const bone=vents(body)[right?0:1]
    if(!bone||!(time>=0&&Number.isFinite(time)))return
    bone.updateWorldMatrix(true,false)
    inverse.copy(scene.matrixWorld).invert()
    relative.multiplyMatrices(inverse,bone.matrixWorld)
    view.set(-1,0,0).transformDirection(bone.matrixWorld).transformDirection(camera.matrixWorldInverse)
    const angle=Math.atan2(view.y,view.x)
    const scale=axis.setFromMatrixColumn(relative,0).length()
    // Keep exhaust within the viewer's tighter framing. The gauntlet
    // itself uses the same attachment offset at either scale.
    const stage=scene===body
    const travel=stage?.42:1
    const layers=tiers[strong?0:1]
    for(const key in layers){
      if(reduced&&key!=='ci')continue
      const layer=layers[key]
      const burst=(age,seed)=>{
        const n=seed+(right?1:37),random=mix(n*.618034)
        const life=range(layer.life,random),t=age/life
        const frame=particleFrame(layer.curves,t)
        if(!frame||!frame.width)return
        const speed=range(layer.speed,mix(n*.381966+.27))
        const radius=layer.radius+Math.abs(speed*age)*travel*Math.sin(layer.angle*Math.PI/180)*mix(n*.357)
        const spin=n*2.399963
        const sprite=pools[key].take(),material=sprite.material
        // The artwork on the stretched quad is brightest toward its
        // inner edge. Keep that edge at the outlet as the streak grows.
        const spread=stage&&key==='fire'?.22:travel
        const x=layer.offset+(key==='fire'?1:-1)*speed*age*spread-
          (key==='ci'?.3*range(layer.size,random)*frame.width:0)
        points.set(x,radius*Math.cos(spin),radius*Math.sin(spin)).applyMatrix4(relative)
        sprite.position.copy(points)
        sprite.position.y-=4.905*layer.gravity*age*age*scale*travel
        const [r,g,b,a]=layer.tint
        material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace)
        material.color.r*=r
        material.color.g*=g
        material.color.b*=b
        material.depthTest=true
        material.opacity=frame.alpha*a
        const w=range(layer.size,random)*frame.width
        const h=range(layer.breadth||layer.size,random)*frame.height
        const width=w*Math.abs(layer.stretch)+Math.abs(speed)*layer.velocityScale
        sprite.scale.set(width*scale*(key==='lizi'?1:spread),h*scale,1)
        material.rotation=angle+(key==='ci'?Math.PI:0)
        if(layer.frames){
          if(!sprite.sheet){
            sprite.sheet=material.map=material.map.clone()
            sprite.sheet.repeat.set(.25,.25)
            // An RGB-only sheet needs a coverage mask on transparent stages.
            if(stage)material.alphaMap=material.map
          }
          const cell=Math.floor(16*mix(layer.start+curveValue(layer.frames,t)))
          sprite.sheet.offset.set((cell%4)/4,(3-Math.floor(cell/4))/4)
        }
      }
      if(reduced)burst(.099,1)
      else spiritBursts(layer,time,burst)
    }
  }
  return {draw,finish(){for(const key in pools)pools[key].finish()}}
}
