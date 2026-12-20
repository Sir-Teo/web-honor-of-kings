// Keep large binary tracks out of the synchronous match history. A denied
// database or exhausted disk quota must never interrupt the results screen.
const recent=new Map()

function access(mode,request){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('hok.map-replays',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('tracks')
    open.onerror=open.onblocked=()=>reject()
    open.onsuccess=()=>{
      const db=open.result
      try{
        const tx=db.transaction('tracks',mode)
        tx.onabort=()=>reject()
        const result=request(tx.objectStore('tracks'))
        tx.oncomplete=()=>resolve(result.result)
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}

export function saveReplay(key,track,limit){
  recent.set(key,track)
  if(recent.size>2)recent.delete(recent.keys().next().value)
  access('readwrite',store=>{
    const write=store.put(track,key)
    const keys=store.getAllKeys()
    keys.onsuccess=()=>{
      for(const id of keys.result.slice(0,-limit))store.delete(id)
    }
    return write
  }).catch(()=>{})
}

export async function loadReplay(key){
  return recent.get(key)??access('readonly',store=>store.get(key)).catch(()=>null)
}
