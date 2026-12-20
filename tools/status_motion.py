"""Battle health-bar control badge scale and label activation curves."""
from area_spells import animation
from export import UnityPy,json,out,source
from level_up import particle_layer


def attribute_hud(name,key,sprite):
    """Read just the SpecialBuffIcon subtree. Other badges reuse zhadian_01."""
    data=source('status/'+name+'/attributes',key)
    objects={o.path_id:o for o in UnityPy.load(data).objects}
    def node(transform):
        return objects[transform.m_GameObject.path_id].read()
    def child(parent,name):
        transforms=(objects[ptr.path_id].read() for ptr in parent.m_Children)
        return next(t for t in transforms if node(t).m_Name==name)
    def components(transform,kind):
        parts=(objects[c.component.path_id] for c in node(transform).m_Component)
        return (part for part in parts if part.type.name==kind)
    transforms=(o.read() for o in objects.values() if o.type.name=='Transform')
    icon=next(t for t in transforms if node(t).m_Name=='SpecialBuffIcon')
    assert any(sprite in p.get_raw_data() for p in components(icon,'MonoBehaviour'))
    root=objects[icon.m_Father.path_id].read()
    back=child(root,'BloodBack').m_LocalPosition
    position=icon.m_LocalPosition
    count=child(icon,'txtCout')
    foreground=child(count,'txtCout_Sub')
    def label(t):
        return list(next(components(t,'TextMesh')).get_raw_data()[-4:])
    fx=next(components(child(icon,'zhadian_01'),'ParticleSystem')).read()
    layer=particle_layer(fx)
    assert abs(fx.lengthInSec-layer['life'])<1e-5
    assert fx.InitialModule.startSpeed.scalar==0 and fx.simulationSpeed==1
    offset=count.m_LocalPosition
    # BloodBack is the right end on the hero and the left end on the boss.
    span=back.x-child(root,'BloodHud').m_LocalPosition.x if name=='hero' else -2*back.x
    return dict(span=round(span,4),gap=round(position.x-abs(back.x),4),
                rise=round(position.y-back.y,4),count=[round(offset.x,3),round(-offset.y,3)],
                ink=label(foreground),outline=label(count)),layer


def attribute_motion():
    hero,layer=attribute_hud('hero','c3ea773931f200bb',b'Battle_attack_increase')
    boss,other=attribute_hud('boss','35f22d72c79d3be8',b'Battle_defense_increase')
    assert layer==other
    return dict(hero=hero,boss=boss,pulse=layer)

def export_status_motion():
    clips={}
    for color,key in [('red','d21de53940964763'),('purple','7c7a7c7d6e074900'),('gold','f7b391f94547cfd4')]:
        clips[color]=animation(color,key,[(1965507171,3,0),(2823077446,2086281974,0)],'status')
    clips['attribute']=attribute_motion()
    (out/'status-motion.json').write_text(json.dumps(clips,separators=(',',':'),allow_nan=False)+'\n')
