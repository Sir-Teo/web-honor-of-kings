"""Sprint and Purify mesh references, Sprint tints and Frenzy material motion."""
from zlib import crc32
from area_spells import animation
from effect_mesh import effect_mesh
from export import json,out,rig,source

def export_buff_spells():
    sprint='2449b491f6d0cac4'
    trail=effect_mesh('buff/trail',sprint,'b4437dc6e6fbc441','223c2663f00e9c44','723a5a2920c0d369')
    arc=effect_mesh('buff/arc','9cfb2d8d8e51bd57','43e9ad21b1860a07','09f33eea7b01e366','27cf6ebf15a61189')
    # Supply a flat APK particle plane for the billboard-only Frenzy effect.
    plane=effect_mesh('buff/plane','6ec601a5fc6f9ebe','3d9b845d4f1b967b','38423780aa3fd947','b95a49cccbaae829')
    nodes,_=rig(source('buff/trail/prefab',sprint))
    parts={v['name']:v for v in nodes.values()}
    trails=[]
    channels=[]
    for name in ['raylang_dunshan_a03','raylang_dunshan_a03 (1)']:
        trails.append({key:parts[name][key] for key in ['position','scale']})
        channels.extend((crc32(name.encode()),0x4100f6c6+(i<<28),0) for i in range(4))
    run=animation('sprint','4a7f3845d88bb811',channels,'buff')
    glow=animation('frenzy','6216aa4130f62fa9',[(550699139,646366601,0)],'buff')
    data=dict(trail=trail,arc=arc,plane=plane,trails=trails,run=run,glow=glow)
    (out/'buff-spells.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
