import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

test('shop HUD uses the equipment panel sprites and their slice borders',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const [key,sprite,width,height,border] of [
    ['entrance','Battle_Entrance',16,16,5],['coin','Battle_Icon_Gold',52,52,0],
    ['frame','Battle_icon_owned',39,39,0],['price','Battle_Frame_JiaGeBg',12,12,5],
    ['info','Global_Frame_JianBian2',100,10,2],['exchange','Battle_Img_Exchange',19,19,0]
  ]){
    const file='shop-'+key+'.png',meta=sources[file]
    assert.equal(sources[meta.form].key,'148ebd4a86362259')
    assert.equal(meta.atlas,'012_Battle_GroupCommon_Atlas_LOD3')
    assert.equal(meta.sprite,sprite)
    assert.equal(meta.border,border)
    const [x,y,right,bottom]=meta.rect,png=readFileSync('web/assets/'+file)
    assert.deepEqual([right-x,bottom-y],[width,height])
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
  }
})

test('team commands use the battle form sprites and the correct atlas dimensions',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['battle/signal-form'].key,'148ebd4a86362259')
  for(const [key,sprite] of Object.entries({
    attack:'Signal_Voice_Atk',retreat:'Signal_Voice_Def',gather:'Signal_Voice_Set',
    frame:'Battle_Img_YuanQuan',held:'Signal_Btn_Voice_Highlight',drag:'Battle_AttackOrgan_light',
    cd:'Signal_Btn_CD_ext',map:'Signal_Btn_OpenBigMap',alert:'Signal_Normal',
    missing:'Signal_Icon_XianShangXiaoShi2',coming:'Signal_Icon_ZaiLuShang2'
  })){
    const file=(['missing','coming'].includes(key)?'signal-':'ping-')+key+'.png',meta=sources[file]
    assert.equal(meta.form,'battle/signal-form')
    assert.equal(meta.atlas,'012_Battle_GroupCommon_Atlas_LOD3')
    assert.equal(meta.sprite,sprite)
    const [x,y,right,bottom]=meta.rect
    const png=readFileSync('web/assets/'+file)
    assert.ok(x>=0&&y>=0&&right<=2048&&bottom<=1024)
    assert.equal(png.readUInt32BE(16),right-x)
    assert.equal(png.readUInt32BE(20),bottom-y)
  }
})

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
