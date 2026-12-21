"""Export both mobile tiers of Liu Shan's three skill effects."""
from mech_spin import export_spin
from mech_skills import export_claw,export_shield,export_warning,export_impact
from export import out,json

def export_liu_shan():
    parts=dict(rotor=export_spin(),claw=export_claw(),charge=export_shield(),
        warning=export_warning(),ground=export_impact())
    (out/'liu-shan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
