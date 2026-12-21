"""Alternate match card artwork in the supplied 12.1.1.10 package."""
from export import UnityPy, source, sources, texture

# Texture2D names identify the hero and variant. Pixel streams are detached
# in the APK. Match the outfit visually and verify dimensions and ETC format.
cards = {
    '3010501': ('8815b4d09a8e8c51','784fd41a6aebb14c'),
    '3010604': ('02ec480e100c415e','c3056565b1ab6212'),
    '3014205': ('683a6c48baa8e48f','7f01dfedcdc69726'),
    '3014208': ('0482d62856daace7','1d75514fafa96b9e'),
    '3016903': ('05b9d3b737e641c9','a84e12b1ba5a3d08')
}


def export_cards():
    for name,(meta,key) in cards.items():
        label='hero-card/'+name
        file='card-'+name+'.png'
        data=source(label,meta)
        asset,=[o.read() for o in UnityPy.load(data).objects if o.type.name=='Texture2D']
        assert asset.m_Name==name
        assert (asset.m_Width,asset.m_Height,asset.m_TextureFormat)==(180,280,45)
        assert asset.m_StreamData.size==asset.m_CompleteImageSize==25200
        texture(file,key,180,280)
        sources[file].update(reference=label,texture=name,match='visual')
