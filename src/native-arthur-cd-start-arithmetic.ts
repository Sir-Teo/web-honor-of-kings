/** Source2c48e40..f98 only, after actual cached CD and caller arguments resolved. */
export function nativeArthurCdStartArithmeticPrepared(input:{cache:number;ratio:number;elapsed:number;override:number}){
 const{cache,ratio,elapsed,override}=input;
 for(const x of[cache,ratio,elapsed,override])if(!Number.isInteger(x)||x<0||x>2147483647)throw new RangeError('Prepared nonnegative native int32 inputs required');
 const scaled=ratio>0?Number(BigInt.asIntN(32,BigInt(cache)*BigInt(ratio)/10000n)):cache;
 let remaining=Math.max((scaled-elapsed)|0,0);
 if(override>0&&cache>0)remaining=override;
 return{cache,total:cache,remaining,ready:false};
}
