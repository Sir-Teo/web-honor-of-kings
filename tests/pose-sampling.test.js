import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Quaternion,Vector3} from '../web/lib/three.module.min.js'
import {animate,instantiate} from '../web/models.js'
import {heroes} from '../web/heroes.js'

const read=file=>JSON.parse(readFileSync(file))
const load=name=>read('web/assets/'+name+'.json')
const assignments=read('tools/clips.json')

test('bound hero channels reproduce every clip at source frames and between them',()=>{
  const q=new Quaternion(),q2=new Quaternion(),v=new Vector3(),v2=new Vector3()
  let clips=0,samples=0
  for(const id of [...heroes.map(h=>h.id),'legacy']){
    const {nodes}=load(id)
    const a=instantiate(nodes,[]),b=instantiate(nodes,[])
    for(const name of Object.keys(assignments[id])){
      const clip=load(id+'-'+name.toLowerCase()),{rows,rate,tracks}=clip
      clips++
      samples+=rows.length
      for(let i=0;i<rows.length;i++){
        // Play the same clip on two actors. Neither binding can point into
        // the other actor, including when the two frames wrap differently.
        animate(a,clip,i/rate,false,true)
        animate(b,clip,(i+.5)/rate)
        for(const [body,time] of [[a,i/rate],[b,(i+.5)/rate]]){
          const frame=body===a?Math.min(time*rate,rows.length-1):time*rate%Math.max(1,rows.length-1)
          const row=rows[Math.floor(frame)],next=rows[Math.floor(frame)+1]||row
          let j=0
          for(const [key,prop] of tracks){
            const rotation=prop==='quaternion'
            const expected=rotation
              ?q.fromArray(row,j).normalize().slerp(q2.fromArray(next,j).normalize(),frame%1)
              :v.fromArray(row,j).lerp(v2.fromArray(next,j),frame%1)
            if(!body.bones[key][prop].equals(expected))assert.fail([id,name,i,key,prop].join(' '))
            j+=rotation?4:3
          }
        }
      }
    }
  }
  assert.deepEqual([clips,samples],[363,18888])
})
