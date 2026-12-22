import {terrainBlocks} from './web/terrain-data.js'

// Adjacent vertices tend to share high bytes, and most triangle indices
// differ by very little. Store signed deltas modulo 65536 in separate
// low/high byte planes so gzip sees long runs of the same values.
export function packTerrain(source,batches){
  const out=Buffer.allocUnsafe(source.length)
  terrainBlocks(batches,source.length,(offset,width,rows)=>{
    let pos=offset
    for(let col=0;col<width;col++){
      let previous=0
      for(let i=0;i<rows;i++){
        const at=offset+2*(i*width+col)
        const value=source[at]|source[at+1]<<8
        const delta=(value-previous)<<16>>16
        const encoded=(delta<<1)^(delta>>15)
        out[pos]=encoded
        out[pos+rows]=encoded>>>8
        previous=value
        pos++
      }
      pos+=rows
    }
  })
  return out
}
