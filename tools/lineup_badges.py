"""Loading ribbons and the five proficiency sprites from the EN base APK."""
from battle_controls import export_sprite

def export_badges():
    # Detached ETC2 streams are paired by dimensions, team colors and badge art.
    badges=[
        ('1c8e2e984e4d0a58','60fcda91722b8bed'),
        ('73d73a6d413e214d','13af73da614e0b11'),
        ('f71e7e81458b706b','4d0985117fe68e7c'),
        ('f1f2b6ad039393ce','d780183725ceb7b3'),
        ('37deb9400585d07a','e2c45d80b018e7fe')
    ]
    for i,(record,key) in enumerate(badges,1):
        export_sprite('HeroProficiency_Level_'+str(i),record,key,f'proficiency-{i}.png')
    export_sprite('PVPLoading_Img_BlueKuang2','513ec1b62379b7d0','c8197f8f1af20977','ribbon-blue.png')
    export_sprite('PVPLoading_Img_RedKuang2','6bc49b9359998227','01532b00b360b942','ribbon-red.png')
    # The two RGBA pennants have the same dimensions. Color assignments
    # follow the blue introductory and red maximum proficiency treatments.
    export_sprite('HeroProficiency_Bg_Level_1_loading','5f85c205adee1700','32d57bd460446440','proficiency-loading.png')
    export_sprite('HeroProficiency_Bg_Level_Max_loading','e577ac8097c10d23','2c1be081be663ef2','proficiency-loading-max.png')

    # The 109px RGBA streams include 12 bytes of alignment padding. The
    # gold and pale icons share the silhouettes of the battle lane badges.
    for lane,name,record,key,gold_record,gold_key in [
        ('clash','ZhuZaiLu','a1ef0fd8d32bfaf7','3b96cd6e8971a7f8','c9ea876f3b3f0191','a917e165db1e23db'),
        ('farm','BaoJunLu','989292478a488600','019cbd5233ca35d9','42f89220d05d2bf4','c63337c6d411d13f'),
        ('jungle','DaYe','e2d42564b083c38e','bfebdca28da5bdcf','a203cbbbf03c4fe4','ed56d84c1f00c9b9'),
        ('mid','ZhongLu','1cbcd078ce850008','bd09a226cfb55995','c49e080bd64a220b','67a636aed5d6a7b5'),
        ('roam','FuZhu','2a2ca83d3881f980','44e8ef87160fbb27','15a1ae7c67d43844','1bcea455e90399a9')
    ]:
        base='HeroSelect_Icon_'+name
        export_sprite(base,record,key,'select-'+lane+'.png')
        # The original sprite spells the roaming suffix "Goledn".
        suffix='_Goledn' if lane=='roam' else '_Golden'
        export_sprite(base+suffix,gold_record,gold_key,'select-'+lane+'-gold.png')
