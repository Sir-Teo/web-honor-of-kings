// Independent of the browser's inverse projection. Aim the pointer at a
// known offset from the centre of the standard PVP_16 view.
const {PerspectiveCamera,OrthographicCamera,Vector3}=require('../web/lib/three.module.min.js')
const {battleCamera}=require('../web/assets/terrain/camera.js')
module.exports=(w,h,x,y,flat=false)=>{
  const scale=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
  // Canvas projects from an orthographic camera. Use the same world
  // offset and assertions for either renderer, including click-to-cast.
  const camera=flat?new OrthographicCamera(-w/(2*scale),w/(2*scale),h/(2*scale),-h/(2*scale),.1,400):
    new PerspectiveCamera(battleCamera.fov,w/h,.1,400)
  const pitch=battleCamera.pitch*Math.PI/180
  const distance=flat?80:camera.projectionMatrix.elements[5]*h/(2*scale)
  camera.position.set(0,distance*Math.sin(pitch),distance*Math.cos(pitch))
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const p=new Vector3(x,0,y).project(camera)
  return [(1+p.x)*w/2,(1-p.y)*h/2]
}
