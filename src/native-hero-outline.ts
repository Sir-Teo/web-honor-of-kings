import * as THREE from 'three';
import { nativeHeroBodyMatricesFromThree } from './native-hero-body-material';

/** Current reconstruction phase order: all other opaque objects use order0.
 * This opaque-queue draw follows them and precedes Three's transparent phase,
 * matching JuNei's opaque -> Vertex -> transparent phase sequence. */
export const NATIVE_HERO_VERTEX_RENDER_ORDER = 1;

export function bindNativeHeroMaterialMatrices(mesh: THREE.Mesh, material: THREE.ShaderMaterial) {
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const matrices = nativeHeroBodyMatricesFromThree(mesh.matrixWorld, camera.matrixWorldInverse, camera.projectionMatrix,
      {local:'reflected-x',world:'reflected-x'});
    const values = {
      hlslcc_mtx4x4unity_ObjectToWorld: matrices.objectToWorld,
      hlslcc_mtx4x4unity_MatrixV: matrices.view,
      hlslcc_mtx4x4unity_MatrixVP: matrices.viewProjection,
    };
    for (const [name,matrix] of Object.entries(values)) if (material.uniforms[name])
      (material.uniforms[name].value as Float32Array).set(matrix.elements);
    material.uniformsNeedUpdate = true;
  };
}

/** Add a second draw, sharing the body's geometry, skeleton and bind state.
 * An identity child retains the same world matrix and ancestor visibility.
 * No extra bones, bind recalculation or animation tick are introduced. */
export function addNativeHeroOutlineDraws(root: THREE.Object3D, material: THREE.ShaderMaterial) {
  if (!material.userData.nativeHeroOutlineReference || material.transparent || material.depthWrite)
    throw new Error('Source opaque-queue outline material required');
  const bodies: THREE.Mesh[] = [], outlines: THREE.Mesh[] = [];
  root.traverse(object => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.ShaderMaterial && object.material.userData.nativeHeroBodyReference)
      bodies.push(object);
  });
  for (const body of bodies) {
    if (body.children.some(child => child.userData.nativeOutlineFor === body.uuid)) throw new Error('Native outline draw already attached');
    const outline = body instanceof THREE.SkinnedMesh
      ? new THREE.SkinnedMesh(body.geometry,material) : new THREE.Mesh(body.geometry,material);
    if (body instanceof THREE.SkinnedMesh && outline instanceof THREE.SkinnedMesh) {
      outline.skeleton = body.skeleton; outline.bindMode = body.bindMode;
      outline.bindMatrix.copy(body.bindMatrix); outline.bindMatrixInverse.copy(body.bindMatrixInverse);
    }
    outline.name = `${body.name}-GEOOUTLINE`;
    outline.morphTargetInfluences = body.morphTargetInfluences;
    outline.morphTargetDictionary = body.morphTargetDictionary;
    outline.layers.mask = body.layers.mask; outline.frustumCulled = false;
    outline.renderOrder = NATIVE_HERO_VERTEX_RENDER_ORDER;
    outline.userData.nativeOutlineFor = body.uuid;
    body.add(outline); bindNativeHeroMaterialMatrices(outline,material); outlines.push(outline);
  }
  return outlines;
}
