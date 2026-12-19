import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

test('combat HUD rectangles fit their APK textures and all required bars and states exist',()=>{
  for(const [name,required] of [
    ['bars',['Battle_greenHp_deduction','Battle_blueHp_sham','Battle_redHp_deduction','Battle_redHp_deductionHigh',
      'Battle_bgHp_Select','Battle_bgHp_Select2','Battle_Soldier_Select','Battle_bgHp_Value2','Battle_bgHp','Battle_Hpline','Battle_BuleMp','Battle_BGYellowHp','Battle_whiteHp','bl_soldier_empty','nl_monster_empty','bl_organ_empty','nl_dragon','nl_monster','bl_organ_shield',
      ...['green','red','blue'].map(c=>'Battle_'+c+'Hp_v44'),
      ...['base','anyingxianfeng','surpersoldier','organ'].flatMap(k=>['enemy','self'].map(s=>'bl_'+k+'_'+s))]],
    ['status',['Battle_MianYiDanCi_Tag','freeze','stun','silence','Battle_Wudi_Tag','Battle_WuliMianYi_Tag','controlled_immunity']]
  ]){
    const file='web/assets/'+name
    const atlas=JSON.parse(readFileSync(file+'.json'))
    const png=readFileSync(file+'.png')
    for(const key of required){
      assert.ok(atlas[key],key)
      const [x,y,w,h]=atlas[key]
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=png.readUInt32BE(16)&&y+h<=png.readUInt32BE(20),key)
    }
  }
})
