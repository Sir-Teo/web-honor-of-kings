import {Group} from './lib/three.module.min.js'
import {instantiate,animate} from './models.js'
import {bindDebris} from './structure-light.js'
import {poseFall} from './tower-fall.js'

const duration=clip=>(clip.rows.length-1)/clip.rate

// Each prefab is a single floating panel. Space the panels around the tower
// footprint, with one facing the camera. Keep them still as the tower aims.
function attach(body,data,map){
  const [tower]=body.children
  const armor=new Group()
  armor.name='TowerArmor'
  tower.add(armor)
  for(let i=0;i<3;i++){
    const panel=instantiate(data.nodes,data.parts,map)
    const angle=Math.PI/2+i*2*Math.PI/3
    panel.rotation.y=angle
    panel.position.set(-.45*Math.cos(angle),0,.45*Math.sin(angle))
    panel.traverse(m=>{
      if(!m.isMesh)return
      m.clipGround=true
      m.castShadow=tower.castShadow
    })
    armor.add(panel)
  }
  body.armor=armor
  return armor
}

export function poseTower(body,d,t,data,reduced,atlas){
  // A seek may jump from mid-collapse straight back to an intact tower.
  const [tower,ruin]=body.children
  poseFall(tower,d,t,reduced)
  if(ruin){
    ruin.visible=!d.hp
    if(ruin.visible&&!ruin.coreLight&&ruin.geometry.attributes.structureLight)bindDebris(ruin)
  }
  if(!data||d.tier!==3||!ruin&&!atlas)return
  const {Born,Idle,Dead}=data.clips
  const falling=!d.shield&&d.shieldLostAt>=d.shieldAt&&t-d.shieldLostAt<duration(Dead)
  let armor=body.armor
  if(!d.hp||!d.shield&&(reduced||!falling)){
    if(armor)armor.visible=false
    return
  }
  armor??=attach(body,data,atlas??ruin.material.map)
  armor.visible=true
  armor.rotation.y=-body.rotation.y
  const age=d.shieldAt==null?duration(Born):Math.max(0,t-d.shieldAt)
  const clip=reduced?Idle:falling?Dead:age<duration(Born)?Born:Idle
  const elapsed=reduced?0:falling?t-d.shieldLostAt:clip===Born?age:age-duration(Born)
  const rise=d.shieldLostAt-d.shieldAt
  const blend=falling&&rise<duration(Born)?Math.min(1,elapsed/.25):1
  for(const panel of armor.children){
    // If a second hit breaks a partially raised plate, begin the collapse
    // at the current birth pose instead of flashing the full plate.
    if(blend<1)animate(panel,Born,rise,false,true)
    animate(panel,clip,elapsed,false,clip!==Idle,blend)
  }
}
