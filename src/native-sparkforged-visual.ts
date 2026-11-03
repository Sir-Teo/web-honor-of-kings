import {NATIVE_SPARKFORGED_VISUAL_PROFILE as P} from './native-sparkforged-visual-profile';

/** Exact prepared native ribbon bytes, without regenerating geometry or
 * interpreting them as a live camera/actor attachment. */
export function prepareSparkforgedRibbonFixture(index:number){
  if(!Number.isInteger(index)||index<0||index>=P.geometry.length)throw new RangeError('Prepared Sparkforged fixture0..5 required');
  const source=P.geometry[index],bytes=Uint8Array.from(source.vertexBytesHex.match(/../g)!,value=>parseInt(value,16));
  const view=new DataView(bytes.buffer),positions=new Float32Array(12),uv=new Float32Array(16),colors=new Uint8Array(16);
  for(let i=0;i<4;i++){
    for(let j=0;j<3;j++)positions[i*3+j]=view.getFloat32(i*24+j*4,true);
    colors.set(bytes.subarray(i*24+12,i*24+16),i*4);
    uv[i*4]=view.getFloat32(i*24+16,true);uv[i*4+1]=view.getFloat32(i*24+20,true);
  }
  return{name:source.name,positions,uv,colors,indices:new Uint16Array(source.indices)};
}

/** Original SetIndex results for the six admitted2×3 atlas tiles. */
export function sparkforgedAtlasTile(index:number){
  if(!Number.isInteger(index)||index<0||index>=P.atlas.length)throw new RangeError('Sparkforged atlas frame0..5 required');
  return P.atlas[index];
}
