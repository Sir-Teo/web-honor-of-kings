"""Resolve the four edges and CanvasGroup controller of Flashing_RedHud."""
from struct import unpack_from
from zlib import crc32
from battle_controls import export_sprite
from export import UnityPy, decode, json, out, source, sources


def export_health_warning():
    data=source('low-health/form','148ebd4a86362259')
    objects={o.path_id:o for o in UnityPy.load(data).objects}
    nodes={o.path_id:o.read(check_read=False) for o in objects.values() if o.type.name=='GameObject'}
    def components(key,kind):
        return [objects[c.component.path_id] for c in nodes[key].m_Component
                if objects[c.component.path_id].type.name==kind]
    tree={}
    for obj in objects.values():
        if obj.type.name!='RectTransform':continue
        t=obj.read()
        node=nodes[t.m_GameObject.path_id]
        if node.m_Name=='Form_Battle' or node.m_Name.lower().startswith('flashing_red'):
            tree[node.m_Name]=t
    def one(name,kind):
        obj,=components(tree[name].m_GameObject.path_id,kind)
        return obj.read(check_read=False)
    def parent(name):
        return nodes[objects[tree[name].m_Father.path_id].read().m_GameObject.path_id].m_Name
    assert parent('Flashing_RedHud')=='Other' and parent('Flashing_Red')=='Flashing_RedHud'
    assert one('Flashing_Red','CanvasGroup').m_Alpha==0
    forms=components(tree['Form_Battle'].m_GameObject.path_id,'MonoBehaviour')
    assert any(len(o.get_raw_data())>60 and unpack_from('<2f',o.get_raw_data(),52)==(1136,640) for o in forms)
    def box(name):
        t=tree[name]
        return [round(v,4) for v in [t.m_SizeDelta.x,t.m_SizeDelta.y,t.m_AnchoredPosition.x,
            t.m_AnchoredPosition.y,t.m_LocalRotation.z,t.m_LocalScale.y]]
    assert box('Flashing_Red_UP')==[0,150,0,5,0,1]
    assert box('Flashing_red_Down')==[0,150,0,-5,0,-1]
    assert box('Flashing_red_Lift')==[640,-489,-18,-320,.7071,1]
    assert box('Flashing_red_Right')==[640,-489,18,320,.7071,1]
    assert parent('Flashing_red_Right1')=='Flashing_red_Right' and box('Flashing_red_Right1')[4]==1
    sprite='Battle_Flashing_Red_ext'
    for name in ('Flashing_Red_UP','Flashing_red_Down','Flashing_red_Lift','Flashing_red_Right1'):
        raw,=[o.get_raw_data() for o in components(tree[name].m_GameObject.path_id,'MonoBehaviour')
              if ('/'+sprite+'.png').encode() in o.get_raw_data()]
        tint=[round(x*255) for x in unpack_from('<4f',raw,44)]
        assert tint==[128,0,0,255]
    # White ETC2 strip, visually matched by its alpha falloff and clear top margin.
    export_sprite(sprite,'07d933a1b54fe4ec','f36ba13cc11ea6f7','low-health.png')
    sources['low-health.png'].update(match='visual',texture=sprite)
    control,=UnityPy.load(source('low-health/controller','87e02b9ff56dc386')).objects
    assert control.path_id==one('Flashing_RedHud','Animator').m_Controller.path_id
    anim=control.read(check_read=False)
    machine,=anim.m_Controller.m_StateMachineArray
    states=[s.data for s in machine.data.m_StateConstantArray]
    names=dict(anim.m_TOS)
    motion=dict(rate=60)
    for i,(phase,label,key) in enumerate([
            ('enter','Stat','ebf03951d98aef01'),('low','01','9c41a0960e5b127a'),
            ('critical','02','b25f98dca069605c'),('exit','Close','29d95dec5bda979e')],1):
        state=states[i]
        assert names[state.m_NameID]=='Rid_'+label and state.m_Speed==1
        assert state.m_Loop==(i in (2,3))
        blend_tree,=state.m_BlendTreeConstantArray
        leaf,=blend_tree.data.m_NodeArray
        data=source('low-health/'+phase,key)
        obj,=UnityPy.load(data).objects
        assert obj.path_id==anim.m_AnimationClips[leaf.data.m_ClipID].path_id
        clip=decode(data,{},ui=True)
        assert clip['tracks']==[[(crc32(b'Flashing_Red'),crc32(b'm_Alpha')),'scalar']]
        # These one-channel dense clips have a final repeated sample. Check the
        # stored stop time 60 bytes after the packed 16-bit sample buffer.
        count=len(clip['rows'])-2
        start=1580+((unpack_from('<I',data,144)[0]+3)&~3)-4
        dense=start+4+4*unpack_from('<I',data,start)[0]
        assert unpack_from('<IIIffII',data,dense)==(0,count+2,1,60,0,0,count+2)
        stop=unpack_from('<f',data,dense+28+2*(count+2)+60)[0]
        assert clip['rate']==60 and round(stop*clip['rate'])==count
        motion[phase]=[row[0] for row in clip['rows'][:count+1]]
    transition,=states[1].m_TransitionConstantArray
    tr=transition.data
    assert tr.m_HasExitTime and not tr.m_HasFixedDuration and tr.m_DestinationState==2
    assert not tr.m_ConditionConstantArray and tr.m_TransitionOffset==0
    motion.update(exitTime=round(tr.m_ExitTime,5),blend=round(tr.m_TransitionDuration,5))
    (out/'low-health.js').write_text('export const healthMotion='+json.dumps(motion,separators=(',',':'))+'\n')
