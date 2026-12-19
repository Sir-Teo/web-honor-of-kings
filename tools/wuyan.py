"""Wuyan's dash, slam and Hurricane Hammer prefabs from 12.1.1.10."""
from struct import pack, unpack_from
from zlib import crc32
from effect_mesh import effect_mesh
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder


def export_warnings():
    data={}
    for side,form,control,clip,mat,tex,pixels,fill in [
        ('ally','ce80373a1ca25cb0','d3c859af218efdbc','17fe50aae5e2c33d','5368de5d21c1ec91',
         'ccac973d9ebde5bb','f966ae7f0bd4a70d','f8a9465aeaaf12f7'),
        ('enemy','3e0157e66ccf0efd','7fe084b2cd837929','e2f6810bb071fdab','0e0967b79cb09299',
         '5d766e0f6fbd8432','a66777eaf4451704','db8c5d80a9371ce6')
    ]:
        prefix='wuyan/warning-'+side+'/'
        def obj(label,key):
            record,=UnityPy.load(source(prefix+label,key)).objects
            return record
        prefab=source(prefix+'prefab',form)
        nodes={n['name']:n for n in rig(prefab)[0].values()}
        objects=list(UnityPy.load(prefab).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        renderers={names[unpack_from('<q',o.get_raw_data(),4)[0]]:o.get_raw_data()
                   for o in objects if o.type.name=='MeshRenderer'}
        animator,=[o for o in objects if o.type.name=='Animator']
        controller=obj('controller',control)
        assert controller.path_id==unpack_from('<q',animator.get_raw_data(),32)[0]
        motion=source(prefix+'clip',clip)
        track,=UnityPy.load(motion).objects
        assert pack('<q',track.path_id) in controller.get_raw_data()
        anim=decode(motion,{},ui=True)
        assert anim['rate']==60 and len(anim['rows'])==52
        assert all(kind=='scalar' for _,kind in anim['tracks'])
        cols={key:i for i,(key,_) in enumerate(anim['tracks'])}
        layers={}
        for label,name,key in [('rim','yujing',mat),('fill','yujing_wenli',fill)]:
            material=obj(label,key)
            assert pack('<q',material.path_id) in renderers[name]
            props=material.read().m_SavedProperties
            if label=='rim':
                texture=obj('texture',tex)
                assert dict(props.m_TexEnvs)['_MainTex1'].m_Texture.path_id==texture.path_id
            path=crc32(name.encode())
            # Unity packs the material color channels into the top nibble.
            channels=[cols[path,(crc32(b'_Color')&0xfffffff)|(c<<28)] for c in range(4,8)]
            rgb=[anim['rows'][0][c] for c in channels[:3]]
            assert all([row[c] for c in channels[:3]]==rgb for row in anim['rows'])
            gain=dict(props.m_Floats)['_MMultiplier']
            layers[label]=dict(scale=round(nodes[name]['scale'][0],5),
                               tint=[round(n*gain,5) for n in rgb],
                               opacity=[row[channels[3]] for row in anim['rows']])

        # The rim mesh mirrors the upper-left quadrant four times. These
        # detached streams share the same two arcs in gold and red.
        record=texture.read()
        assert (record.m_Width,record.m_Height,record.m_TextureFormat)==(256,256,47)
        file='wuyan-'+side+'.png'
        raw=source(file,pixels)
        assert len(raw)==record.m_StreamData.size
        sources[file]['match']='visual'
        decoded=texture2ddecoder.decode_etc2a8(raw,256,256)
        image=Image.frombytes('RGBA',(256,256),decoded,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        assert image.getchannel('A').getbbox()==(0,0,241,241)
        image.save(out/file)
        data[side]=dict(rate=anim['rate'],file=file,**layers)
    (out/'wuyan-warning.js').write_text('export const warningClips='+json.dumps(data,separators=(',',':'))+'\n')

def export_wuyan():
    spin='fea1051e2c53941f'
    warning='ce80373a1ca25cb0'
    parts={}
    for name,prefab,mesh,material,texture in [
        ('dash','bf1a5e448d3ca651','af6573911d1f57bc','428e6f12504d820d','6e2e06a7bce98e78'),
        ('rim',warning,'64b92812f666825c','5368de5d21c1ec91','ccac973d9ebde5bb'),
        ('warning',warning,'07879bedf541a89c','f8a9465aeaaf12f7','ac31f42e3e03a1a8'),
        ('shock','b4162bdd262bd2bb','46dd083854cc92e8','a4f9b229b601b2ee','e035834e32f1371e'),
        ('ground',spin,'8915454e7b183918','a305bf44917d9b59','066ff524940619f1'),
        ('sweep',spin,'94b84b0206684f41','8110d9bdb34777d8','92bf3b37c076050d'),
        ('head',spin,'acf562537e578082','0ed9e89a5cb278c7','e180ea71131a958e')
    ]:
        parts[name]=effect_mesh('wuyan/'+name,prefab,mesh,material,texture)
    (out/'wuyan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    export_warnings()
