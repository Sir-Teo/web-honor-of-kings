"""Match report badges in the 12.1.1.10 EN base package."""
from battle_controls import export_sprite

def export_awards():
    # Detached pixel streams are visual matches. The markers for 3, 4 and 5
    # are 18px RGBA numerals, distinct from the 24px ETC2 category icons.
    for name,asset,record,pixels in [
        ('victory','WinMvp','7d796cbc0f2d4cea','571809692513a43f'),
        ('defeat','LoseWin','fe4de036ec1f2fd1','2d19a4505f5c7168'),
        ('kills','KillMost','93f1559da1ec626b','f59c1a8f87787cfd'),
        ('assists','AsssistMost','b3e481fa8104bdcb','7b2a32e949613a61'),
        ('damage','HurtMost','0300c23d716c4b14','27e594b495a4d864'),
        ('taken','HurtTakenMost','c496e4e996915d9d','4dc534157f7a853f'),
        ('gold','GetCoinMost','b3e3504a0192d086','5c8274b80e541b84'),
        ('towers','KillOrganMost','b9bf70c84bca7062','df4c5a952dfc906a'),
        ('triple','TripleKill','1570a2512786a6f7','984e2ce7ca2b8e41'),
        ('quadra','QuataryKill','4127016073d9f10f','f74eeba8458d0e87'),
        ('penta','PentaKill','5e2bc0518c1f20b0','375ad5b005dcaead'),
        ('legendary','Legendary','779819f0c5d64a2e','588ff2908a3873c4')
    ]:
        export_sprite(asset,record,pixels,'award-'+name+'.png')
