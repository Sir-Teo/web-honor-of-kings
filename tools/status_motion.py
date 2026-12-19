"""Battle health-bar control badge scale and label activation curves."""
from area_spells import animation
from export import json,out

def export_status_motion():
    clips={}
    for color,key in [('red','d21de53940964763'),('purple','7c7a7c7d6e074900'),('gold','f7b391f94547cfd4')]:
        clips[color]=animation(color,key,[(1965507171,3,0),(2823077446,2086281974,0)],'status')
    (out/'status-motion.json').write_text(json.dumps(clips,separators=(',',':'),allow_nan=False)+'\n')
