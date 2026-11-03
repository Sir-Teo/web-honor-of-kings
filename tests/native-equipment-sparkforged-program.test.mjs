import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const proof=JSON.parse(read('public/reference/native-equipment/sparkforged-program.json'));
const rows=new Map(proof.rows.map(row=>[row.combineId,row]));
const program=id=>proof.programs.find(program=>program.key===rows.get(id).programKey);
const values=track=>Object.fromEntries(track.events[0].properties.map(prop=>[prop.name,prop.value]));

test('Sparkforged source keeps both admitted item groups and all ten original row/program byte carriers',()=>{
  for(const dependency of proof.dependencies)assert.equal(sha(read(dependency.path)),dependency.sha256);
  assert.deepEqual(proof.item.effects.map(effect=>[effect.dwID,effect.wUniquePassiveGroup]),[[911350,1135],[911359,11359]]);
  assert.deepEqual([...rows.keys()].sort(),Array.from({length:10},(_,index)=>911350+index));
  assert.equal(proof.programs.length,10);
  for(const row of rows.values()){
    const bytes=Buffer.from(row.rowBytesHex,'hex');assert.equal(bytes.length,1048);assert.equal(sha(bytes),row.rowSha256);assert.equal(bytes.readInt32LE(0),row.combineId);
    for(const fn of row.functions){
      assert.equal(fn.index,0);assert.equal(bytes.readInt16LE(0xb8),fn.type);
      for(const[field,start]of[['parameters',0xc0],['growth',0x10c],['extra',0x158]])assert.deepEqual(fn[field],fn[field].map((_,index)=>bytes.readInt32LE(start+index*4)));
    }
    assert.ok(program(row.combineId));
  }
  for(const program of proof.programs){const bytes=Buffer.from(program.bytesHex,'hex');assert.equal(bytes.length,program.bytes);assert.equal(sha(bytes),program.sha256);}
});

test('flat magical child and separate bounce chain retain different complete authored programs',()=>{
  const root=rows.get(911359),flat=rows.get(911358),chain=rows.get(911350);
  assert.deepEqual(root.functions[0].parameters,[911358,1,0,3,...Array(15).fill(0)]);
  assert.deepEqual(chain.functions[0].parameters,[911356,1,0,3,0,1,...Array(13).fill(0)]);
  assert.deepEqual(flat.functions[0].parameters,[10,400000,...Array(17).fill(0)]);
  assert.deepEqual(flat.functions[0].growth,[0,28572,...Array(17).fill(0)]);
  assert.equal(flat.functions[0].type,1);assert.equal(flat.fields.bAgeImmeExcute,0);
  const tracks=program(911358).tracks;assert.equal(tracks.length,2);
  assert.equal(tracks[1].eventClass,'AGE::SkillFuncInstant');assert.deepEqual(values(tracks[1]),{SkillFuncType:1});assert.equal(tracks[1].events[0].startMs,0);
  assert.equal(program(911351).tracks[1].eventClass,'AGE::BounceBulletDuration');
  assert.equal(program(911356).tracks[0].eventClass,'AGE::HitTriggerTick');
  assert.deepEqual(values(program(911356).tracks[0]),{targetId:0,SelfSkillCombineID_1:911354});
});

test('unresolved bounce/sound/material/beam properties remain uninterpreted while known values bind source bytes',()=>{
  assert.deepEqual(proof.unresolvedFieldClasses,['AGE::BounceBulletDuration','AGE::MoveBeamDuration','AGE::PlayMaterialEffectDuration','AGE::PlaySoundTick']);
  let unknown=0,known=0;
  for(const program of proof.programs){
    const bytes=Buffer.from(program.bytesHex,'hex');
    for(const track of program.tracks){
      const binding=proof.classRegistry.bindings.find(binding=>Number(binding.hash)===Number(track.typeHash));assert.equal(binding.name,track.eventClass);
      for(const event of track.events)for(const prop of event.properties){
        const raw=Buffer.from(prop.rawHex,'hex'),offset=prop.sourceByteOffset;
        assert.equal(bytes.readUInt8(offset),prop.index);assert.equal(bytes.readUInt32LE(offset+1),raw.length);
        assert.ok(bytes.subarray(offset+5,offset+5+raw.length).equals(raw));
        if(prop.unresolvedField){assert.ok(proof.unresolvedFieldClasses.includes(track.eventClass));assert.equal(prop.name,undefined);assert.equal(prop.value,undefined);unknown++;}
        else{assert.equal(typeof prop.name,'string');if(prop.nativeType==='int32'&&raw[0]===0)assert.equal(prop.value,raw.readInt32LE(1));known++;}
      }
    }
  }
  assert.ok(unknown>0&&known>0);
});
