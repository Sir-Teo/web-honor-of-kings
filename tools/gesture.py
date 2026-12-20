"""12.1.1.10 gesture lessons and the two mirrored skill control sprites."""
from struct import pack
from ban_pick import atlas_sheet
from export import UnityPy,decode,source,sources,out,json


def export_gestures():
    guide=atlas_sheet('gesture/guide','fab55169e8796c7c','c1ae4af073d257f6',
                      '015_Guide_GroupCommon_Atlas_LOD3',1024,512)
    guide('wheel-quarter.png','BtatleS_kilClursroBGBule_Hlaf_ext',77,77)
    guide('cancel-quarter.png','BtatleS_kilClancleAre_aHalf_ext',63,63)
    guide('wheel-glow.png','BtatleB_g_Tsihi1_ext',39,39)
    hand=atlas_sheet('gesture/hand','ef3c00885dac4e43','13bf82dc61958c0a',
                     'TranslationalControl',512,512)
    hand('wheel-hand.png','TranslationalControl_0',300,482)
    result={}
    for lesson,key,clip,count in [
        ('first','ff5634174d85812c','a01e3830328b2999',276),
        ('second','80869792527deba4','a30489b791948739',272),
        ('cancel','c58899f9f721b69a','82c1f92bd05a1678',245)
    ]:
        form=source('gesture/'+lesson+'/form',key)
        animation=source('gesture/'+lesson+'/motion',clip)
        obj,=[o for o in UnityPy.load(animation).objects if o.type.name=='AnimationClip']
        assert pack('<q',obj.path_id) in form
        for image in ('Battle_SkillCursorBGBlue_Half_ext','Battle_SkillCancelArea_Half_ext',
                      'Battle_rockingBar','Battle_Bg_Tishi1_ext','TranslationalControl'):
            assert (image+'.png').encode() in form
        objects=list(UnityPy.load(form).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        rects={names[r.m_GameObject.path_id]:r for r in
               (o.read(check_read=False) for o in objects if o.type.name=='RectTransform')}
        widths={n:int(rects[n].m_SizeDelta.x) for n in ['SkillCursor','Cursor','CancelSkill','Highlight','hand']}
        assert list(widths.values())==[210,71,114,124,300]
        assert abs(rects['hand'].m_LocalRotation.y)==1 and rects['hand'].m_SizeDelta.y==482
        c=decode(bytes(144)+obj.get_raw_data(),{},ui=True)
        assert c['rate']==60 and len(c['rows'])==count
        keys=[]
        for path,kind in c['tracks']:
            if kind=='scale':
                assert path.endswith('/Present')
                keys.extend(['scale','scaleY','scaleZ'])
            else:
                name,prop=path
                keys.append(name.rsplit('/',1)[-1]+'.'+prop)
        def frame(row):
            r=dict(zip(keys,row,strict=True))
            # Second lesson positions the hand in Center coordinates.
            # Normalize both hand paths relative to the wheel center.
            def xy(node):
                offset=rects['SkillCursor'].m_AnchoredPosition
                return [round(r[node+'.m_AnchoredPosition.'+a]-
                              (getattr(offset,a) if lesson=='second' and node=='hand' else 0),2) for a in 'xy']
            def value(k):return round(r[k],3)
            return [value('scale'),value('SkillCursor.m_Alpha'),value('CancelSkill.m_Alpha'),
                    *xy('Cursor'),*xy('hand'),value('hand.m_Color.a'),
                    value('SkillCursor.m_Color.r') if lesson=='cancel' else .17]
        result[lesson]=dict(rate=c['rate'],handScale=round(rects['hand'].m_LocalScale.x,3),
                            frames=list(map(frame,c['rows'])))
    result['widths']=widths
    (out/'gesture.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
