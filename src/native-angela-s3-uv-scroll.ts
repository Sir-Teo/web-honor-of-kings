/** Conditional NcUvAnimation scalar consumer; no asset/runtime identity or lifecycle admission. */
export const NATIVE_ANGELA_S3_UV_PROOF={url:'/reference/native-projectiles/angela-s3-uv-scroll.json',sha256:'668841a6174033ced80499b234a5f65803e8c3ea560e36cd9d400fe074e63cb6'} as const;
export const NATIVE_ANGELA_S3_UV_SOURCE={className:'NcUvAnimation',directScriptIdentityProved:false,speed:[1,0],tiling:[2,1],authoredOffset:[.2220458984375,0],repeat:true,smoothDelta:false,fixedTileSize:false} as const;
/** Caller supplies current offsets and resolved native timer delta, after conditional class/material admission. No reset/time-origin policy is supplied. */
export function stepNativeAngelaS3UvOffset(offset:readonly[number,number],nativeTimerDelta:number):[number,number]{
 if(!Array.isArray(offset)||offset.length!==2||![...offset,nativeTimerDelta].every(Number.isFinite))throw new Error('Explicit finite offsets and native timer delta required');
 const dt=Math.fround(nativeTimerDelta);
 return offset.map((value,i)=>{const v=Math.fround(Math.fround(dt*NATIVE_ANGELA_S3_UV_SOURCE.speed[i])+Math.fround(value));if(!Number.isFinite(v))throw new Error('Finite float32 scalar branch required');return Math.fround(v%1);}) as [number,number];
}
