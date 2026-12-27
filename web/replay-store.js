// Keep large binary tracks out of the synchronous match history. A denied
// database or exhausted disk quota must never interrupt the results screen.
const recent=new Map()
const database='hok.map-replays'
let queue=Promise.resolve()

// Quota recovery spans several IndexedDB transactions. Keep other tabs
// from reading a temporary gap or saving a track that rollback would evict.
async function locked(mode,run){
  let started=false
  try{
    const locks=globalThis.navigator?.locks
    if(locks)return await locks.request(database,{mode},()=>{
      started=true
      return run()
    })
  }catch(error){if(started)throw error}
  // Web Locks may be unavailable on a LAN preview or in a restricted tab.
  const work=queue.then(run)
  queue=work.catch(()=>{})
  return work
}

function access(mode,request){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open(database,1)
    let blocked=false
    open.onupgradeneeded=()=>open.result.createObjectStore('tracks')
    open.onerror=()=>reject()
    open.onblocked=()=>{blocked=true;reject()}
    open.onsuccess=()=>{
      const db=open.result
      // A blocked open can still succeed after the lock has been released.
      if(blocked)return db.close()
      try{
        const tx=db.transaction('tracks',mode)
        tx.onabort=()=>reject(tx.error)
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
  return locked('exclusive',()=>store(key,track,limit))
}

async function store(key,track,limit){
  // Chromium charges a put before crediting deletes in the same transaction.
  // Retain the evicted tracks until we know the new one actually fits.
  const evicted=[]
  for(;;){
    try{return void await write(key,track,limit)}
    catch(error){
      if(error?.name!=='QuotaExceededError'||evicted.length>=limit)break
      const oldest=await takeOldest().catch(()=>null)
      if(!oldest)break
      evicted.push({key:oldest.key,value:oldest.value})
    }
  }
  // A replay larger than the entire quota stays in memory. Restore the
  // newest tracks first in case storage is still tight.
  for(const entry of evicted.reverse()){
    await access('readwrite',store=>store.put(entry.value,entry.key)).catch(()=>{})
  }
}

function takeOldest(){
  return access('readwrite',store=>{
    const first=store.openCursor()
    first.onsuccess=()=>first.result?.delete()
    return first
  })
}

function write(key,track,limit){
  return access('readwrite',store=>{
    const write=store.put(track,key)
    const keys=store.getAllKeys()
    keys.onsuccess=()=>{
      for(const id of keys.result.slice(0,-limit))store.delete(id)
    }
    return write
  })
}

export async function loadReplay(key){
  return recent.get(key)??locked('shared',()=>access('readonly',store=>store.get(key))).catch(()=>null)
}
