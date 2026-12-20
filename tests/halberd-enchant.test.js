import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const asset=file=>JSON.parse(readFileSync(new URL('../web/assets/'+file+'.json',import.meta.url)))
const {enchant}=asset('lu-bu')

test('both mobile Lu Bu weapon prefabs share the enchanted blade and flash',()=>{
  const sources=asset('sources')
  for(const [name,n,triangles,life] of [['ms_2',220,178,30],['baodian',220,178,.3],['qiliu01',105,144,.5]]){
    const layer=enchant[name]
    assert.equal(layer.position.length,3*n)
    assert.equal(layer.rgba.length,4*n)
    assert.equal(layer.uv.length,2*n)
    assert.equal(layer.index.length,3*triangles)
    assert.ok(layer.index.every(j=>j>=0&&j<n))
    assert.equal(layer.life,life)
    assert.equal(layer.opacity[0][1],0)
    const ref=lod=>'lu-bu/enchant-lod'+lod+'/'+name+'/'
    for(const type of ['mesh','material',name==='baodian'?'_MainTex':'_MainTex1']){
      assert.ok(sources[ref(3)+type])
      if(name==='qiliu01')assert.ok(!sources[ref(4)+type])
      else assert.deepEqual(sources[ref(3)+type],sources[ref(4)+type])
    }
  }
  assert.deepEqual(enchant.ms_2.position,enchant.baodian.position)
  assert.notDeepEqual(enchant.ms_2.uv,enchant.baodian.uv)
})
