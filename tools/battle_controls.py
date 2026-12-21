"""Standalone 12.1.1.10 battle sprites with their original transparent margins."""
from export import Image,UnityPy,out,source,sources,texture2ddecoder

def export_controls():
    # Match the detached streams by dimensions and imagery. The level textures
    # have gaps at 60, 90 or 120 degrees, beginning at twelve o'clock.
    for name,asset,record,key in [
        ('attack','commonAttack','6f7096a4dd595d62','6dd1e4929f61dc1f'),
        ('stick','rockingBar','e25965b2b0a3df3f','644f71b0f66c7039'),
        ('stick-base','rockingBarBg_Half','4b73aa93b939e704','73f14f4e41fc1b8f'),
        ('skill-frame','skillFrameBg_new','c8caec845a099237','e7f46f9c55557dae'),
        ('skill-rank-3','SkillLevel3','9a0a0254c8fd48cf','577ce2752529482f'),
        ('skill-rank-4','SkillLevel4','63ccda9451a37dbd','d4c0e64b069c4951'),
        ('skill-rank-6','SkillLevel6','0d3ec0ea3f20b687','47bddd3a35ddb855')
    ]:
        export_sprite('Battle_'+asset,record,key,name+'.png')

    # Standalone objective announcements, visually matched to the detached
    # 100px portraits and the short version of the blue notification strip.
    export_sprite('Battle_KillNotify_Blue_Soldier','d0d2531b02037ea1','4081af2292e7e25d','notify-soldier.png')
    export_sprite('kn_Tower','f6af127f64dd5c71','a15e633d5318f446','notify-tower.png')
    export_sprite('Battle_KillNotify_Bg_Mini_Blue','e595883c1755a1e4','4197c5f173bef62a','notify-mini-blue.png')
    export_rank_icons()
    export_pause_icons()
    export_skill_tips()
    export_layout()
    export_practice()
    export_status_icons()
    export_hero_camera()
    export_auto_purchase()

def export_auto_purchase():
    """Resolve AutoBuyEquipAni and its socket on the hero HP display."""
    from struct import unpack_from
    from export import decode,json
    def objects(name,key):
        return {o.path_id:o for o in UnityPy.load(source('auto-purchase/'+name,key)).objects}
    bar=objects('health','c3ea773931f200bb')
    # The level ring is on SoulFore. The two shield components point to
    # distinct strips in the same UI3D atlas as the item-specific rings.
    for name,sprite in [('SoulFore','Battle_Experience'),('Shield','bl_base_shield_1'),
                        ('ShieldMagic','bl_base_shield_2'),('RecoveryBlood','Battle_Hp_recovery')]:
        obj,=[o.read() for o in bar.values() if o.type.name=='GameObject' and o.read().m_Name==name]
        assert any(sprite.encode() in bar[c.component.path_id].get_raw_data() for c in obj.m_Component)
    positions={}
    for o in bar.values():
        if o.type.name!='Transform':continue
        t=o.read()
        if not t.m_Father.path_id:continue
        parent=bar[t.m_Father.path_id].read()
        if bar[parent.m_GameObject.path_id].read().m_Name=='Blood_Bar_Hero':
            positions[bar[t.m_GameObject.path_id].read().m_Name]=t.m_LocalPosition
    start=positions['BloodHud'].x
    anchor=positions['AutoBuyEquipRefPos']
    prefab=objects('prefab','5bf1852369eaf5cd')
    animation,=[o.read(check_read=False) for o in prefab.values() if o.type.name=='Animation']
    assert prefab[animation.m_GameObject.path_id].read().m_Name=='AutoBuyEquipAni'
    picture,=[o for o in prefab.values() if o.type.name=='MonoBehaviour']
    raw=picture.get_raw_data()
    assert prefab[unpack_from('<q',raw,4)[0]].read().m_Name=='EquipPic'
    size=unpack_from('<2i',raw,104)
    assert size==(64,64)
    data=source('auto-purchase/animation','97453a9d6521debc')
    obj,=UnityPy.load(data).objects
    assert animation.m_Animation.path_id==obj.path_id and b'AutoBuyEquip' in data
    clip=decode(data,{},ui=True)
    assert clip['rate']==60 and len(clip['rows'])==62
    assert clip['tracks'][:2]==[['EquipPic','position'],[('EquipPic','material._Color.a'),'scalar']]
    assert all(r[2]==0 and r[4:]==[1,1,1] for r in clip['rows'])
    # Store offsets from the left end of the fill in prefab units. The
    # final row duplicates the invisible sample at one second.
    frames=[[round(anchor.x+x-start,5),round(anchor.y+y,5),a] for x,y,_,a,*rgb in clip['rows']]
    assert frames[-1]==frames[-2]
    result=dict(rate=clip['rate'],size=size[0],span=round(positions['BloodBack'].x-start,5),frames=frames[:-1])
    (out/'auto-purchase.json').write_text(json.dumps(result,separators=(',',':'))+'\n')

def export_hero_camera():
    from struct import pack
    for file,name,record,pixels,button in [
        ('viewer-camera.png','HeroInfo_Btn_CameraFull','a490c63a7629d5df','9160717b230c48c1',None),
        ('viewer-body.png','HeroInfo_Icon_QuanSheng','311b0ee5c3dc22dd','267341acf427a955','2bcc7ee519ceb094'),
        ('viewer-close.png','HeroInfo_Icon_TeXie','416c7f47b34831f4','434e679c31e027d3','c003d25592c0c865')
    ]:
        export_sprite(name,record,pixels,file)
        # The two ETC masks share the same outline. The inner figure and
        # amount of the platform visible distinguish the detached streams.
        sources[file]['match']='visual'
        if button:
            prefab=source(name+'/control',button)
            sprite=next(o for o in UnityPy.load(source(name,record)).objects if o.type.name=='Sprite')
            assert pack('<q',sprite.path_id) in prefab
            assert next(o for o in UnityPy.load(prefab).objects if o.type.name=='GameObject').read().m_Name==name

def export_layout():
    from apk_fields import components
    # Check the editor artwork on its actual image component.
    form=source('Form_SkillButtonCustom','510487f86361368d')
    assert any(path.endswith('/panelUISlot/Image') and data.get('m_Sprite',{}).get('m_PathID')==7939843846340784841
               for path,_,data in components(UnityPy.load(form).objects))
    export_skill_positions()
    export_sprite('SkillButtomCustom_Bg_Huawen2','aa6f3455f8e34c37','a3a0719991028e39','layout-detail.png')
    # Both Customization sprites have the same alpha mask. Match by appearance.
    export_sprite('Customization','c2245bbf90cf13b4','25e61f97576de95e','layout-edit.png')

def export_skill_positions():
    from apk_fields import components
    from export import json
    form=source('touch/skill-anchors','5c550cc28ebb5789')
    prefix='Form_Battle_Part_SkillBtn/Center/AtkSkill/'
    anchors={name[len(prefix):]:data for name,obj,data in components(UnityPy.load(form).objects)
             if obj.type.name=='RectTransform' and name.startswith(prefix)}
    def point(path,anchor=(1,0)):
        node=anchors[path]
        assert all(tuple(node[key].values())==anchor for key in ['m_AnchorMin','m_AnchorMax'])
        assert tuple(node['m_Pivot'].values())==(.5,.5)
        return [round(node['m_AnchoredPosition'][k],3) for k in 'xy']
    def slot(i):
        key=f'SkillPos/Skill3Pos{i}'
        assert point(key)==point(f'SkillBtn{i}')
        assert tuple(anchors[key]['m_SizeDelta'].values())==(95,95)
        return dict(center=point(key),learn=point(f'SkillBtn{i}/LearnBtn',(.5,.5)))
    data=dict(diameter=95,attack=point('NormalSkillBtnGroup/AtkBtn'),skills=[slot(i) for i in range(1,4)])
    (out/'skill-anchors.js').write_text('export const skillAnchors='+json.dumps(data,separators=(',',':'))+'\n')

def export_status_icons():
    # Match the detached 46px RGBA status art to the existing 128px
    # skill illustrations and the named sprites in the same package.
    for name,record,key in [
        ('10501','ba99383b28fb93f5','088ee87b5a0a60bb'),
        ('14202','85c30c62b75cba12','96b0153284565b10'),
        ('16901','a3eef5c091646065','a9ac4ec4dbe6743e'),
        ('16911','ff136aba4d6cf2c5','ca05ff3258ad6cb8'),
        ('53809','e121d6d7138c355c','2fd7fcf19df88b74')
    ]:
        export_sprite(name,record,key,'status-'+name+'.png')

def export_practice():
    # The two target-and-arrow sprites are visual matches among the 46px
    # RGBA streams. Use the pale version on navy and the blue version on gold.
    export_sprite('Icon_practice_light','5131f73e63a0ead8','84afd027d68f7dd8','practice-light.png')
    export_sprite('Icon_practice_Dark','a7613de71554208e','99cca8762b2824d9','practice-dark.png')


def export_rank_icons():
    # These ten 68x104 streams share dimensions. Match the gold, EXP,
    # crossed swords, bars and first-place symbols by appearance.
    for name,asset,record,key in [
        ('gold','Eco','07146f73b58f8a79','be60c96c6c1d97b9'),
        ('level','EXP','92f0819f00dfb65c','1eca7bc10c5bd498'),
        ('kda','kda','d81d67de8a90c0d5','152eec7ca729eed0'),
        ('damage','FightData','4b88fa6879834ce0','2f56bce19d7defaa'),
        ('rank','TotalRank','c9b2e731bba44983','1d8aaea92fdece51')
    ]:
        export_sprite('Battle_Icon_'+asset,record,key,'compare-'+name+'.png')

def export_pause_icons():
    # Match detached streams by dimensions and appearance. The 45px
    # settings gear shares its size with a sword and a mail envelope.
    for asset,record,key,file in [
        ('Battle_Icon_JiNeng','e4aab4f8f607c45a','c4ea5299964d039e','pause-skills.png'),
        ('Battle_Icon_ShuXing','97467982a5a6a0c1','64dadb8ef6f1ce42','pause-stats.png'),
        ('Lobby_New_Btn_Setting','baef2211e82603c2','b68abd1864e6c9e1','pause-settings.png')
    ]:
        export_sprite(asset,record,key,file)
        sources[file]['match']='visual'

def export_skill_tips():
    # Rounded lower corners match the 34 / 38 / 34 / 4 slice margins.
    export_sprite('Global_Frame_TipsBg2','bb13c14889ab83fd','88e0af2b5a590aa9','skill-tip.png')
    sources['skill-tip.png']['match']='visual'
    export_sprite('Ingame_Tips_Bg','f9b6bfa50b516f8a','4a49e10fd8a862f6','skill-header.png')
    sources['skill-header.png']['match']='visual'

def export_sprite(asset,record,key,file):
    objects=UnityPy.load(source(asset,record)).objects
    sprite=next(o.read() for o in objects if o.type.name=='Sprite')
    obj=next(o for o in objects if o.type.name=='Texture2D')
    tex=obj.read()
    assert sprite.m_RD.texture.path_id==obj.path_id and tex.m_Name==asset
    size=tex.m_Width,tex.m_Height
    assert size==(sprite.m_Rect.width,sprite.m_Rect.height)
    data=source(file,key)
    length=tex.m_CompleteImageSize
    if len(data)!=length:
        assert len(data)==(length+15)//16*16 and not any(data[length:])
        data=data[:length]
    if tex.m_TextureFormat in (47,50):
        pixels=(texture2ddecoder.decode_etc2a8(data,*size) if tex.m_TextureFormat==47
                else texture2ddecoder.decode_astc(data,*size,6,6))
        image=Image.frombytes('RGBA',size,pixels,'raw','BGRA')
    else:
        assert tex.m_TextureFormat==4
        image=Image.frombytes('RGBA',size,data)
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/(file))

def export_cooldown_flash(objects,panel,ring,glow):
    """CD_Star gates two centered, single-burst emitters on the skill button."""
    from struct import pack
    from level_up import particle_layer
    from export import decode,json,texture
    def component(node,kind):
        go=objects[node.m_GameObject.path_id].read()
        obj,=[objects[c.component.path_id] for c in go.m_Component
              if objects[c.component.path_id].type.name==kind]
        return obj
    def asset(label,key):
        data=source('skill-flash/'+label,key)
        obj,=UnityPy.load(data).objects
        return obj
    clip=asset('start','3534aece4796ef79')
    assert pack('<q',clip.path_id) in component(panel,'Animation').get_raw_data()
    c=decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    assert c['tracks']==[[('CD_Star/UI_anjian_01','m_IsActive'),'scalar']]
    end=c['rows'].index([0])/c['rate']
    layers=[]
    for node,name,mat,tex,image in [
        (ring,'ring','d8ecaa1d0a010a09','15bb7954e7a407f7','skill-flash.png'),
        (glow,'glow','904d53fec2078477','f2de855b20898ade','barrage-halo.png')
    ]:
        material=asset(name+'-material',mat)
        record=asset(name+'-texture',tex)
        assert pack('<q',material.path_id) in component(node,'ParticleSystemRenderer').get_raw_data()
        assert pack('<q',record.path_id) in material.get_raw_data()
        p=component(node,'ParticleSystem').read()
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,1,0,1)
        assert p.InitialModule.startSpeed.scalar==0 and not p.ShapeModule.enabled
        layer=particle_layer(p)
        a,b=layer['width']
        # Both size curves are linear from their initial size to zero.
        assert (a[0],b[0],b[1],a[3],b[2])==(0,1,0,-a[1],-a[1])
        color,final=layer['color']
        assert color[1:]==final[1:]
        layers.append(dict(image=image,life=layer['life'],size=round(a[1],3),
                           rgb=[round(v*255) for v in color[1:]],
                           alpha=[[round(t,5),round(v,5)] for t,v in layer['opacity']]))
    # Detached ETC2 circle stream matched visually. The glow is shared with
    # Angela's barrage, which references the very same Texture2D.
    texture('skill-flash.png','360c57a164700220',64,64)
    sources['skill-flash.png']['match']='visual'
    payload=dict(end=round(end,6),layers=layers)
    (out/'skill-flash.js').write_text('export default '+json.dumps(payload,separators=(',',':'))+'\n')
