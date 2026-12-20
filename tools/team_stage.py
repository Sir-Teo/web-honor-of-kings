"""Normal draft team / individual transitions and lane emblem entrance."""
import json
from export import out, sources
from loading import prefab


def export_team_stage():
    _, _, curves, _ = prefab('21b58007d34f8c28', 'Form_HeroSelectNormal', 'hero-select')
    sources['hero-select/form'] = sources.pop('hero-select/Form_HeroSelectNormal')
    rate = 60
    data = dict(rate=rate)
    x = 'm_AnchoredPosition.x'
    for mode, name, key in [('team', 'Five', '7e99b1be2c5a46a8'),
                            ('solo', 'Single', '8cf948ab9ea95136')]:
        clip = curves('Center', name+'HeroState_Anim', key, rate)
        data[mode] = dict(hero=clip['Other/HeroInfo', x], lane=clip['Other/panelRoadTips', x],
                          spell=clip['Other/AddedSkillItem', x])
    emblem = curves('IconFrame', 'UX_Form_MatchingBranchExhibit_Effect_tuowei_normal',
                    'e93057bd9b9a6303', rate)
    data['icon'] = dict(scale=emblem['Icon', 'scaleX'], x=emblem['Icon', x],
                        opacity=emblem['Icon', 'm_Color.a'])
    assert emblem['Icon', 'scaleX'] == emblem['Icon', 'scaleY']
    data['skills'] = curves('SkillList', 'PanelCenter_FadeIn', '80c3146092c3c5d7', rate)['', 'm_Alpha']
    (out/'team-motion.js').write_text('export const teamMotion='+json.dumps(data, separators=(',', ':'))+'\n')
