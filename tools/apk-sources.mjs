// Action files nest source records in objects and arrays. Control files
// also use flat key-to-hash maps. Keep each occurrence for conflict checks.
import {readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const assets=new URL('../web/assets/',import.meta.url)

export async function moduleSources(){
  const records={}
  for(const file of readdirSync(assets).filter(name=>name.endsWith('.js'))){
    const module=await import(new URL(file,assets))
    for(const [name,data] of Object.entries(module)){
      const sources=name.endsWith('Sources')?data:data?.sources
      if(sources!==undefined)visit(file+'#'+name,sources)
    }
  }
  return records

  function visit(path,entry){
    if(!entry||typeof entry!=='object'||!Object.keys(entry).length)throw Error('Invalid APK sources in '+path)
    if('key' in entry||'sha256' in entry||'package' in entry){
      records[path]=entry
      return
    }
    for(const [key,value] of Object.entries(entry)){
      const name=path+'.'+key
      if(typeof value==='string'){
        // joystick.py and battle_info.py also read the English string table.
        const english=key==='3cd364534e742e9d'&&(path==='joystick.js#joystickSources'||path==='battle-info.js#infoSources')
        records[name]={key,sha256:value,package:english?'2000000000':'0'}
      }else visit(name,value)
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await moduleSources()))
}
