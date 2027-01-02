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

export const motionAccept=motionType+', application/json;q=0.9'
export async function loadMotion(url){
  const response=await fetch(url,{headers:{Accept:motionAccept}})
  if(!response.ok)throw Error('Missing animation '+url)
  const bytes=new Uint8Array(await response.arrayBuffer())
  // The Pages build stores packed clips under the original JSON names. A
  // static host cannot label them, but their header opens with an array
  // and an exported clip is always an object.
  if(response.headers.get('content-type')===motionType||bytes[0]===91)return unpackMotion(bytes)
  return JSON.parse(new TextDecoder().decode(bytes))
}

// The actor cache survives match changes. Store constant channels just once
// and retain changing ones at export precision, including the sign of zero.
export function compactMotion(clip){
  const {rows}=clip,count=rows.length
  if(count<4)return clip
  const first=Float64Array.from(rows[0]),moving=[]
  for(let i=0;i<first.length;i++){
    for(let frame=1;frame<count;frame++){
      if(!Object.is(first[i],rows[frame][i])){
        moving.push(i)
        break
      }
    }
  }
  const columns=Uint32Array.from(moving)
  const values=new Int32Array((count-1)*columns.length)
  let p=0
  for(let frame=1;frame<count;frame++){
    if(rows[frame].length!==first.length)return clip
    for(let j=0;j<columns.length;j++){
      const value=rows[frame][columns[j]],n=Math.round(value*sampleScale)
      // Static hosts may serve higher-precision JSON. Never quantize it.
      if(n/sampleScale!==value||Math.abs(n)>=2147483648)return clip
      values[p++]=Object.is(value,-0)?-2147483648:n
    }
  }
  return {...clip,...motionFrames(first,columns,values,count)}
}

function motionFrames(first,columns,values,count){
  function read(index,out=new Float64Array(first.length)){
    out.set(first)
    if(index){
      let p=(index-1)*columns.length
      for(let j=0;j<columns.length;j++){
        const n=values[p++]
        out[columns[j]]=n===-2147483648?-0:n/sampleScale
      }
    }
    return out
  }
  const rows=new Array(count)
  for(let i=0;i<count;i++)Object.defineProperty(rows,i,{
    enumerable:true,get:()=>read(i)
  })
  return {rows,read,first,columns}
}
