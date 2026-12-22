// The canonical source is still the exported JSON. A static host can
// ignore the additional Accept type and serve the same URL unchanged.
export const motionType='application/x-hok-motion-v1'
export const sampleScale=100000

// The header keeps bone IDs as strings. Each column then stores signed
// deltas between adjacent samples as zigzag varints. Negative values are
// shifted by one to distinguish a negative zero in the source animation.
export function unpackMotion(bytes){
  const split=bytes.indexOf(10)
  if(split<0)throw Error('Missing animation header')
  const [rate,tracks,count,width]=JSON.parse(new TextDecoder().decode(bytes.subarray(0,split)))
  let pos=split+1
  if(!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(width)||width<=0||
     count*width>bytes.length-pos)throw Error('Invalid animation dimensions')
  const data=new Float64Array(count*width)
  for(let i=0;i<width;i++){
    let value=0
    for(let j=i;j<data.length;j+=width){
      let n=bytes[pos++]
      if(n>=128){
        n&=127
        let shift=7,b
        do{
          b=bytes[pos++]
          if(shift===28&&b>15)throw Error('Invalid animation delta')
          n|=(b&127)<<shift
          shift+=7
        }while(b>=128)
      }
      value+=(n>>>1)^-(n&1)
      data[j]=value===-1?-0:(value<0?value+1:value)/sampleScale
    }
  }
  if(pos!==bytes.length)throw Error('Incorrect animation payload length')
  const rows=Array.from({length:count},(_,i)=>data.subarray(i*width,(i+1)*width))
  return {rate,tracks,rows}
}

export async function loadMotion(url){
  const response=await fetch(url,{headers:{Accept:motionType+', application/json;q=0.9'}})
  if(!response.ok)throw Error('Missing animation '+url)
  if(response.headers.get('content-type')!==motionType)return response.json()
  return unpackMotion(new Uint8Array(await response.arrayBuffer()))
}
