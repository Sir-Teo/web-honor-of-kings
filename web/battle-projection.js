import {battleCamera} from './assets/terrain/camera.js'

const pitch=battleCamera.pitch*Math.PI/180
export const groundAspect=Math.sin(pitch)
const tilt=Math.cos(pitch)
const lens=2*Math.tan(battleCamera.fov*Math.PI/360)

// Match the camera's maximum overhang plus the soft edge of the vision mask.
// The build tool and Canvas both use these bounds in battlefield units.
export const battlefieldBounds={left:-25,top:-32,width:150,height:164}

// The look-at point is the origin. The scene's positive Z points down
// the display. Scale is pixels per map unit at the centre of the view.
export function battleProjection(w,h,scale,perspective=true){
  const focal=perspective?h/lens:Infinity
  const distance=focal/scale
  const slope=tilt/(groundAspect*focal)
  const far=1/(1-h/2*slope),near=1/(1+h/2*slope)
  const width=w/scale,height=h/(scale*groundAspect)

  function project(dx,dy,z=0){
    const depth=1-(dy*tilt+z*groundAspect)/distance
    const pixels=scale/Math.max(.001,depth)
    return [w/2+dx*pixels,h/2+(dy*groundAspect-z*tilt)*pixels]
  }

  // Project an elevated sprite onto the ground along the camera ray.
  // The compositor applies the same perspective divide to it and the ground.
  function plane(dx,dy,z=0){
    const pixels=scale/Math.max(.001,1-z/(distance*groundAspect))
    return [w/2+dx*pixels,h/2+(dy*groundAspect-z*tilt)*pixels]
  }

  function offset(x,y){
    const pixels=scale*(1+(y-h/2)*slope)
    return {x:(x-w/2)/pixels,y:(y-h/2)/(pixels*groundAspect)}
  }

  // Relative corners of the visible trapezoid, in map units.
  const bounds=[offset(0,0),offset(w,0),offset(w,h),offset(0,h)]
  return {distance:perspective?distance:80,project,plane,offset,slope,near,far,width,height,bounds}
}

// Only the ground artwork belongs on this layer. Cover the wider far
// edge and crop the unused near edge. The HUD remains at native scale.
export function fitGroundLayer(ctx,w,h,ratio,{slope,far,near}){
  const canvas=ctx.canvas
  const width=w*far,height=h*(far+near)/2
  const x=(width-w)/2,y=h*(far-1)/2
  // Bound fill work to one display buffer, including on high-DPI phones.
  const density=ratio*Math.sqrt(w*h/(width*height))
  canvas.width=Math.ceil(width*density)
  canvas.height=Math.ceil(height*density)
  const sx=canvas.width/width,sy=canvas.height/height
  ctx.setTransform(sx,0,0,sy,x*sx,y*sy)
  Object.assign(canvas.style,{
    position:'absolute',pointerEvents:'none',left:-x+'px',top:-y+'px',
    width:width+'px',height:height+'px',transformOrigin:width/2+'px '+h*far/2+'px',
    transform:'matrix3d(1,0,0,0,0,1,0,'+(-slope)+',0,0,1,0,0,0,0,1)'
  })
}
