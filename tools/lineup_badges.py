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
