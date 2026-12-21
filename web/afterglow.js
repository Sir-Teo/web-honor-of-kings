import {afterglow} from './aim.js'
import {particleFrame} from './particle-frame.js'
import {SRGBColorSpace} from './lib/three.module.min.js'

// The mobile mask is one mirrored quadrant. Its outer stripe is centered
// at pixel 113, while zhu_van_01 has a radius of .816 in the XY plane.
export const stripe=113/128
export function drawAfterglow(place,layers,x,z,r,phase,age,enemy,reduced,preview=false){
  const {zone,ring}=enemy?layers.enemy:layers.ally
  const pitch=preview?-1.39:-Math.PI/2
  function draw(key,layer,frame,size,alpha,angle=pitch){
    const [red,green,blue,a]=layer.tint
    const mask=key==='zones'
    const mesh=place(key,x,.1,z,size,alpha*a*(mask?layer.gain:1),angle)
    const [cr,cg,cb]=frame.rgb
    const k=layer.gain/255
    mesh.material.color.setRGB(cr*red*k,cg*green*k,cb*blue*k,mask?undefined:SRGBColorSpace)
    return mesh
  }
  if(phase==='aim'){
    const frame=particleFrame(zone,age*zone.life/afterglow.warning,true)
    if(!frame)return
    // Keep both damage boundaries stable beneath the collapsing indicator.
    draw('zones',zone,frame,r/stripe,1)
    draw('zones',zone,frame,r/stripe*afterglow.inner/afterglow.width,.82)
    if(!reduced&&frame.width>0)
      draw('zones',zone,frame,r/stripe*frame.width/zone.width[0][1],frame.alpha)
    return
  }
  // The game determines contact. Start the flash there, then let the
  // cylinder and light column finish at their own mobile playback rates.
  const shock=particleFrame(ring,age)
  if(shock){
    const radius=r/.816
    const growth=reduced?1:shock.width/ring.width.at(-1)[1]
    const rim=draw('rings',ring,shock,radius*growth,shock.alpha*(reduced?.45:.75))
    rim.scale.z=r*(reduced?.4:1.5)*(1-age/ring.life)
  }
  if(reduced)return
  const {beam}=layers
  const ray=particleFrame(beam,age-beam.delay)
  if(!ray)return
  const column=draw('beams',beam,ray,1,ray.alpha,0)
  const scale=r/afterglow.width
  column.scale.set(ray.width*scale,ray.height*scale*(preview?.5:1),(ray.depth??ray.width)*scale)
}
