// Only the terrain loader requests this representation. Static hosts can
// serve the original scene.bin without any special configuration.
export const terrainType='application/x-hok-terrain-v1'

export const terrainFolder='./assets/terrain/'
export const groundTexture=quality=>quality==='high'?'ground-hd':'ground'

// Choose exactly one texture per material.
export function materialKeys(batches,quality){
  if(quality==='eco')for(const batch of batches)if(batch.low)batch.key=batch.low
  const keys=new Set(batches.map(b=>b.key))
  keys.delete('ground')
  return keys
}

// Static hosts have no content type to negotiate, so the Pages build
// marks its packed scene with this prefix instead.
export const packedPrefix='HOKTERR1'
function unwrap(buffer){
  const size=packedPrefix.length
  if(buffer.byteLength<size)return
  const head=new Uint8Array(buffer,0,size)
  return head.every((c,i)=>c===packedPrefix.charCodeAt(i))?buffer.slice(size):undefined
}

// The source alternates five 16-bit vertex attributes with one 16-bit
// index stream per material. Validate the layout before allocating scratch.
export function terrainBlocks(batches,bytes,visit){
  let offset=0
  for(const {count,indices} of batches){
    if(!Number.isSafeInteger(count)||!Number.isSafeInteger(indices)||count<0||indices<0||
        offset+count*10+indices*2>bytes)throw Error('Invalid terrain block')
    visit(offset,5,count)
    offset+=count*10
    visit(offset,1,indices)
    offset+=indices*2
  }
  if(offset!==bytes)throw Error('Incorrect terrain payload length')
}

// Reuse the response buffer for geometry. Only one material's vertices
// or indices need temporary storage, even on the high detail setting.
export function unpackTerrain(buffer,batches){
  const src=new Uint8Array(buffer)
  let scratch=new Uint16Array(0)
  terrainBlocks(batches,src.length,(offset,width,rows)=>{
    const length=width*rows
    if(scratch.length<length)scratch=new Uint16Array(length)
    let pos=offset
    for(let col=0;col<width;col++){
      let value=0
      for(let j=col;j<length;j+=width){
        const delta=src[pos]|src[pos+rows]<<8
        value+=(delta>>>1)^-(delta&1)
        scratch[j]=value
        pos++
      }
      pos+=rows
    }
    new Uint16Array(buffer,offset,length).set(scratch.subarray(0,length))
  })
  return buffer
}

export const terrainAccept=terrainType+', application/octet-stream;q=0.9'
export async function loadTerrain(url,batches,signal){
  const response=await fetch(url,{signal,headers:{Accept:terrainAccept}})
  if(!response.ok)throw Error('Missing terrain scene.bin')
  const bytes=await response.arrayBuffer()
  const packed=response.headers.get('content-type')===terrainType?bytes:unwrap(bytes)
  if(!packed)return bytes
  const layout=await batches
  signal?.throwIfAborted()
  return unpackTerrain(packed,layout)
}
