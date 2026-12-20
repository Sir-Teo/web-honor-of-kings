"""Check the training menu structure in both 12.1.1.10 Unity prefabs."""
from export import UnityPy, source


def check_panel(key):
    objects = {o.path_id: o for o in UnityPy.load(source('combos/' + key, key)).objects}

    def transform(node):
        return objects[node.m_Component[0].component.path_id].read()

    def owner(rect):
        return objects[rect.m_GameObject.path_id].read()

    def paths(node, prefix=''):
        name = prefix + node.m_Name
        yield name
        for child in transform(node).m_Children:
            yield from paths(owner(objects[child.path_id].read()), name + '/')

    panel, = (o.read() for o in objects.values()
              if o.type.name == 'GameObject' and o.read().m_Name == 'Panel_Combo')
    parent = objects[transform(panel).m_Father.path_id].read()
    assert owner(parent).m_Name == 'pnl_Content'
    assert owner(objects[parent.m_Father.path_id].read()).m_Name == 'Battle_GM_1'
    nodes = list(paths(panel))
    root = 'Panel_Combo/Content/'
    assert root + 'pnl_BasicCombo/txt_BasicCombo/AutoResetSetting/Background/Checkmark' in nodes
    lists = [p for p in nodes if p.endswith('SkillComboList')]
    assert lists == [root + f'pnl_{tier}Combo/{tier}SkillComboList'
                     for tier in ('Basic', 'Advance', 'Final')]
    for path in lists:
        assert path + '/ComboBtn/pnl_Complete/Img_Gou' in nodes
    print(key, '·', ', '.join(p.split('/')[-1] for p in lists), '· reset and completion controls')


if __name__ == '__main__':
    for key in ('148ebd4a86362259', 'e4081b1036980f7d'):
        check_panel(key)
