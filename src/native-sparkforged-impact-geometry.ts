import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
import {nativeParticleInverseFrameXYZ} from './native-particle-camera-frame';
import {nativeParticleMode1HalfSize,nativeParticlePreparedDepth} from './native-particle-mode1-size-clip';
import {nativeAngelaS1CutoutIndices as threeQuadIndices} from './native-angela-s1-stretched-geometry';

const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function bits(x:number){view.setFloat32(0,x,true);return view.getUint32(0,true);}
function literal(word:number){view.setUint32(0,word,true);return view.getFloat32(0,true);}
function values(input:ArrayLike<number>,length:number){
  if(!input||input.length!==length)throw new Error('Explicit prepared impact input required');
  const result=Array.from(input,f);
  if(result.some(x=>!Number.isFinite(x)||Math.abs(x)>1e8))throw new Error('Finite ordinary impact inputs required');
  return result;
}
function matrix(input:ArrayLike<number>){
  const result=values(input,16);
  if(result[3]!==0||result[7]!==0||result[11]!==0||result[15]!==1)throw new Error('Prepared affine impact matrices required');
  return result;
}
function trianglePhase(x:number){
  const magic=literal((bits(x)&0x80000000)|0x4b000000),rounded=f(f(x+magic)-magic);
  return f(.25-Math.abs(f(x-rounded)));
}
/** Original vector trig polynomial1A7E2CC..3E4, scalar lane arithmetic. */
function wave(x:number){
  const sq=f(x*x),four=f(sq*sq),eight=f(four*four);
  const a=fma(literal(0xc2992322),sq,literal(0x42a33422));
  let b=fma(literal(0xc2255ddc),sq,literal(0x40c90fda));
  b=fma(a,four,b);b=fma(literal(0x421ea0cd),eight,b);return f(x*b);
}

/** Source mode0/alignment0, unit cache scale, no flips/custom streams. The
 * roll correction is an explicit upstream input. The live bridge admits the
 * fixed unrolled42° camera whose supplied native control has correction0;
 * arbitrary camera-quaternion roll arithmetic is not inferred here. */
export function prepareNativeSparkforgedImpactGeometry(input:{
  worldToCamera:ArrayLike<number>;simulationToWorld:ArrayLike<number>;position:ArrayLike<number>;
  size:number;rotation:number;packedColor:number;guardPercent:number;
  sizeClipCoefficients:ArrayLike<number>;preparedRollCorrection:number;uv:ArrayLike<number>;
}){
  const camera=matrix(input.worldToCamera),local=matrix(input.simulationToWorld),position=values(input.position,3);
  const size=f(input.size),rotation=f(input.rotation),roll=f(input.preparedRollCorrection),guard=f(input.guardPercent);
  if(![size,rotation,roll,guard].every(Number.isFinite)||size<0||size>1e8||Math.abs(rotation)>16||Math.abs(roll)>16||guard<0||guard>100.00000762939453)throw new Error('Admitted finite impact size/rotation/guard required');
  if(!Number.isInteger(input.packedColor)||input.packedColor<0||input.packedColor>0xffffffff)throw new Error('Native uint32 impact color required');
  if(input.uv.length!==8&&input.uv.length!==16)throw new Error('Four-point or source eight-point billboard UV required');
  const sourceUv=values(input.uv,input.uv.length),inverse=nativeParticleInverseFrameXYZ(camera).columns;
  const angle=f(roll+rotation),factor=literal(0xbe22f983);
  const sin=wave(trianglePhase(fma(factor,angle,-.25))),cos=wave(trianglePhase(f(angle*factor)));
  const right=inverse[0].map((x,i)=>fma(cos,x,fma(sin,inverse[1][i],0)));
  const up=inverse[0].map((x,i)=>fma(-sin,x,fma(cos,inverse[1][i],0)));
  const world=[0,1,2].map(i=>fma(local[i],position[0],fma(local[i+4],position[1],fma(local[i+8],position[2],local[i+12]))));
  const {depth}=nativeParticlePreparedDepth(camera,local,position);
  // The shared source perspective clip consumer has an independent positive
  // mode0 join; its mode1 API name is retained for existing callers.
  const clip=nativeParticleMode1HalfSize({sizeX:size,sizeY:size,depthDot:depth,coefficients:input.sizeClipCoefficients,rawGuard:guard});
  const order=sourceUv.length===16?[0,1,2,3,0,3,4,5,0,5,6,7]:[0,1,2,3];
  const positions=new Float32Array(order.length*3),uv=new Float32Array(order.length*4),colors=new Uint8Array(order.length*4);
  order.forEach((key,i)=>{
    const u=f(f(clip.halfSizeX*f(f(sourceUv[key*2])-.5))*2),v=f(f(clip.halfSizeY*f(f(sourceUv[key*2+1])-.5))*2);
    positions.set(world.map((x,lane)=>f(x+fma(u,right[lane],fma(v,up[lane],0)))),i*3);
    uv[i*4]=sourceUv[key*2];uv[i*4+1]=sourceUv[key*2+1];
    for(let lane=0;lane<4;lane++)colors[i*4+lane]=(input.packedColor>>>(lane*8))&255;
  });
  return{positions,uv,colors,indices:sourceUv.length===16?threeQuadIndices():threeQuadIndices().slice(0,6),
    depthDot:depth,clipRatio:clip.ratio,halfSizeX:clip.halfSizeX,halfSizeY:clip.halfSizeY,preparedRollCorrection:roll};
}
