import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import { nativeNavLineIntersectionRaw, type NativeFlatNavMesh } from './native-flat-navigation-resolver';
import { nativeNavSegmentsCrossXZ, type NativeRawInt3 } from './native-navigation-wall-kernels';
import { nativeNavRepairRectangle } from './native-navigation-recovery';
export const NATIVE_ARTHUR_PRIMARY_PROJECTION_SOURCE={url:'/reference/native-combat/arthur-primary-projection.json',sha256:'303349863ff980a7c14bf4bfe9e03931685e0a48d0046cb749f673d91f3136d5'}as const;
export interface NativeArthurPrimaryProjectionAdmission {
  selectedPreparedSinglePrimaryMap: true;
  fullFrozenGridAndGeometryResolved: true;
  enabledPrimaryMaterialOverride: true;
  sourceBoundsAndZero1ad1b0Resolved: true;
  validQueryGenerationResolved: true;
  sameInitializedFrame0: true;
  entityMasks129_0_0AndFlags0: true;
  excludedFrameKeysEmpty: true;
  noInterveningMapMutation: true;
}
const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
const i=(n:number)=>n|0;
function point(p:NativeRawInt3){for(const n of p)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 point required');}
function inBounds(p:NativeRawInt3){return p[0]>=-59858&&p[0]<=59158&&p[2]>=-59858&&p[2]<=59158;}
function inside(t:readonly NativeRawInt3[],p:NativeRawInt3){return[0,1,2].every(e=>{const a=t[e],b=t[(e+1)%3];return BigInt(i(p[2]-a[2]))*BigInt(i(b[0]-a[0]))<=BigInt(i(b[2]-a[2]))*BigInt(i(p[0]-a[0]));});}
/** Whole35b5654 selected single-map geometry. This is an explicit prepared map
 * policy; callers must not claim it resolves unknown other-map transforms. */
export function nativeArthurPreparedPrimaryProjection(input:{trial:NativeRawInt3;center:NativeRawInt3},admission:NativeArthurPrimaryProjectionAdmission){
  for(const key of ['selectedPreparedSinglePrimaryMap','fullFrozenGridAndGeometryResolved','enabledPrimaryMaterialOverride','sourceBoundsAndZero1ad1b0Resolved','validQueryGenerationResolved','sameInitializedFrame0','entityMasks129_0_0AndFlags0','excludedFrameKeysEmpty','noInterveningMapMutation']as const)
    if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
  point(input.trial);point(input.center);
  // Source signed64 intersections/distances are bounded here, rather than
  // silently extending arithmetic beyond the prepared core arena.
  if([...input.trial,...input.center].some(n=>Math.abs(n)>100000))return{status:'unsupported'as const,reason:'outside-prepared-primary-projection-domain'};
  const cells:{column:number;row:number}[]=[];
  const failure=()=>({status:'resolved'as const,success:false,positionRaw:[...input.center]as NativeRawInt3,cells,nodeIndex:null,groundHeightResolved:false as const,actorPositionCommitted:false as const});
  if(!inBounds(input.trial)&&!inBounds(input.center))return failure();
  const g=mesh.grid;
  const coord=(p:NativeRawInt3)=>[Math.max(0,Math.min(g.columns-1,Math.trunc(i(p[0]-g.minimumX)/g.cellSize))),Math.max(0,Math.min(g.rows-1,Math.trunc(i(p[2]-g.minimumZ)/g.cellSize)))];
  const [column0,row0]=coord(input.trial),[column1,row1]=coord(input.center);
  const dc=column1>=column0?1:-1,dr=row1>=row0?1:-1;
  let selected:number|null=null,best:NativeRawInt3=[...input.center],bestDistance=0x7fffffffffffffffn;
  for(let column=column0;;column+=dc){
    for(let row=row0;;row+=dr){
      const ids=g.cells[row*g.columns+column],count=ids.reduce((n,id)=>n+Number((mesh.nodes[id].flags&129)!==0),0);
      let visit=count>0;
      if(visit&&column0!==column1&&row0!==row1&&count>=3){
        const x=i(g.minimumX+Math.imul(column,g.cellSize)),z=i(g.minimumZ+Math.imul(row,g.cellSize));
        const a:NativeRawInt3=[x,0,z],b:NativeRawInt3=[i(x+g.cellSize),0,z],c:NativeRawInt3=[x,0,i(z+g.cellSize)],d:NativeRawInt3=[b[0],0,c[2]];
        visit=[[a,b],[a,c],[b,d],[c,d]].some(([p,q])=>nativeNavSegmentsCrossXZ(input.trial,input.center,p,q));
      }
      if(visit){
        cells.push({column,row});
        for(const id of ids){
          const node=mesh.nodes[id];if((node.flags&129)===0)continue;
          const t=node.indices.map(index=>mesh.vertices[index]);
          for(let edge=0;edge<3;edge++){
            const a=t[edge],b=t[(edge+1)%3];if(!nativeNavSegmentsCrossXZ(a,b,input.trial,input.center))continue;
            const hit=nativeNavLineIntersectionRaw(a,b,input.trial,input.center);if(!hit)throw new RangeError('Unproved degenerate source intersection');
            const x=BigInt(i(input.trial[0]-hit[0])),z=BigInt(i(input.trial[2]-hit[2])),distance=x*x+z*z;
            if(distance<bestDistance){bestDistance=distance;best=hit;selected=id;}
          }
        }
      }
      if(row===row1)break;
    }
    if(column===column1)break;
  }
  if(selected===null)return failure();
  const t=mesh.nodes[selected].indices.map(index=>mesh.vertices[index]);
  if(!inside(t,best)){
    let repaired=nativeNavRepairRectangle(t,best,-1,1,-1,1);
    if(!repaired.success)repaired=nativeNavRepairRectangle(t,best,-4,4,-4,4);
    if(!repaired.success)return failure();
    best=repaired.pointRawInt3;
  }
  return{status:'resolved'as const,success:true,positionRaw:best,cells,nodeIndex:selected,groundHeightResolved:false as const,actorPositionCommitted:false as const};
}
