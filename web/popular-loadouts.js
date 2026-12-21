import {arcana,presets} from './arcana.js'

// Adapted from the Popular loadouts at https://hub-game.com/hok/en/heroes/{slug}.
// Use catalogue IDs and saved Arcana indices.
const builds={
  105:[ // lian-po
    ['Radiance and initiation',[1754,1421,1341,1347,1333,1332],'flash',{0:10,15:10,25:10}],
    ['Redemption and sustain',[1724,1421,1333,1331,1335,1347],'flash',{0:10,15:10,25:10}]
  ],
  106:[ // xiao-qiao
    ['Magic burst',[1424,1233,1240,1232,1231,1238],'flash',presets.Magic],
    ['Splendor defense',[1424,1233,1240,1231,1239,1238],'teleport',presets.Magic]
  ],
  109:[ // daji
    ['High magic power',[1424,1233,1232,1240,1238,1231],'flash',presets.Tribute],
    ['Anti-healing',[1426,1233,1232,1231,1240,12211],'flash',{5:10,10:6,12:4,22:10}]
  ],
  110:[ // karura
    ['Anti-healing and slows',[1424,12211,1234,1727,1232,1231],'flash',presets['Moon Mage']],
    ['Sustained pressure',[1424,1234,1235,1727,1238,1231],'flash',presets['Moon Mage']]
  ],
  112:[ // luban-no-7
    ['Chain lightning',[1425,1135,1133,1155,1126,1138],'flash',presets['Crit Hunt']],
    ['Pierce and lifesteal',[1425,1136,1133,1131,1138,1132],'flash',{3:10,10:5,18:5,26:10}]
  ],
  114:[ // liu-shan
    ['Tower pressure',[1737,1422,1137,1331,1328,1347],'cleanse',{0:10,10:10,25:10}],
    ['Ally protection',[1725,1422,1336,1347,1333,1337],'flash',{0:10,17:10,27:10}]
  ],
  117:[ // zhong-wuyan
    ['Magic defense',[1422,1137,1338,11311,1138,1347],'flash',{8:10,17:10,26:10}],
    ['Armor penetration',[1422,1137,1338,11311,1138,1131],'flash',{8:10,10:10,26:10}]
  ],
  118:[ // sun-bin
    ['Redemption shield',[1721,1424,1353,1333,1335,1332],'heal',{0:10,15:10,25:10}],
    ['Healing and utility',[1725,1422,1226,1333,1335,12211],'heal',{0:10,15:10,21:10}]
  ],
  123:[ // lu-bu
    ['Anti-healing',[1422,11311,1138,1338,1125,11210],'flash',{1:2,7:8,10:1,17:9,25:10}],
    ['Late revival',[1421,1138,11311,1125,1127,1337],'flash',{1:1,7:9,10:1,17:9,25:10}]
  ],
  129:[ // dian-wei
    ['Damage reduction',[1533,1421,1137,1327,1134,11311],'smite',{3:10,17:10,26:10}],
    ['Magic defense',[1533,1421,1137,1327,1134,1335],'smite',{3:10,17:10,26:10}]
  ],
  142:[ // angela
    ['Burst and lifesteal',[1424,1233,1232,1240,1231,1238],'flash',presets.Magic],
    ['Anti-healing and cleanse',[1424,12211,1232,1227,1238,1231],'flash',presets.Magic]
  ],
  152:[ // wang-zhaojun
    ['Early roaming',[1426,12211,1234,1235,1727,1239],'flash',presets.Magic],
    ['Magic penetration',[1424,1235,1234,12211,1231,1238],'flash',presets.Magic]
  ],
  153:[ // prince-of-lanling
    ['Cooldown and durability',[1533,1423,1137,1138,1338,1131],'smite',{8:10,17:10,26:10}],
    ['Roaming burst',[1533,1426,1137,1134,1138,1131],'smite',{8:10,10:4,17:6,26:10}]
  ],
  166:[ // arthur
    ['Counterattack',[1422,13310,1331,1327,1335,1338],'execute',{0:10,15:10,25:10}],
    ['Physical defense',[1421,1331,13310,1336,1335,1332],'execute',{8:10,15:10,25:10}]
  ],
  167:[ // wukong
    ['Critical damage',[1533,1421,1133,1136,1137,1132],'smite',{2:10,10:3,18:7,26:10}],
    ['Extra health',[1533,1421,1133,1136,1137,1132],'smite',{0:10,10:3,18:7,26:10}]
  ],
  169:[ // hou-yi
    ['Early attack speed',[1425,1126,1136,1133,1141,1155],'flash',presets['Crit Hunt']],
    ['Early lifesteal',[1126,1425,1136,1155,1133,1141],'flash',presets['Hunt Mix']]
  ],
  174:[ // consort-yu
    ['Anti-healing and range',[1425,1133,1136,1155,11210,1141],'flash',presets['Hunt Mix']],
    ['Sustained attacks',[1425,1136,1126,1133,1132,1155],'flash',presets['Hunt Mix']]
  ],
  184:[ // cai-wenji
    ['Anti-healing',[1721,1422,1226,12211,1237,1227],'heal',{6:10,15:10,22:10}],
    ['Stronger healing',[1724,1422,1226,1232,1237,1227],'heal',{6:10,15:10,22:10}]
  ],
  193:[ // kaizer
    ['Attack and resistance',[1533,1422,1137,1327,1134,1125],'smite',presets['Crit Hunt']],
    ['Magic defense',[1533,1422,1137,1327,1134,1335],'smite',presets['Crit Hunt']]
  ],
  537:[ // devara
    ['Range and attack speed',[1425,1135,1159,1126,1141,1155],'cleanse',{0:5,1:5,10:10,20:10}],
    ['Close combat',[1425,1135,1136,1126,1341,1328],'frenzy',{0:10,10:10,29:10}]
  ],
  538:[ // yunying
    ['Armor and resistance',[1533,1422,1534,1137,13310,1138],'smite',{8:10,17:10,26:10}],
    ['Shield and sustain',[1533,1422,1137,13310,1328,1335],'smite',{8:10,17:10,26:10}]
  ]
}

// The default shop only needs the item list, not both spell and Arcana pages.
export const firstBuild=id=>builds[id][0][1].slice()

// Return fresh pages for the editor. Applying one replaces the three
// displayed choices but leaves the player's skill upgrade order alone.
export function popularLoadouts({id}){
  return builds[id].map(([name,items,spell,counts])=>({
    name,
    builds:{[id]:items.slice()},
    spells:{[id]:spell},
    arcana:{[id]:arcana.map((_,i)=>counts[i]??0)}
  }))
}
