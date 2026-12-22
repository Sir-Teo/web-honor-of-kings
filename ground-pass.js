import * as T from './lib/three.module.min.js'

// WebKit can paint the perspective canvas as an affine parallelogram
// even when its computed CSS matrix is correct. Use the existing WebGL
// context there, keeping the same canvas backing store and draw calls.
export function groundPass(renderer,canvas,camera){
  if(!canvas||navigator.vendor!=='Apple Computer, Inc.')return
  canvas.style.visibility='hidden'
  const layer=new T.Scene()
  const geometry=new T.PlaneGeometry(2,2)
  const extent=new T.Vector2()
  const image={value:null}
  const material=new T.ShaderMaterial({
    transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,
    uniforms:{image,extent:{value:extent}},
    // The full width at the far edge is also the canvas width at the
    // near edge. Clip the extra width after the perspective divide.
    vertexShader:`
      uniform vec2 extent;
      varying vec2 texCoord;
      void main(){
        texCoord=uv;
        float y=mix(-extent.y,extent.x,uv.y);
        float w=mix(extent.y,extent.x,uv.y);
        gl_Position=vec4(position.x*extent.x,y,0.,w);
      }`,
    fragmentShader:`
      uniform sampler2D image;
      varying vec2 texCoord;
      void main(){
        gl_FragColor=texture2D(image,texCoord);
      }`
  })
  const plane=new T.Mesh(geometry,material)
  plane.frustumCulled=false
  layer.add(plane)
  let width,height
  function draw({far,near}){
    if(width!==canvas.width||height!==canvas.height){
      width=canvas.width
      height=canvas.height
      image.value?.dispose()
      const map=image.value=new T.CanvasTexture(canvas)
      map.generateMipmaps=false
      map.minFilter=T.LinearFilter
      map.premultiplyAlpha=true
    }
    extent.set(far,near)
    image.value.needsUpdate=true
    const clear=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.render(layer,camera)
    }finally{
      renderer.autoClear=clear
    }
  }
  function dispose(){
    image.value?.dispose()
    material.dispose()
    geometry.dispose()
  }
  return {draw,dispose}
}
