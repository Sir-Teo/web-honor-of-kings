"""Read the 30 fps kill banner from the 12.1.1.10 battle form."""
import json
from struct import unpack_from
from export import UnityPy, out
from loading import prefab


def export_kill_notify():
    data, _, curves, _ = prefab('f81463b9aa4bc24d', 'Form_Battle_Part_KillNotify', 'notify')
    objects = list(UnityPy.load(data).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    tints, images, plates = {}, set(), set()
    for o in objects:
        if o.type.name=='MonoBehaviour':
            raw = o.get_raw_data()
            node = names.get(unpack_from('<q',raw,4)[0])
            if node in ('KillerNameText','VictimNameText') and len(raw) in (152,172):
                rgba = unpack_from('<4f',raw,44)
                assert rgba[3]==1
                tints[node] = '#%02x%02x%02x'%tuple(round(c*255) for c in rgba[:3])
            if node=='Red_Trail' and len(raw)==500:
                assert b'Battle_KillNotify_Dead.png' in raw
                images.add(node)
            if node.startswith('KillNotify_Bg_Big_') and b'Battle_KillNotify_Stage' in raw:
                images.add(node)
        elif o.type.name=='RectTransform':
            r = o.read()
            node = names[r.m_GameObject.path_id]
            if node=='KillerHead':
                diameter = r.m_SizeDelta.x
                assert diameter==r.m_SizeDelta.y==62
                offset = -r.m_AnchoredPosition.x
            if node.startswith('KillNotify_Bg_Big_'):
                plates.add((r.m_SizeDelta.x,r.m_SizeDelta.y))
    assert images=={'Red_Trail','KillNotify_Bg_Big_Blue','KillNotify_Bg_Big_Purple','KillNotify_Bg_Big_Orange'}
    (width,height), = plates
    assert (width,height,offset)==(568,52,198)
    rate = 30
    def banner(name,key):
        return curves('KillNotify_Sub',name,key,rate)
    main = banner('Common_2Head','c65a316ad4c1d0ed')
    assert main==banner('Common_2Head_Width','6dd8c7469f120930')
    low = banner('Common_2Head_low','8696f31a1475257a')
    tips = banner('Common_Tips','54f5fdf3064fe9ea')
    player = curves('PlayerID','PlayerID_A','f618885ea43a15b1',rate)
    assert player==curves('PlayerID','PlayerID_B','b9ff9b86cb6f1896',rate)
    assist = curves('AssistHeadList','Battle_Assist','1e024f190c450615',rate)

    # The remaining frames of the two-head clip keep all layers hidden.
    alpha = main['','m_Alpha']
    end = max(i for i,a in enumerate(alpha) if a>0)+1
    assert end==60 and alpha[:end+1]==tips['','m_Alpha'][:end+1]
    assert not any(low['','m_Alpha'][end:])
    def name_track(node):
        x = player[node,'m_AnchoredPosition.x']
        # Track displacements from the hold pose to fit translated names.
        return [round(v-x[rate],5) for v in x]
    assert name_track('KillerName')==[-v for v in name_track('VictimName')]
    tracks = dict(alpha=alpha, low=low['','m_Alpha'], assists=assist['','m_Alpha'],
                  slash=main['Red_Trail','scaleY'], slashAlpha=main['Red_Trail','m_Alpha'],
                  distance=name_track('VictimName'), killer=player['KillerName','m_Alpha'],
                  victim=player['VictimName','m_Alpha'])
    assert all(len(values)>end for values in tracks.values())
    motion = dict(rate=rate, width=width, height=height, diameter=diameter, offset=offset,
                  blue=tints['VictimNameText'], red=tints['KillerNameText'],
                  **{k:v[:end+1] for k,v in tracks.items()})
    (out/'notify-motion.js').write_text('export const notifyMotion='+json.dumps(motion,separators=(',',':'))+'\n')
