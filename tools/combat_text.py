"""Export the mobile FloatText SDF glyphs and sampled TextMeshPro curves."""
import json, struct, zlib
from motion import decode
from export import source, out, Image, UnityPy, sources

# FloatTextperformance animates the symbol independently of the amount.
# The font maps pictograms to punctuation. The game supplies the character
# at runtime, so the event-to-symbol choices here are visual matches.
symbols={'critical':'#','tower':'(','plate':'<','gold':';','kill':'*','assist':'{'}

def icon_paths():
    data=source('float-text/prefab','ab89686d19cf9067')
    objs={o.path_id:o for o in UnityPy.load(data).objects}
    def read(ref):return objs[ref.path_id].read(check_read=False)
    paths={}
    def visit(node,path):
        paths[path]=zlib.crc32(path.encode())
        for ref in node.m_Children:
            child=read(ref)
            name=read(child.m_GameObject).m_Name
            visit(child,path+'/'+name if path else name)
    root,=[o.read() for o in objs.values() if o.type.name=='GameObject' and o.read().m_Name=='FloatTextperformance']
    visit(read(root.m_Component[0].component),'')
    assert paths['FloatText_Trans/Text']==641021384
    sources['float-text/prefab']['symbols']=symbols
    return [paths['FloatText_Trans/icon'+part] for part in ('','/Icon_Trans','/Icon_Trans/Icon')]

def icon_track(name,paths,offsets,rows):
    parent,trans,icon=paths
    def prop(key):return zlib.crc32(key.encode())
    active=prop('m_IsActive')
    if (icon,active) not in offsets:return
    key='critical' if 'Crit' in name else name.removesuffix('Left').removesuffix('Right')
    if key in ('roamGold','roamLastHit'):key='gold'
    glyph=symbols[key]
    def value(row,node,attr,default=1):
        j=offsets.get((node,attr))
        return default if j is None else row[j]
    def fixed(attr):
        values={value(row,icon,prop(attr)) for row in rows}
        assert len(values)==1
        return values.pop()
    # Four vertex tints multiply the font face color. Unkeyed corners are white.
    colors=[]
    for corner in ('topLeft','topRight','bottomLeft','bottomRight'):
        colors.append([round(255*fixed('m_fontColor.'+c)*fixed('m_fontColorGradient.'+corner+'.'+c))
                       for c in 'rgb'])
    def xy(row,node,attr,default):
        j=offsets.get((node,attr))
        return (default,default) if j is None else row[j:j+2]
    frames=[]
    for row in rows:
        x,y=xy(row,trans,1,0)
        px,py=xy(row,parent,3,1)
        sx,sy=xy(row,icon,3,1)
        alpha=value(row,icon,prop('m_fontColor.a'))
        if min(value(row,node,active) for node in paths)<.5:alpha=0
        frames.append([round(v,4) for v in (x*px,y*py,sx*px,sy*py,alpha)])
    return dict(glyph=glyph,colors=colors,frames=frames)

def export_combat_text():
    paths=icon_paths()
    data=source('float-text.json','2fdb5b151ddc82fb')
    assert b'FloatText SDF' in data and struct.unpack_from('<I',data,0x92c)[0]==118
    glyphs={}
    bearings={}
    for n in range(118):
        _,code,index,_=struct.unpack_from('<4I',data,0x2304+16*n)
        if chr(code) not in '0123456789+gImmune' and chr(code) not in symbols.values():continue
        i=0x930+56*(index-1)
        assert struct.unpack_from('<I',data,i)[0]==index
        x,y,w,h=struct.unpack_from('<4i',data,i+28)
        if chr(code) in 'Immune':
            bearings[chr(code)]=round(struct.unpack_from('<f',data,i+20)[0],3)
        glyphs[chr(code)]=[x,512-y-h,w,h]
    assert len(glyphs)==17+len(symbols)
    pixels=source('float-text.png','a56c41d7d78811d2')
    atlas=Image.frombytes('L',(512,512),pixels,'raw','L',0,-1)
    atlas.save(out/'float-text.png')
    curves={}
    for name,key in {
        'immuneLeft':'b6e5740064999976','immuneRight':'7e468c3decfd36bf',
        'towerLeft':'912ce30f23f3e122','towerRight':'1c1f08aece7bdac0',
        'plateLeft':'5a3052450864dba3','plateRight':'3008099de297e69d',
        'physicalRight':'950e3cd7a7c5608e','physicalLeft':'c9e7007f7b8070f1',
        'magicRight':'250676a4572d11e2','magicLeft':'2b52496419cb00bb',
        'trueRight':'e2c1ab5a30748cf7','trueLeft':'65b900949752a18f',
        'physicalCritRight':'2ba8a418997eebab','physicalCritLeft':'1e8ee5e68c713a6e',
        'magicCritRight':'e6c3118474bf2298','magicCritLeft':'3e514f0decd08afe',
        'trueCritRight':'27b3e60c1501c36d','trueCritLeft':'9a2be914481e9e16',
        'heal':'7cc5bc446e8845b8','gold':'8f03ba2d3db745ed',
        'sharedGold':'92bc68f400f614ca','roamGold':'02fff5a910e85051','roamLastHit':'20898f14b20f4c95',
        'kill':'77c627c8c53c35f8','assist':'9316cedd61050318',
        'incomingPhysical':'4ecf7db49c74e8a2','incomingMagic':'92b3db5040dc62c9',
        'physicalHeavyLeft':'4ba85491f9fc211f','physicalHeavyRight':'d4d30c09c6382d83',
        'magicHeavyLeft':'107f4645c2aedde2','magicHeavyRight':'cf99a22efd4f09f7',
        'trueHeavyLeft':'2b963ac599e9261c','trueHeavyRight':'d607eae1841908ec'
    }.items():
        # AnimationClip begins at 224 in these containers, versus 144 on heroes.
        clip=decode(source('float-text/'+name,key)[80:],{},ui=True)
        offsets={}
        i=0
        for binding,prop in clip['tracks']:
            offsets[binding]=i
            i+={'position':3,'scale':3,'quaternion':4,'scalar':1}[prop]
        pos=offsets[116808787,1]
        scale=offsets[641021384,3]
        r,g,b,a=[offsets[641021384,zlib.crc32(('m_fontColor.'+c).encode())] for c in 'rgba']
        rows=clip['rows']
        color='#'+''.join('%02x'%round(rows[0][k]*255) for k in (r,g,b))
        frames=[[round(row[k],3) for k in (pos,pos+1,scale,scale+1,a)] for row in rows]
        # Respect the authored activation keys as well as font opacity.
        if name.startswith('immune') or 'Heavy' in name:
            active=offsets[641021384,2086281974]
            for frame,row in zip(frames,rows):
                if row[active]<.5:frame[4]=0
        curves[name]=dict(rate=clip['rate'],color=color,frames=frames)
        icon=icon_track(name,paths,offsets,rows)
        if icon:curves[name]['icon']=icon
    (out/'float-text.json').write_text(json.dumps(dict(glyphs=glyphs,bearings=bearings,curves=curves),separators=(',',':'))+'\n')
