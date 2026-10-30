import * as THREE from 'three';

/** Native hero alpha stores a player ID, not browser transparency. Three r186
 * requests an alpha-enabled context even when renderer alpha defaults false.
 * An explicitly opaque presentation context keeps that internal metadata from
 * controlling page composition; shader RGBA arithmetic remains unchanged.
 * Future offscreen native passes can retain their own RGBA targets separately. */
export function createNativePresentationRenderer(canvas:HTMLCanvasElement){
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,premultipliedAlpha:false,depth:true,stencil:false});
  if(!context||context.getContextAttributes()?.alpha!==false)throw new Error('Opaque WebGL2 presentation context required');
  canvas.dataset.nativePresentationAlpha='opaque';
  return new THREE.WebGLRenderer({canvas,context,antialias:true,premultipliedAlpha:false});
}
