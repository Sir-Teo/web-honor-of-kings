import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {portraitAnchors,portraitSources} from '../web/assets/portrait-anchors.js'

test('the 5v5 target display keeps the APK button order and untrimmed ring sprites',()=>{
  assert.equal(portraitAnchors.size,48)
  assert.deepEqual(portraitAnchors.link,{width:.28,direction:6.17})
  assert.deepEqual(portraitAnchors.centers,[[-200,357],[-254,318],[-305,276],[-348,223],[-384,163]])
  for(const key of ['c9794fc67bdc8d91','29fa469b5bbe89bd','3472378f2620d15a','83b04b8c7160ae2a',
    'd3c3a61c213611aa','ddba97042f5ea4f7','f6da4c4ca4378ed6'])
    assert.match(portraitSources[key],/^[0-9a-f]{64}$/)
  const line=readFileSync('web/assets/portrait-link.png')
  assert.deepEqual([line.readUInt32BE(16),line.readUInt32BE(20)],[2,12])
  for(const [name,side] of [['back',118],['hp',118],['lock',156]]){
    const png=readFileSync('web/assets/portrait-'+name+'.png')
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[side,side])
  }
})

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
  assert.deepEqual(sources['radio-objectives.png'],{
    atlas:'012_Battle_GroupCommon_Atlas_LOD3',rect:[614,163,651,200],
    sprite:'Battle_GM_WildMonster',form:'battle/signal-form'
  })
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
      'Battle_bgHp_Select','Battle_bgHp_Select2','Battle_Soldier_Select','Battle_bgHp_Value2','Battle_bgHp','Battle_Hpline','Battle_BuleMp','Battle_BGYellowHp','Battle_whiteHp','bl_soldier_empty','nl_monster_empty','bl_organ_empty','Battle_whiteHp2','bl_soldier_self','nl_dragon','nl_monster','bl_organ_shield',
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

test('the Quick Buy warning uses the Equipment button artwork from the battle form',()=>{
  const file='shop-blocked.png'
  const sprite=JSON.parse(readFileSync('web/assets/sources.json'))[file]
  assert.equal(sprite.form,'battle/signal-form')
  assert.equal(sprite.sprite,'Battle_Img_TanHao')
  assert.deepEqual(sprite.rect,[44,258,63,277])
  const png=readFileSync('web/assets/'+file)
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[19,19])
})

test('battle equipment graphics match the shop form, three layouts and the shared battle atlas',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  const css=readFileSync('web/shop.css','utf8')
  assert.equal(sources['battle/shop'].key,'a9f107c3dbd457ed')
  assert.equal(sources['battle/shop-left'].key,'30f191ade273207e')
  assert.equal(sources['battle/shop-right'].key,'75fee9db87d6c284')
  for(const [key,sprite,width,height] of [
    ['slot','Battle_Img_ZhuangBeiKuang',56,56],['select','Global_Img_Select',72,72],
    ['owned','BattleEquip_owned',20,20],['order','BattleEquip_Icon_PreBuy_new',37,37],
    ['active','BattleEquip_Icon_ZhuDong',27,20],['tab','Global_Frame_SelectBg3',126,91],
    ['pattern','BattleEquip_Img_HuaWen1',114,33],['background','Global_Bg_Diban2',10,10],
    ['frame','Global_Bg_Frame1',10,10],['blue','Global_Btn_Lv2Blue',119,48],
    ['gold','Global_Btn_Lv2Yellow',119,48],['flip','Battle_Btn_Shezhi',33,33],
    ['preview','Battle_Btn_Preview',37,37],['price','Battle_Icon_SkillNameBg',47,16],
    ['classic','Battle_Tradition',19,18],['classic-on','Battle_Tradition2',19,18],
    ['compact','Battle_Simple',19,18],['compact-on','Battle_Simple2',19,18],
    ['detailed','Battle_Detailed',19,18],['detailed-on','Battle_Detailed2',19,18],
    ['low','BattleEquip_Frame_Low',56,56],['mid','BattleEquip_Frame_Mid',56,56],
    ['high','BattleEquip_Frame_Hig',56,56],['send','BattleEquip_Btn_Send',46,26]
  ]){
    const file='gear-'+key+'.png',meta=sources[file]
    assert.equal(meta.form,'battle/shop')
    assert.equal(meta.atlas,'012_Battle_GroupCommon_Atlas_LOD3')
    assert.equal(meta.sprite,sprite)
    const [x,y,r,b]=meta.rect
    assert.deepEqual([r-x,b-y],[width,height])
    const png=readFileSync('web/assets/'+file)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
    assert.ok(css.includes(file),file)
  }
})
