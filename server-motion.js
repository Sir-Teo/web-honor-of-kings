import {sampleScale} from './web/motion-data.js'

// Reorder frame-major samples so constant channels and slowly moving
// bones compress together. Fall back to JSON for any loss of precision.
export function packMotion({rate,tracks,rows,...other}){
  if(!Array.isArray(tracks)||!Array.isArray(rows)||!rows.length||!Number.isFinite(rate)||
     Object.keys(other).length)return
  const width=rows[0]?.length
  if(!width||!rows.every(row=>Array.isArray(row)&&row.length===width))return
  const header=Buffer.from(JSON.stringify([rate,tracks,rows.length,width])+'\n')
  const bytes=Buffer.allocUnsafe(header.length+5*width*rows.length)
  header.copy(bytes)
  let pos=header.length
  for(let i=0;i<width;i++){
    let previous=0
    for(let j=0;j<rows.length;j++){
      const sample=rows[j][i]
      let value=Math.round(sample*sampleScale)
      // Both endpoints must fit in 31 bits for a signed 32-bit delta.
      if(value/sampleScale!==sample||Math.abs(value)>=0x40000000)return
      if(sample<0||Object.is(sample,-0))value--
      const delta=value-previous
      previous=value
      let n=((delta<<1)^(delta>>31))>>>0
      while(n>=128){
        bytes[pos++]=128|(n&127)
        n>>>=7
      }
      bytes[pos++]=n
    }
  }
  return bytes.subarray(0,pos)
}
