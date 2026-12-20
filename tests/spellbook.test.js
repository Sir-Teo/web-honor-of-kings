import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {commonSkills} from '../web/common.js'
import {spellFrames} from '../web/spellbook.js'
import {spellMotion} from '../web/assets/spell-motion.js'

test('Form_AddedSkill opens and closes around the same anchors at each layout size',()=>{
  assert.equal(spellMotion.rate,60)
  const rest={transform:'translateX(0px)',opacity:1}
  for(const [part,offset] of Object.entries({back:-260,header:-40,grid:-68,detail:94})){
    for(const [width,scale] of [[640,.5],[1280,1],[1920,1]]){
      const hidden={transform:`translateX(${offset*scale}px)`,opacity:0}
      const enter=spellFrames(part,'FadeIn',width),exit=spellFrames(part,'FadeOut',width)
      assert.equal(enter.length,21)
      assert.equal(exit.length,22)
      assert.deepEqual(enter[0],hidden)
      assert.deepEqual(enter.at(-1),rest)
      assert.deepEqual(exit[0],rest)
      assert.deepEqual(exit.at(-1),hidden)
    }
  }
})

test('every common skill has a 420×240 replay timed to every second match tick',()=>{
  for(const key of Object.keys(commonSkills)){
    const buf=readFileSync(new URL(`../web/assets/demos/${key}.webp`,import.meta.url))
    assert.equal(buf.toString('ascii',8,16),'WEBPVP8X',key)
    assert.equal(buf.readUIntLE(24,3)+1,420,key)
    assert.equal(buf.readUIntLE(27,3)+1,240,key)
    let frames=0,elapsed=0
    for(let pos=12;pos<buf.length;){
      const size=buf.readUInt32LE(pos+4)
      assert.ok(pos+8+size<=buf.length,key)
      if(buf.toString('ascii',pos,pos+4)==='ANMF'){
        elapsed+=buf.readUIntLE(pos+8+12,3)
        frames++
        assert.equal(elapsed,Math.round(frames*1000/15),key)
      }
      pos+=8+size+(size%2)
    }
    assert.ok(frames>=15,key)
  }
})
