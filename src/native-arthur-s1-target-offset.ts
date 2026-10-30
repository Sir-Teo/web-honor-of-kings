export const NATIVE_ARTHUR_TARGET_OFFSET_SOURCE={url:'/reference/native-combat/arthur-s1-target-offset.json',sha256:'18cc3c870bf8e8b67714c63e46ba5bd91676a15a9672a08958f8a473e99f575f'}as const;
export interface NativeArthurRawPosition {x:number;y:number;z:number}
const I64MAX=(1n<<63n)-1n;
function checked(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 native component required');return v;}
function i32(v:bigint){return Number(BigInt.asIntN(32,v));}
function sqrt(n:bigint){if(n<2n)return n;let a=n,b=(a+1n)/2n;while(b<a){a=b;b=(a+n/a)/2n;}return a;}
/** Exact loaded-target offset seam only. Output is a requested target before
 * native nav/projected movement, never the new actor position or arrival flag.
 * Context3c is a resolved effective offset, not inferred from template−1500. */
export function nativeArthurRealtimeTargetOffset(current:NativeArthurRawPosition,target:NativeArthurRawPosition,effectiveOffsetRaw:number,a:{ordinaryMoveType0RealtimeBranch:true;alreadyResolvedCurrentTargetAndContext3c:true;initializedCommonNativeFrame:true}){
 for(const k of ['ordinaryMoveType0RealtimeBranch','alreadyResolvedCurrentTargetAndContext3c','initializedCommonNativeFrame']as const)if(a[k]!==true)throw new RangeError(`Unproved ${k}`);
 checked(effectiveOffsetRaw);for(const v of[current,target])for(const k of['x','y','z']as const)checked(v[k]);
 const delta={x:(target.x-current.x)|0,y:(target.y-current.y)|0,z:(target.z-current.z)|0},keys=['x','y','z']as const,scaled=keys.map(k=>BigInt(delta[k])*128n),sum=scaled.reduce((n,v)=>n+v*v,0n);
 if(sum>I64MAX)throw new RangeError('Scaled native squaredlength outside admitted signed64 subset');const norm=sqrt(sum);if(norm>2147483647n)throw new RangeError('Native sqrt outside admitted positive signed32 subset');
 const offset={}as NativeArthurRawPosition;for(let i=0;i<3;i++){const p=scaled[i]*BigInt(effectiveOffsetRaw);if(p< -I64MAX||p>I64MAX)throw new RangeError('Native normalization product outside admitted signed64 subset');const rounded=p+(p<0n?-(norm/2n):norm/2n);if(rounded< -I64MAX||rounded>I64MAX)throw new RangeError('Native roundedproduct overflow');offset[keys[i]]=norm===0n?delta[keys[i]]:i32(rounded/norm);}
 const candidate={x:(target.x+offset.x)|0,y:(target.y+offset.y)|0,z:(target.z+offset.z)|0};const dx=(candidate.x-current.x)|0,dz=(candidate.z-current.z)|0,dot=BigInt(dx)*BigInt(delta.x)+BigInt(dz)*BigInt(delta.z);if(dot< -I64MAX||dot>I64MAX)throw new RangeError('Native XZ dot outside admitted signed64 subset');
 return {requestedBeforeProjection:dot<1n?{...current}:candidate,clampedToCurrent:dot<1n,normalizedOffset:offset,actorPositionCommitted:false as const,arrivalResultKnown:false as const};
}
