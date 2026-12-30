// Standing height, build, pigments, morphology, attack family, anatomy and signature.
// Values are scaled for the arena. Archive concepts have speculative moves.
// prettier-ignore
export const forms = [
  {id:'ben',name:"Ben Tennyson",chapter:0,base:89,height:1.65,build:0.83,primary:'20232a',accent:'eeece7',shape:'human',art:'field',detail:'wrist',skill:'Watch selection'},
  {id:'heatblast',name:"Heatblast",chapter:1,base:90,height:2.05,build:1.05,primary:'8f2013',accent:'ffd847',shape:'rock',art:'fire',detail:'flame',skill:'Fault ignition'},
  {id:'wildmutt',name:"Wildmutt",chapter:1,base:91,height:1.45,build:1.2,primary:'ce681c',accent:'461908',shape:'beast',art:'bite',detail:'blind',skill:'Scent pursuit'},
  {id:'diamondhead',name:"Diamondhead",chapter:1,base:92,height:2.36,build:1.22,primary:'78d8bc',accent:'e8fff2',shape:'crystal',art:'prism',detail:'spike',skill:'Shard rampart'},
  {id:'xlr8',name:"XLR8",chapter:1,base:93,height:1.78,build:0.83,primary:'152334',accent:'49c8ec',shape:'racer',art:'wake',detail:'tail',skill:'Slipstream cut'},
  {id:'greymatter',name:"Grey Matter",chapter:1,base:94,height:0.31,build:1.14,primary:'788979',accent:'cbfa42',shape:'frog',art:'scan',detail:'brain',skill:'Circuit bypass'},
  {id:'fourarms',name:"Four Arms",chapter:1,base:95,height:3.25,build:1.48,primary:'b32126',accent:'f1f0ee',shape:'brute',art:'fist',detail:'four',skill:'Twin thunderclap'},
  {id:'stinkfly',name:"Stinkfly",chapter:1,base:96,height:1.81,build:0.91,primary:'30362b',accent:'cdeb82',shape:'bug',art:'net',detail:'insect',skill:'Resin snare'},
  {id:'ripjaws',name:"Ripjaws",chapter:1,base:97,height:2.01,build:1.07,primary:'d0e0d2',accent:'455d61',shape:'fish',art:'bite',detail:'teeth',skill:'Riptide bite'},
  {id:'upgrade',name:"Upgrade",chapter:1,base:98,height:2.14,build:1.09,primary:'171922',accent:'a2ef40',shape:'fluid',art:'jolt',detail:'circuit',skill:'Live override'},
  {id:'ghostfreak',name:"Ghostfreak",chapter:1,base:99,height:1.91,build:0.92,primary:'a098a2',accent:'702590',shape:'wraith',art:'cloak',detail:'tail',skill:'Spectral breach'},
  {id:'cannonbolt',name:"Cannonbolt",chapter:2,base:100,height:1.92,build:1.62,primary:'eee9db',accent:'f1c51d',shape:'round',art:'quake',detail:'shell',skill:'Ricochet roll'},
  {id:'wildvine',name:"Wildvine",chapter:2,base:101,height:2.27,build:0.94,primary:'255738',accent:'83b445',shape:'vine',art:'net',detail:'vine',skill:'Thorn lattice'},
  {id:'blitzwolfer',name:"Blitzwolfer",chapter:2,base:102,height:2.36,build:1.22,primary:'383e4b',accent:'c2cddd',shape:'beast',art:'wave',detail:'wolf',skill:'Sonic howl'},
  {id:'snareoh',name:"Snare-Oh",chapter:2,base:103,height:2.12,build:0.98,primary:'4a4226',accent:'b4ad6c',shape:'vine',art:'cloak',detail:'cloth',skill:'Bandage coil'},
  {id:'frankenstrike',name:"Frankenstrike",chapter:2,base:104,height:2.46,build:1.33,primary:'63634f',accent:'6cff5a',shape:'brute',art:'jolt',detail:'coils',skill:'Tesla surge'},
  {id:'upchuckperk',name:"Upchuck • Perk",chapter:2,base:105,height:1.05,build:1.37,primary:'85bb26',accent:'fffefe',shape:'round',art:'missile',detail:'mouth',skill:'Gulp barrage'},
  {id:'ditto',name:"Ditto",chapter:2,base:106,height:1.03,build:1.06,primary:'e6ebed',accent:'141819',shape:'frog',art:'field',detail:'ear',skill:'Split flank'},
  {id:'eyeguy',name:"Eye Guy",chapter:2,base:107,height:2.26,build:1.3,primary:'c1bf3d',accent:'70ef49',shape:'brute',art:'sight',detail:'eyes',skill:'Compound volley'},
  {id:'waybig',name:"Way Big",chapter:2,base:108,height:10.4,build:1.06,primary:'d7dddf',accent:'c73135',shape:'giant',art:'sun',detail:'crest',skill:'Cosmic cross'},
  {id:'spitter',name:"Spitter",chapter:2,base:109,height:1.24,build:1.48,primary:'878544',accent:'443026',shape:'round',art:'wave',detail:'mouth',skill:'Pressure spit'},
  {id:'buzzshock',name:"Buzzshock",chapter:2,base:110,height:0.82,build:1.06,primary:'191922',accent:'98ef42',shape:'frog',art:'jolt',detail:'bolt',skill:'Conduit jump'},
  {id:'arctiguana',name:"Arctiguana",chapter:2,base:111,height:1.58,build:1.25,primary:'2787c6',accent:'b9faff',shape:'beast',art:'frost',detail:'fins',skill:'Glacier breath'},
  {id:'swampfire',name:"Swampfire",chapter:3,base:112,height:2.32,build:1.05,primary:'1a4b29',accent:'e6391a',shape:'vine',art:'fire',detail:'buds',skill:'Methane bloom'},
  {id:'echoecho',name:"Echo Echo",chapter:3,base:113,height:1.01,build:1.18,primary:'e8eeec',accent:'657277',shape:'frog',art:'wave',detail:'disc',skill:'Resonance chorus'},
  {id:'humungousaur',name:"Humungousaur",chapter:3,base:114,height:4.72,build:1.45,primary:'895533',accent:'f0cd8d',shape:'brute',art:'quake',detail:'tail',skill:'Growth slam'},
  {id:'jetray',name:"Jetray",chapter:3,base:115,height:2.03,build:0.89,primary:'a41f1c',accent:'f3c729',shape:'manta',art:'sight',detail:'fins',skill:'Neuroshock pass'},
  {id:'bigchill',name:"Big Chill",chapter:3,base:116,height:2.14,build:0.9,primary:'142250',accent:'5fbfec',shape:'manta',art:'frost',detail:'hood',skill:'Deep freeze'},
  {id:'chromastone',name:"Chromastone",chapter:3,base:117,height:2.3,build:1.15,primary:'372e52',accent:'d12372',shape:'crystal',art:'prism',detail:'spike',skill:'Refraction lance'},
  {id:'brainstorm',name:"Brainstorm",chapter:3,base:118,height:1.42,build:1.68,primary:'9c411a',accent:'fedf68',shape:'crab',art:'jolt',detail:'brain',skill:'Cerebral discharge'},
  {id:'spidermonkey',name:"Spidermonkey",chapter:3,base:119,height:1.6,build:0.92,primary:'203782',accent:'141634',shape:'beast',art:'net',detail:'four',skill:'Spinneret bind'},
  {id:'goop',name:"Goop",chapter:3,base:120,height:2.05,build:0.91,primary:'79ce20',accent:'cef542',shape:'fluid',art:'siphon',detail:'disc',skill:'Acid reflux'},
  {id:'alienx',name:"Alien X",chapter:3,base:121,height:2.23,build:1.09,primary:'080d1a',accent:'dffaff',shape:'giant',art:'vortex',detail:'stars',skill:'Reality edit'},
  {id:'lodestar',name:"Lodestar",chapter:3,base:122,height:2.13,build:1.03,primary:'151827',accent:'e1b52a',shape:'giant',art:'vortex',detail:'magnet',skill:'Polar inversion'},
  {id:'rath',name:"Rath",chapter:3,base:123,height:2.42,build:1.35,primary:'f36b14',accent:'fef4df',shape:'brute',art:'cut',detail:'cat',skill:'Appoplexian rush'},
  {id:'nanomech',name:"Nanomech",chapter:3,base:124,height:0.24,build:0.92,primary:'55606e',accent:'9ed633',shape:'bug',art:'jolt',detail:'wings',skill:'Nano pulse'},
  {id:'upchuckmurk',name:"Upchuck • Murk",chapter:3,base:125,height:1.13,build:1.48,primary:'798537',accent:'b0ca45',shape:'round',art:'missile',detail:'mouth',skill:'Digestive salvo'},
  {id:'waterhazard',name:"Water Hazard",chapter:4,base:126,height:2.18,build:1.15,primary:'a4232c',accent:'30cdfc',shape:'shell',art:'wave',detail:'hood',skill:'Pressure jet'},
  {id:'ampfibian',name:"AmpFibian",chapter:4,base:127,height:2.33,build:0.92,primary:'289add',accent:'c2fafa',shape:'wraith',art:'jolt',detail:'tentacle',skill:'Current drift'},
  {id:'armodrillo',name:"Armodrillo",chapter:4,base:128,height:2.59,build:1.52,primary:'eaae14',accent:'323537',shape:'shell',art:'quake',detail:'drill',skill:'Piston fault'},
  {id:'terraspin',name:"Terraspin",chapter:4,base:129,height:1.86,build:1.61,primary:'87944c',accent:'404726',shape:'round',art:'vortex',detail:'shell',skill:'Cyclone shell'},
  {id:'nrg',name:"NRG",chapter:4,base:130,height:2.45,build:1.39,primary:'435554',accent:'eb4221',shape:'shell',art:'fire',detail:'vent',skill:'Reactor leak'},
  {id:'fasttrack',name:"Fasttrack",chapter:4,base:131,height:1.93,build:0.97,primary:'101734',accent:'4874ba',shape:'racer',art:'wake',detail:'cat',skill:'Kinetic feint'},
  {id:'chamalien',name:"Chamalien",chapter:4,base:132,height:1.83,build:0.85,primary:'7877a0',accent:'c94d41',shape:'racer',art:'cloak',detail:'tail',skill:'Prism camouflage'},
  {id:'eatle',name:"Eatle",chapter:4,base:133,height:2.13,build:1.16,primary:'182332',accent:'89e833',shape:'shell',art:'sight',detail:'horn',skill:'Ingestion beam'},
  {id:'clockwork',name:"Clockwork",chapter:4,base:134,height:2.18,build:1.4,primary:'c19a44',accent:'90e543',shape:'round',art:'field',detail:'key',skill:'Temporal drag'},
  {id:'juryrigg',name:"Jury Rigg",chapter:4,base:135,height:0.86,build:0.91,primary:'b62539',accent:'f6c678',shape:'frog',art:'missile',detail:'ear',skill:'Scrap trap'},
  {id:'shocksquatch',name:"Shocksquatch",chapter:4,base:136,height:2.48,build:1.4,primary:'eca41a',accent:'45424a',shape:'brute',art:'jolt',detail:'coils',skill:'Dynamo hook'},
  {id:'feedback',name:"Feedback",chapter:5,base:137,height:2.19,build:1.03,primary:'16151d',accent:'d8ba72',shape:'racer',art:'siphon',detail:'plugs',skill:'Voltage return'},
  {id:'bloxx',name:"Bloxx",chapter:5,base:138,height:2.3,build:1.41,primary:'dc2925',accent:'efd133',shape:'shell',art:'fist',detail:'blocks',skill:'Modular crush'},
  {id:'gravattack',name:"Gravattack",chapter:5,base:139,height:3.71,build:1.58,primary:'a34b33',accent:'74d63a',shape:'rock',art:'orbit',detail:'planet',skill:'Gravity well'},
  {id:'crashhopper',name:"Crashhopper",chapter:5,base:140,height:1.98,build:0.84,primary:'687d20',accent:'deaf44',shape:'bug',art:'wake',detail:'legs',skill:'Springboard kick'},
  {id:'ballweevil',name:"Ball Weevil",chapter:5,base:141,height:0.56,build:1.37,primary:'e3ae24',accent:'99d95b',shape:'bug',art:'missile',detail:'horn',skill:'Plasma pellet'},
  {id:'walkatrout',name:"Walkatrout",chapter:5,base:142,height:0.78,build:1.38,primary:'478bb1',accent:'a3d9da',shape:'fish',art:'wake',detail:'fins',skill:'Slip escape'},
  {id:'peskydust',name:"Pesky Dust",chapter:5,base:143,height:0.81,build:0.76,primary:'8260b2',accent:'d488cd',shape:'manta',art:'field',detail:'wings',skill:'Dream dust'},
  {id:'molestache',name:"Mole-Stache",chapter:5,base:144,height:1.1,build:1.02,primary:'949143',accent:'eac479',shape:'frog',art:'net',detail:'whisker',skill:'Moustache lasso'},
  {id:'theworst',name:"The Worst",chapter:5,base:145,height:1.11,build:1.68,primary:'d4a92a',accent:'e8d663',shape:'round',art:'field',detail:'mouth',skill:'Absorb punishment'},
  {id:'kickinhawk',name:"Kickin’ Hawk",chapter:5,base:146,height:2.05,build:1.18,primary:'794324',accent:'f6cd62',shape:'racer',art:'cut',detail:'beak',skill:'Talon counter'},
  {id:'toepick',name:"Toepick",chapter:5,base:147,height:2.01,build:1.45,primary:'a09937',accent:'405440',shape:'round',art:'cloak',detail:'cage',skill:'Dread reveal'},
  {id:'astrodactyl',name:"Astrodactyl",chapter:5,base:148,height:2.08,build:1.06,primary:'a43518',accent:'f8ad32',shape:'manta',art:'wake',detail:'beak',skill:'Jet lash'},
  {id:'bullfrag',name:"Bullfrag",chapter:5,base:149,height:1.87,build:1.14,primary:'509238',accent:'e4e7e2',shape:'frog',art:'fist',detail:'visor',skill:'Tongue sweep'},
  {id:'atomix',name:"Atomix",chapter:5,base:150,height:2.78,build:1.3,primary:'e5f2e9',accent:'58ed39',shape:'shell',art:'sun',detail:'atom',skill:'Nuclear sphere'},
  {id:'gutrot',name:"Gutrot",chapter:5,base:151,height:1.99,build:1.51,primary:'6e578e',accent:'68e649',shape:'round',art:'siphon',detail:'vent',skill:'Catalyst cloud'},
  {id:'whampire',name:"Whampire",chapter:5,base:152,height:2.21,build:0.95,primary:'141921',accent:'578556',shape:'manta',art:'siphon',detail:'bat',skill:'Hypnotic bite'},
  {id:'ultimateswampfire',name:"Ultimate Swampfire",chapter:6,base:153,height:2.85,build:1.38,primary:'4e3b2c',accent:'2f9eed',shape:'vine',art:'fire',detail:'buds',skill:'Blue detonation'},
  {id:'ultimatespidermonkey',name:"Ultimate Spidermonkey",chapter:6,base:154,height:2.29,build:1.57,primary:'332542',accent:'613687',shape:'crab',art:'net',detail:'spider',skill:'Widow ambush'},
  {id:'ultimatebigchill',name:"Ultimate Big Chill",chapter:6,base:155,height:2.44,build:1,primary:'c22620',accent:'ffd822',shape:'manta',art:'frost',detail:'flame',skill:'Burning ice'},
  {id:'ultimatehumungousaur',name:"Ultimate Humungousaur",chapter:6,base:156,height:5.41,build:1.62,primary:'354329',accent:'485157',shape:'brute',art:'missile',detail:'cannon',skill:'Bone artillery'},
  {id:'ultimatecannonbolt',name:"Ultimate Cannonbolt",chapter:6,base:157,height:2.14,build:1.7,primary:'8da7b3',accent:'203344',shape:'round',art:'quake',detail:'spike',skill:'Steel ricochet'},
  {id:'ultimateechoecho',name:"Ultimate Echo Echo",chapter:6,base:158,height:1.84,build:1.04,primary:'105dc5',accent:'04caff',shape:'giant',art:'wave',detail:'disc',skill:'Satellite chorus'},
  {id:'ultimatewildmutt',name:"Ultimate Wildmutt",chapter:6,base:159,height:1.87,build:1.38,primary:'a01629',accent:'f5dec6',shape:'beast',art:'bite',detail:'blind',skill:'Savage pursuit'},
  {id:'ultimatewaybig',name:"Ultimate Way Big",chapter:6,base:160,height:12,build:1.2,primary:'2d5696',accent:'e6f2fe',shape:'giant',art:'sun',detail:'crest',skill:'Stellar tempest'},
  {id:'overflow',name:"Overflow",chapter:7,base:161,height:1.98,build:1.28,primary:'b3232d',accent:'4beaff',shape:'shell',art:'wave',detail:'vent',skill:'Hydro cutters'},
  {id:'gax',name:"Gax",chapter:7,base:162,height:2.53,build:1.33,primary:'838349',accent:'253730',shape:'brute',art:'fist',detail:'tentacle',skill:'Conqueror grip'},
  {id:'shockrock',name:"Shock Rock",chapter:7,base:163,height:2.38,build:1.4,primary:'423b39',accent:'32eaff',shape:'rock',art:'storm',detail:'spike',skill:'Fulmini discharge'},
  {id:'slapback',name:"Slapback",chapter:7,base:164,height:1.27,build:1.38,primary:'42914b',accent:'f3f8ee',shape:'round',art:'fist',detail:'shell',skill:'Density split'},
  {id:'surge',name:"Surge",chapter:7,base:165,height:0.96,build:1.03,primary:'24172c',accent:'d546d5',shape:'star',art:'field',detail:'cross',skill:'Hive formation'},
  {id:'omnienhancedheatblast',name:"Omni-Enhanced Heatblast",chapter:8,base:90,height:2.05,build:1.05,primary:'8f2013',accent:'39e8ff',shape:'rock',art:'fire',detail:'flame',skill:'Charged Fault ignition'},
  {id:'omnienhanceddiamondhead',name:"Omni-Enhanced Diamondhead",chapter:8,base:92,height:2.36,build:1.22,primary:'78d8bc',accent:'39e8ff',shape:'crystal',art:'prism',detail:'spike',skill:'Charged Shard rampart'},
  {id:'omnienhancedxlr8',name:"Omni-Enhanced XLR8",chapter:8,base:93,height:1.78,build:0.83,primary:'152334',accent:'39e8ff',shape:'racer',art:'wake',detail:'tail',skill:'Charged Slipstream cut'},
  {id:'omnienhancedgreymatter',name:"Omni-Enhanced Grey Matter",chapter:8,base:94,height:0.31,build:1.14,primary:'788979',accent:'39e8ff',shape:'frog',art:'scan',detail:'brain',skill:'Charged Circuit bypass'},
  {id:'omnienhancedfourarms',name:"Omni-Enhanced Four Arms",chapter:8,base:95,height:3.25,build:1.48,primary:'b32126',accent:'39e8ff',shape:'brute',art:'fist',detail:'four',skill:'Charged Twin thunderclap'},
  {id:'omnienhancedstinkfly',name:"Omni-Enhanced Stinkfly",chapter:8,base:96,height:1.81,build:0.91,primary:'30362b',accent:'39e8ff',shape:'bug',art:'net',detail:'insect',skill:'Charged Resin snare'},
  {id:'omnienhancedcannonbolt',name:"Omni-Enhanced Cannonbolt",chapter:8,base:100,height:1.92,build:1.62,primary:'eee9db',accent:'39e8ff',shape:'round',art:'quake',detail:'shell',skill:'Charged Ricochet roll'},
  {id:'omnienhancedwildvine',name:"Omni-Enhanced Wildvine",chapter:8,base:101,height:2.27,build:0.94,primary:'255738',accent:'39e8ff',shape:'vine',art:'net',detail:'vine',skill:'Charged Thorn lattice'},
  {id:'omnienhancedoverflow',name:"Omni-Enhanced Overflow",chapter:8,base:161,height:1.98,build:1.28,primary:'b3232d',accent:'39e8ff',shape:'shell',art:'wave',detail:'vent',skill:'Charged Hydro cutters'},
  {id:'omnikixheatblast',name:"Omni-Kix Heatblast",chapter:9,base:90,height:2.05,build:1.05,primary:'8f2013',accent:'ffd847',shape:'rock',art:'fire',detail:'flame',skill:'Armored Fault ignition'},
  {id:'omnikixdiamondhead',name:"Omni-Kix Diamondhead",chapter:9,base:92,height:2.36,build:1.22,primary:'78d8bc',accent:'e8fff2',shape:'crystal',art:'prism',detail:'spike',skill:'Armored Shard rampart'},
  {id:'omnikixxlr8',name:"Omni-Kix XLR8",chapter:9,base:93,height:1.78,build:0.83,primary:'152334',accent:'49c8ec',shape:'racer',art:'wake',detail:'tail',skill:'Armored Slipstream cut'},
  {id:'omnikixfourarms',name:"Omni-Kix Four Arms",chapter:9,base:95,height:3.25,build:1.48,primary:'b32126',accent:'f1f0ee',shape:'brute',art:'fist',detail:'four',skill:'Armored Twin thunderclap'},
  {id:'omnikixcannonbolt',name:"Omni-Kix Cannonbolt",chapter:9,base:100,height:1.92,build:1.62,primary:'eee9db',accent:'f1c51d',shape:'round',art:'quake',detail:'shell',skill:'Armored Ricochet roll'},
  {id:'omnikixhumungousaur',name:"Omni-Kix Humungousaur",chapter:9,base:114,height:4.72,build:1.45,primary:'895533',accent:'f0cd8d',shape:'brute',art:'quake',detail:'tail',skill:'Armored Growth slam'},
  {id:'omnikixjetray',name:"Omni-Kix Jetray",chapter:9,base:115,height:2.03,build:0.89,primary:'a41f1c',accent:'f3c729',shape:'manta',art:'sight',detail:'fins',skill:'Armored Neuroshock pass'},
  {id:'omnikixrath',name:"Omni-Kix Rath",chapter:9,base:123,height:2.42,build:1.35,primary:'f36b14',accent:'fef4df',shape:'brute',art:'cut',detail:'cat',skill:'Armored Appoplexian rush'},
  {id:'omnikixshockrock',name:"Omni-Kix Shock Rock",chapter:9,base:163,height:2.38,build:1.4,primary:'423b39',accent:'32eaff',shape:'rock',art:'storm',detail:'spike',skill:'Armored Fulmini discharge'},
  {id:'omnikixslapback',name:"Omni-Kix Slapback",chapter:9,base:164,height:1.27,build:1.38,primary:'42914b',accent:'f3f8ee',shape:'round',art:'fist',detail:'shell',skill:'Armored Density split'},
  {id:'omninautheatblast',name:"Omni-Naut Heatblast",chapter:10,base:90,height:2.05,build:1.05,primary:'8f2013',accent:'ffd847',shape:'rock',art:'fire',detail:'flame',skill:'Orbital Fault ignition'},
  {id:'omninauthumungousaur',name:"Omni-Naut Humungousaur",chapter:10,base:114,height:4.72,build:1.45,primary:'895533',accent:'f0cd8d',shape:'brute',art:'quake',detail:'tail',skill:'Orbital Growth slam'},
  {id:'omninautjetray',name:"Omni-Naut Jetray",chapter:10,base:115,height:2.03,build:0.89,primary:'a41f1c',accent:'f3c729',shape:'manta',art:'sight',detail:'fins',skill:'Orbital Neuroshock pass'},
  {id:'omninautshockrock',name:"Omni-Naut Shock Rock",chapter:10,base:163,height:2.38,build:1.4,primary:'423b39',accent:'32eaff',shape:'rock',art:'storm',detail:'spike',skill:'Orbital Fulmini discharge'},
  {id:'heatjaws',name:"Heat Jaws",chapter:11,base:189,height:2.05,build:1.1,primary:'743b21',accent:'fccc50',shape:'fish',art:'fire',detail:'flame',skill:'Boiling breach'},
  {id:'diamondmatter',name:"Diamond Matter",chapter:11,base:190,height:0.64,build:1.13,primary:'a2f3df',accent:'5bc9ac',shape:'frog',art:'prism',detail:'spike',skill:'Micro prism'},
  {id:'stinkarms',name:"Stink Arms",chapter:11,base:191,height:2.77,build:1.48,primary:'b72125',accent:'dee899',shape:'bug',art:'net',detail:'four',skill:'Aerial grapple'},
  {id:'fourmungousaur',name:"Fourmungousaur",chapter:11,base:192,height:4.21,build:1.6,primary:'b84344',accent:'f1bf91',shape:'brute',art:'quake',detail:'four',skill:'Seismic barrage'},
  {id:'uprigg',name:"Uprigg",chapter:11,base:193,height:1.25,build:1.04,primary:'1d2222',accent:'55d733',shape:'frog',art:'jolt',detail:'circuit',skill:'Reactive rebuild'},
  {id:'crashocker',name:"Crashocker",chapter:11,base:194,height:2.13,build:1.13,primary:'69742c',accent:'ead952',shape:'bug',art:'jolt',detail:'legs',skill:'Thunder spring'},
  {id:'bigchuck',name:"Big Chuck",chapter:11,base:195,height:6.42,build:1.28,primary:'e5ecd8',accent:'74ab33',shape:'giant',art:'missile',detail:'mouth',skill:'Cosmic spit'},
  {id:'atomicx',name:"Atomic-X",chapter:11,base:196,height:2.95,build:1.32,primary:'11171d',accent:'65ff67',shape:'shell',art:'vortex',detail:'stars',skill:'Singularity pulse'},
  {id:'humungoopsaur',name:"Humungoopsaur",chapter:11,base:197,height:4.15,build:1.47,primary:'6eb727',accent:'beec65',shape:'fluid',art:'quake',detail:'tail',skill:'Viscous crush'},
  {id:'ultimateben',name:"Ultimate Ben",chapter:12,base:198,height:1.97,build:1.09,primary:'f5f4ef',accent:'1c2027',shape:'human',art:'fist',detail:'beard',skill:'Biomatrix strike'},
  {id:'benaseon',name:"Ben as Eon",chapter:12,base:199,height:1.88,build:1.04,primary:'352e3e',accent:'ae77f2',shape:'human',art:'field',detail:'hood',skill:'Time rupture'},
  {id:'rocks',name:"Rocks",chapter:12,base:200,height:2.64,build:1.41,primary:'bca42b',accent:'f7e33d',shape:'rock',art:'quake',detail:'plate',skill:'Stone breaker'},
  {id:'squidstrictor',name:"Squidstrictor",chapter:12,base:201,height:1.47,build:1.12,primary:'d48627',accent:'f9d484',shape:'wraith',art:'net',detail:'tentacle',skill:'Mantle squeeze'},
  {id:'portaler',name:"Portaler",chapter:12,base:202,height:1.88,build:1.52,primary:'315397',accent:'e13433',shape:'round',art:'vortex',detail:'gate',skill:'Portal rebound'},
  {id:'ultimatearctiguana',name:"Ultimate Arctiguana",chapter:13,base:203,height:1.89,build:1.34,primary:'335092',accent:'e13e53',shape:'beast',art:'frost',detail:'cannon',skill:'Polar artillery'},
  {id:'ultimaterath',name:"Ultimate Rath",chapter:13,base:204,height:2.78,build:1.42,primary:'b32433',accent:'eee4df',shape:'brute',art:'cut',detail:'cat',skill:'Crimson counter'},
  {id:'ultimategravattack',name:"Ultimate Gravattack",chapter:13,base:205,height:4.1,build:1.64,primary:'44243e',accent:'d63b58',shape:'rock',art:'orbit',detail:'planet',skill:'Tidal fracture'},
  {id:'ultimatealbedo',name:"Ultimate Albedo",chapter:13,base:206,height:0.95,build:1.82,primary:'77767b',accent:'e33536',shape:'frog',art:'scan',detail:'brain',skill:'Galvan overload'},
  {id:'nrguncontained',name:"NRG • Uncontained",chapter:14,base:207,height:2.24,build:1.04,primary:'ee6e20',accent:'ffd974',shape:'giant',art:'sun',detail:'flame',skill:'Radiant escape'},
  {id:'swampfirebloom',name:"Swampfire • Bloom",chapter:14,base:208,height:2.64,build:1.11,primary:'307a2e',accent:'f89823',shape:'vine',art:'fire',detail:'buds',skill:'Bloom ignition'},
  {id:'ghostfreakexposed',name:"Ghostfreak • Exposed",chapter:14,base:209,height:2.45,build:0.98,primary:'84788a',accent:'dc4385',shape:'wraith',art:'cloak',detail:'tentacle',skill:'Ectonurite terror'},
  {id:'upgraderex',name:"Upgrade × Rex",chapter:14,base:210,height:2.32,build:1.24,primary:'373d44',accent:'f28726',shape:'shell',art:'jolt',detail:'circuit',skill:'Machine symbiosis'},
  {id:'plantapocalypse',name:"Plantapocalypse",chapter:15,base:211,height:2.68,build:1.21,primary:'5f8433',accent:'fffbc2',shape:'vine',art:'net',detail:'petal',skill:'Petal trap'},
  {id:'antigravitesla',name:"Antigravitesla",chapter:15,base:212,height:2.12,build:1.04,primary:'1a4950',accent:'55ffff',shape:'giant',art:'orbit',detail:'gate',skill:'Mass reversal'},
  {id:'bobtheblob',name:"Bob the Blob",chapter:15,base:213,height:1.22,build:1.38,primary:'809fc3',accent:'ffffff',shape:'fluid',art:'wave',detail:'mouth',skill:'Blob rebound'},
  {id:'beninvincible',name:"Invincible",chapter:15,base:214,height:2.16,build:1.18,primary:'243953',accent:'51b9ff',shape:'shell',art:'field',detail:'plate',skill:'Kinetic screen'},
  {id:'stretcheleo',name:"Stretcheleo",chapter:15,base:215,height:1.93,build:0.91,primary:'33672b',accent:'3168bd',shape:'vine',art:'net',detail:'tail',skill:'Reach reversal'},
  {id:'shadowman',name:"Shadowman",chapter:15,base:216,height:2.21,build:0.86,primary:'191728',accent:'738881',shape:'wraith',art:'cloak',detail:'hood',skill:'Shadow slip'},
  {id:'moyo',name:"Moyo",chapter:15,base:217,height:1.72,build:1.07,primary:'ad2454',accent:'ffb431',shape:'frog',art:'fire',detail:'horn',skill:'Heartburst'},
  {id:'shellhead',name:"Shellhead",chapter:15,base:218,height:1.33,build:1.51,primary:'272436',accent:'f8efdf',shape:'round',art:'bite',detail:'shell',skill:'Shell ambush'},
  {id:'snakepit',name:"Snakepit",chapter:15,base:219,height:1.99,build:0.93,primary:'51512e',accent:'bebe62',shape:'wraith',art:'bite',detail:'teeth',skill:'Coil trap'},
  {id:'sandbox',name:"Sandbox",chapter:15,base:220,height:2.05,build:0.95,primary:'d6bd88',accent:'fbf6d5',shape:'fluid',art:'cloak',detail:'cloth',skill:'Sand scatter'},
  {id:'ventrilosquid',name:"Ventrilosquid",chapter:15,base:221,height:1.68,build:1.24,primary:'b1bfa3',accent:'572348',shape:'wraith',art:'wave',detail:'tentacle',skill:'Echo decoy'},
  {id:'decagonvreedle',name:"Decagon Vreedle",chapter:15,base:222,height:1.82,build:1.1,primary:'54723d',accent:'383639',shape:'human',art:'missile',detail:'visor',skill:'Outlaw volley'},
  {id:'bungeesponge',name:"Bungee Sponge",chapter:15,base:223,height:1.77,build:1.16,primary:'d4bd68',accent:'1f2020',shape:'fluid',art:'wake',detail:'legs',skill:'Elastic recoil'},
  {id:'skidmarx',name:"Skidmarx",chapter:15,base:224,height:1.84,build:0.94,primary:'d6dbe0',accent:'35333e',shape:'racer',art:'wake',detail:'shell',skill:'Skid turn'},
  {id:'somnambulizard',name:"Somnambulizard",chapter:15,base:225,height:1.35,build:1.2,primary:'c5422d',accent:'e2912c',shape:'frog',art:'field',detail:'ear',skill:'Drowsy haze'},
  {id:'kringlthesummoner',name:"Kringl the Summoner",chapter:15,base:226,height:1.91,build:1.21,primary:'d73436',accent:'a6dfdf',shape:'human',art:'frost',detail:'beard',skill:'Winter calling'},
  {id:'snarktanque',name:"Snark Tanque",chapter:15,base:227,height:1.84,build:1.44,primary:'548a7b',accent:'372d46',shape:'fish',art:'bite',detail:'teeth',skill:'Jaw lock'},
  {id:'funguy',name:"Funguy",chapter:15,base:228,height:1.57,build:1.16,primary:'d8d8b5',accent:'d63b39',shape:'frog',art:'siphon',detail:'hood',skill:'Spore field'},
  {id:'transmutor',name:"Transmutor",chapter:15,base:229,height:2.24,build:1.09,primary:'fe801a',accent:'e2e1db',shape:'giant',art:'prism',detail:'circuit',skill:'Phase exchange'},
  {id:'lgoon',name:"L’Goon",chapter:15,base:230,height:2.01,build:1.02,primary:'556442',accent:'9b9a55',shape:'beast',art:'bite',detail:'fins',skill:'Lagoon charge'},
  {id:'krampusariansoulcatcher',name:"Krampusarian Soulcatcher",chapter:15,base:231,height:2.32,build:1.16,primary:'181f30',accent:'752337',shape:'beast',art:'siphon',detail:'horn',skill:'Spirit snare'},
  {id:'decimusprimus',name:"Decimus Primus",chapter:15,base:232,height:2.3,build:1.32,primary:'427934',accent:'6cc258',shape:'shell',art:'missile',detail:'plate',skill:'Prime salvo'},
  {id:'jakthefreeze',name:"Jak the Freeze",chapter:15,base:233,height:1.94,build:0.88,primary:'802d21',accent:'84dff9',shape:'racer',art:'frost',detail:'legs',skill:'Ice trail'},
  {id:'squirtapiller',name:"Squirtapiller",chapter:15,base:234,height:1.24,build:1.3,primary:'31993f',accent:'97d55a',shape:'bug',art:'wave',detail:'tail',skill:'Spray arc'},
  {id:'gurge',name:"Gurge",chapter:15,base:235,height:1.16,build:1.38,primary:'718335',accent:'caed69',shape:'frog',art:'bite',detail:'mouth',skill:'Devouring hold'},
  {id:'warp',name:"Warp",chapter:15,base:236,height:1.82,build:0.87,primary:'b28a75',accent:'fcf5db',shape:'wraith',art:'vortex',detail:'gate',skill:'Warp return'},
  {id:'braindrain',name:"Braindrain",chapter:15,base:237,height:1.84,build:0.84,primary:'77605d',accent:'bfdf9d',shape:'wraith',art:'siphon',detail:'brain',skill:'Neural siphon'},
  {id:'mealymouth',name:"Mealymouth",chapter:15,base:238,height:1.72,build:0.86,primary:'e5dbc4',accent:'3a2736',shape:'frog',art:'wave',detail:'teeth',skill:'Sonic taunt'},
  {id:'alienz',name:"Alien Z",chapter:15,base:239,height:2.09,build:0.89,primary:'477269',accent:'9ca5d1',shape:'giant',art:'sight',detail:'crest',skill:'Zenith beam'},
  {id:'hippopotamass',name:"Hippopotamass",chapter:15,base:240,height:2.73,build:1.67,primary:'554865',accent:'8eb8aa',shape:'brute',art:'quake',detail:'mouth',skill:'Behemoth drop'},
  {id:'terrorsaur',name:"Terrorsaur",chapter:15,base:241,height:2.31,build:1.03,primary:'272227',accent:'da4426',shape:'manta',art:'bite',detail:'beak',skill:'Sky terror'},
  {id:'crabtastic',name:"Crabtastic",chapter:15,base:242,height:1.93,build:1.42,primary:'942834',accent:'fbf9de',shape:'crab',art:'cut',detail:'claw',skill:'Pincer sweep'},
  {id:'lurk',name:"Lurk",chapter:15,base:243,height:1.56,build:1.16,primary:'1f3648',accent:'e6ee2d',shape:'fish',art:'cloak',detail:'eyes',skill:'Abyssal feint'},
  {id:'skeleton',name:"Skele-Ton",chapter:15,base:244,height:1.96,build:0.89,primary:'6aa1dc',accent:'d9ebfe',shape:'wraith',art:'jolt',detail:'bones',skill:'Bone circuit'},
] as const;
export const chapters = [
  "Omnitrix",
  "Original ten",
  "Classic additions",
  "Alien Force",
  "Ultimate Alien",
  "Omniverse",
  "Ultimate forms",
  "Reboot",
  "Omni-Enhanced",
  "Omni-Kix",
  "Omni-Naut",
  "Fusions",
  "Beyond the series",
  "Albedo",
  "Alternate states",
  "Design archive",
];
export const dialStart = 89;
export type DNA = (typeof forms)[number];
export function dna(k: number): DNA | undefined {
  return forms[k - dialStart];
}
export const rangedForm = (a: DNA) =>
  !["bite", "cut", "wake", "fist", "quake", "cloak"].includes(a.art) &&
  a.base !== 89;
export const plated = (a: DNA) =>
  a.chapter === 9 ||
  a.chapter === 10 ||
  ["shell", "rock", "crystal"].includes(a.shape);
export const role = {
  field: "Interrupts the next attack and slows recovery.",
  fire: "Ignites an area and breaks cover. Vulnerable to water.",
  bite: "Latches on and drags prey out of position.",
  prism: "Refracts a blast through armor.",
  wake: "Accelerates through a gap and staggers the target.",
  scan: "Finds weak points in machines and armor.",
  fist: "Throws light targets and staggers heavy opponents.",
  net: "Tethers a target and grounds airborne enemies.",
  jolt: "Discharges into circuitry and stuns machines.",
  cloak: "Slips past a guard and attacks from the flank.",
  quake: "Breaks the ground under a group and launches lighter units.",
  wave: "Sends a pressure front through the enemy line.",
  missile: "Fires an explosive volley into a cluster.",
  sight: "Tracks a weak spot for the next attack.",
  frost: "Freezes the approach and interrupts flight.",
  sun: "Detonates a radiant blast that shatters cover.",
  siphon: "Drains strength and recovers health.",
  vortex: "Pulls enemies in and lifts them off balance.",
  cut: "Rakes a target and exposes its guard.",
  orbit: "Suspends a target in a gravity field.",
  storm: "Chains a shock through armored targets.",
};
// Ben studies the opposition before deployment. Additional copies fan out
// into complementary forms. Choosing a specific alien bypasses this policy.
export function autoForm(
  enemy: {
    height: number;
    machine: boolean;
    flyer: boolean;
    fire: boolean;
    energy: boolean;
    armor: boolean;
  },
  index: number,
) {
  const counter = enemy.fire
    ? 126
    : enemy.machine
      ? 98
      : enemy.energy
        ? 137
        : enemy.height > 4
          ? 108
          : enemy.flyer
            ? 115
            : enemy.armor
              ? 92
              : 95;
  const deck = [counter, 93, 90, 100, 116, 139, 127, 121, 110, 144];
  return deck[index % deck.length];
}
// Albedo and the concept gallery enter directly in their displayed forms.
export function watchEntry(k: number) {
  const a = dna(k);
  return !!a && a.chapter !== 0 && a.chapter !== 13 && a.chapter !== 15;
}
export function activation(i: number) {
  return 0.27 + 0.021 * (i % 5);
}
export function motionTag(a: DNA) {
  if (a.detail === "four" || a.detail === "spider") return 1;
  if (a.shape === "round") return 2;
  if (a.shape === "beast") return 3;
  if (a.shape === "fluid" || a.shape === "wraith") return 4;
  if (a.shape === "racer") return 5;
  if (a.shape === "rock" || a.shape === "crystal") return 6;
  if (a.detail === "stars") return 7;
  if (a.shape === "vine") return 8;
  if (a.shape === "frog") return 9;
  return 0;
}
