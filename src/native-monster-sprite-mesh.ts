/** Source Sprite3D ordinary prepared mesh arithmetic. Scene/runtime selection is external. */
export interface NativeMonsterSpriteMeshInput {
 kind:'simple'|'sliced'|'fill';width:number;height:number;textureWidth:number;textureHeight:number;
 mirror:0|1;top:number;bottom:number;left:number;right:number;fill:number;reverse:boolean;rotation:boolean;
 alignHorizontal:0|1|2;alignVertical:0|1|2;pixelScale:number;uv:readonly number[];color:readonly number[];
}
export interface NativeMonsterSpriteMesh {positions:number[][];uvs:number[][];colors:number[][];triangles:number[]}
export interface NativeMonsterSpriteMeshGuards {
 ordinaryOriginalMethodsNoHotfix:true;preparedMeshDimensionsAndPixelScale:true;
 spriteInfoPresentAndUvCacheAbsent:true;managedBuffersAvailable:true;defaultTriangleTemplateAdmitted:true;
}
const f=Math.fround,add=(a:number,b:number)=>f(f(a)+f(b)),sub=(a:number,b:number)=>f(f(a)-f(b)),mul=(a:number,b:number)=>f(f(a)*f(b)),div=(a:number,b:number)=>f(f(a)/f(b));
function lerp(a:number,b:number,t:number){return add(a,mul(sub(b,a),Math.max(0,Math.min(1,t))));}
function check(input:NativeMonsterSpriteMeshInput,guards:NativeMonsterSpriteMeshGuards){
 for(const key of ['ordinaryOriginalMethodsNoHotfix','preparedMeshDimensionsAndPixelScale','spriteInfoPresentAndUvCacheAbsent','managedBuffersAvailable','defaultTriangleTemplateAdmitted'] as const)
  if(guards?.[key]!==true)throw new RangeError('All original Sprite3D mesh guards required');
 for(const v of [input.width,input.height,input.pixelScale,input.fill,...input.uv,...input.color])if(!Number.isFinite(v)||!Number.isFinite(f(v)))throw new RangeError('Finite float32 inputs required');
 if(input.width<=0||input.height<=0||input.pixelScale<=0)throw new RangeError('Positive prepared dimensions/scale required');
 if(!Number.isFinite(mul(input.width,input.pixelScale))||!Number.isFinite(mul(input.height,input.pixelScale)))throw new RangeError('Finite prepared world dimensions required');
 for(const v of [input.textureWidth,input.textureHeight])if(!Number.isInteger(v)||v<=0||v>2147483647)throw new RangeError('Positive source texture int32 required');
 for(const v of [input.top,input.bottom,input.left,input.right])if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative source border int32 required');
 if(![0,1].includes(input.mirror)||![0,1,2].includes(input.alignHorizontal)||![0,1,2].includes(input.alignVertical))throw new RangeError('Unadmitted mirror/alignment');
 if(input.uv.length!==8||input.color.length!==4||typeof input.reverse!=='boolean'||typeof input.rotation!=='boolean')throw new RangeError('Explicit source SpriteInfo/Color required');
 if(!['simple','sliced','fill'].includes(input.kind)||input.kind==='fill'&&input.mirror!==0)throw new RangeError('Unadmitted mesh kind/mirror branch');
}
export function nativeMonsterSpriteMesh(input:NativeMonsterSpriteMeshInput,guards:NativeMonsterSpriteMeshGuards):NativeMonsterSpriteMesh {
 check(input,guards);
 const px=f(input.pixelScale),w=mul(input.width,px),h=mul(input.height,px);
 const l=input.alignHorizontal===0?0:input.alignHorizontal===1?mul(w,-.5):f(-w);
 const b=input.alignVertical===2?0:input.alignVertical===1?mul(h,-.5):f(-h);
 const r=add(w,l),t=add(h,b),hw=mul(w,.5),uv=input.uv.map(f),color=input.color.map(f);
 const out:NativeMonsterSpriteMesh={positions:[],uvs:[],colors:[],triangles:[]};
 const vertex=(x:number,y:number,u:number,v:number)=>{out.positions.push([x,y,0]);out.uvs.push([u,v]);out.colors.push([...color]);};
 if(input.kind!=='sliced'){
  const fill=input.kind==='fill'?Math.max(0,Math.min(1,f(input.fill))):1;
  if(fill<=0)return out;
  if(input.mirror===1){
   for(const row of [0,1]){const y=row===0?t:b,vi=row===0?1:5,ui=row===0?0:4;
    vertex(l,y,uv[ui],uv[vi]);vertex(add(l,hw),y,uv[ui+2],uv[vi+2]);vertex(r,y,uv[ui],uv[vi]);}
   out.triangles=[0,1,3,4,3,1,1,2,4,5,4,2];
  }else{
   const edge=input.reverse?sub(r,mul(w,fill)):add(l,mul(w,fill));
   const left=input.kind==='fill'&&fill<1&&input.reverse?edge:l,right=input.kind==='fill'&&fill<1&&!input.reverse?edge:r;
   const tr=[lerp(uv[0],uv[2],fill),lerp(uv[1],uv[3],fill)],br=[lerp(uv[4],uv[6],fill),lerp(uv[5],uv[7],fill)];
   vertex(left,t,uv[0],uv[1]);vertex(right,t,tr[0],tr[1]);vertex(left,b,uv[4],uv[5]);vertex(right,b,br[0],br[1]);
   out.triangles=[0,1,2,3,2,1];
  }
  return out;
 }
 const patch=(pl:number,pr:number,flipX:boolean)=>{
  const pw=sub(pr,pl),ph=sub(t,b),borderLeft=flipX?input.right:input.left,borderRight=flipX?input.left:input.right;
  const smallX=pw<mul(px,input.textureWidth),smallY=ph<mul(px,input.textureHeight);
  const xs=[pl,smallX?lerp(pl,pr,div(borderLeft,input.textureWidth)):add(pl,mul(px,borderLeft)),smallX?lerp(pr,pl,div(borderRight,input.textureWidth)):sub(pr,mul(px,borderRight)),pr];
  const ys=[t,smallY?lerp(t,b,div(input.top,input.textureHeight)):sub(t,mul(px,input.top)),smallY?lerp(b,t,div(input.bottom,input.textureHeight)):add(b,mul(px,input.bottom)),b];
  const us=input.rotation?[uv[0],lerp(uv[0],uv[4],div(input.top,input.textureHeight)),lerp(uv[6],uv[2],div(input.bottom,input.textureHeight)),uv[6]]:
   [uv[0],lerp(uv[0],uv[2],div(input.left,input.textureWidth)),lerp(uv[2],uv[0],div(input.right,input.textureWidth)),uv[6]];
  const vs=input.rotation?[uv[1],lerp(uv[1],uv[3],div(input.left,input.textureWidth)),lerp(uv[7],uv[5],div(input.right,input.textureWidth)),uv[7]]:
   [uv[1],lerp(uv[1],uv[5],div(input.top,input.textureHeight)),lerp(uv[5],uv[1],div(input.bottom,input.textureHeight)),uv[7]];
  const base=out.positions.length;
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)vertex(xs[col],ys[row],us[input.rotation?row:flipX?3-col:col],vs[input.rotation?flipX?3-col:col:row]);
  for(let cell=0;cell<9;cell++){const i=base+cell+Math.floor(cell/3);out.triangles.push(i,i+1,i+4,i+5,i+4,i+1);}
 };
 if(input.mirror===1){const mid=add(l,hw);patch(l,mid,false);patch(mid,r,true);}else patch(l,r,false);
 return out;
}
