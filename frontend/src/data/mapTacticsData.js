// Tactical knowledge base for CS2 Active Duty maps.
// Coordinates are in 1024x1024 official Valve PNG radar space (matching TacticBoard CANVAS_SIZE).
// Each map contains symmetric side-specific risk & nuance databases:
//   - T (Attack):
//       - sniperLines: CT AWP / long-angle sightlines (`x, y` = CT vantage, `zoneX, zoneY, radius` = exposed T corridor)
//       - ratSpots: CT close pockets / off-angles requiring Molotov / HE / Flash check
//       - smokeNuances: counter-play warnings triggered when a T smoke lands near a key choke point
//   - CT (Defense):
//       - sniperLines: T AWP / early-peek sightlines & exposed retake corridors (`x, y` = T vantage, `zoneX, zoneY, radius` = exposed CT hold/rotation zone)
//       - ratSpots: T fast-rush chokepoints, lurk/flank pockets & default plant risks (`watchX, watchY, watchRadius` = defended CT area; `allowSmoke` = whether a CT stop-smoke also mitigates the rush)
//       - smokeNuances: T counter-play warnings triggered when a CT defensive / retake smoke lands near a key choke or plant spot
// Every item carries `site: 'A' | 'Mid' | 'B'` (and `floor: 'lower'` for lower-level Nuke/Vertigo callouts).

const RAW_MAP_TACTICS_DATA = {
  de_mirage: {
    T: {
      sniperLines: [
        {
          id: 'mirage-awp-window',
          site: 'Mid',
          name: 'Window (Mid AWP)',
          x: 400,
          y: 472,
          zoneX: 545,
          zoneY: 468,
          radius: 130,
          warning:
            'Відкритий приціл AWP із Window: маршрут через Mid без смоку у вікно або флешки підставляє команду під безкоштовний опен-кіл.',
        },
        {
          id: 'mirage-awp-jungle',
          site: 'A',
          name: 'Jungle / Stairs AWP',
          x: 448,
          y: 605,
          zoneX: 575,
          zoneY: 675,
          radius: 115,
          warning:
            'Відкрита лінія з Jungle: вихід із A Ramp на Tetris/сайт без смоку на Jungle/Stairs або флешу потрапляє під снайпера та кросфаєр.',
        },
        {
          id: 'mirage-awp-ct',
          site: 'A',
          name: 'CT / Ticket Booth',
          x: 392,
          y: 785,
          zoneX: 540,
          zoneY: 755,
          radius: 115,
          warning:
            'Відкрита лінія з CT / Ticket: вихід на A без смоку на CT дає опорнику чистий кросфаєр по виходу з Ramp і Palace.',
        },
        {
          id: 'mirage-awp-market',
          site: 'B',
          name: 'Market Window (B)',
          x: 245,
          y: 412,
          zoneX: 255,
          zoneY: 285,
          radius: 95,
          warning:
            'Відкритий кут із Market Window: без смоку у вікно кухні снайпер легко контролює вихід із B Apps і центр пленту.',
        },
      ],
      ratSpots: [
        {
          id: 'mirage-rat-sandwich',
          site: 'A',
          name: 'Sandwich',
          x: 548,
          y: 635,
          radius: 75,
          warning:
            'Ризик карману: Sandwich не закритий моліком чи флешкою — там може сидіти опорник із SMG/шотганом для мультікілу.',
        },
        {
          id: 'mirage-rat-underpalace',
          site: 'A',
          name: 'Under Palace (Shadow)',
          x: 610,
          y: 760,
          radius: 75,
          warning:
            'Ризик карману: Under Palace (Shadow) не зачищений моліком або HE — опорник може відпустити перших і вбити в спину.',
        },
        {
          id: 'mirage-rat-firebox',
          site: 'A',
          name: 'Firebox',
          x: 515,
          y: 735,
          radius: 68,
          warning:
            'Ризик карману: позиція Firebox відкрита — без Molotov або HE опорник зможе тягнути час і розбивати вихід на A.',
        },
        {
          id: 'mirage-rat-ninja',
          site: 'A',
          name: 'Ninja (A)',
          x: 576,
          y: 778,
          radius: 65,
          warning:
            'Ризик карману: кут Ninja на A не перевірений utility — там часто чекають із ближньою зброєю під смок.',
        },
        {
          id: 'mirage-rat-closeb',
          site: 'B',
          name: 'Close B Apps (Van)',
          x: 192,
          y: 215,
          radius: 75,
          warning:
            'Ризик карману: Close B Apps / Van не вибиті моліком чи флешкою — там може сидіти опорник на близькій дистанції.',
        },
        {
          id: 'mirage-rat-connector',
          site: 'Mid',
          name: 'Connector',
          x: 500,
          y: 545,
          radius: 75,
          warning:
            'Ризик карману: Connector не контролюється гранатами — ворог може піджати Mid або вдарити в борт при виході на A.',
        },
      ],
      smokeNuances: [
        {
          id: 'mirage-smoke-ct',
          site: 'A',
          name: 'CT Smoke',
          x: 432,
          y: 788,
          triggerRadius: 68,
          warning:
            'Нюанс смоку CT: дим відрізає прохід, але опорник може запікати з Ticket/буста або піджатися впритул під край смоку.',
        },
        {
          id: 'mirage-smoke-stairs',
          site: 'A',
          name: 'Stairs Smoke',
          x: 532,
          y: 608,
          triggerRadius: 60,
          warning:
            'Нюанс смоку Stairs: увага на Sandwich та Under Palace — звідти можуть зіграти в таймінг під смок або випригнути з Jungle.',
        },
        {
          id: 'mirage-smoke-jungle',
          site: 'A',
          name: 'Jungle / Connector Smoke',
          x: 468,
          y: 605,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Jungle: перекриває Jungle, але перевірте верх Connector і можливу поп-флеш через край смоку.',
        },
        {
          id: 'mirage-smoke-window',
          site: 'Mid',
          name: 'Window Smoke',
          x: 400,
          y: 472,
          triggerRadius: 62,
          warning:
            'Нюанс смоку Window: вікно відрізано, але остерігайтеся піджиму CT з Connector або швидкого проскоку в Underpass.',
        },
        {
          id: 'mirage-smoke-market',
          site: 'B',
          name: 'Market Window Smoke',
          x: 255,
          y: 408,
          triggerRadius: 62,
          warning:
            'Нюанс смоку Market: вікно кухні закрито, але залишаються Bench, Van і прохід Market Door — закиньте молік на Bench.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'mirage-ct-awp-topmid',
          site: 'Mid',
          name: 'Top Mid (T Boxes AWP)',
          x: 688,
          y: 458,
          zoneX: 455,
          zoneY: 455,
          radius: 130,
          warning:
            'Відкрита лінія T AWP із Top Mid (ящики): пік із Window, Connector чи вихід на Short без раннього смоку або контр-флешу ризикує віддати опен-кіл.',
        },
        {
          id: 'mirage-ct-awp-palace',
          site: 'A',
          name: 'Palace / A Ramp T AWP',
          x: 642,
          y: 728,
          zoneX: 490,
          zoneY: 705,
          radius: 120,
          warning:
            'Відкрита лінія з Palace та A Ramp: опорники на Stairs, Default і Ticket без стоп-смоку чи флешу потрапляють під чистий пік AWP атаки.',
        },
        {
          id: 'mirage-ct-awp-bapps',
          site: 'B',
          name: 'B Apps Balcony / Van Peek',
          x: 378,
          y: 222,
          zoneX: 258,
          zoneY: 288,
          radius: 112,
          warning:
            'Відкритий простріл із B Apps: опорник на пленті B або Short без смоку в апси чи поп-флешу відкритий під ранній пік атаки з балкону.',
        },
        {
          id: 'mirage-ct-awp-cat',
          site: 'Mid',
          name: 'Mid / Chair → Short (Cat)',
          x: 575,
          y: 472,
          zoneX: 452,
          zoneY: 342,
          radius: 105,
          warning:
            'Лінія з Mid на Short (Cat): ротація опорника B або перестрілка з Short без диму на мідлі підставляє під приціл атаки з Chair і Top Mid.',
        },
      ],
      ratSpots: [
        {
          id: 'mirage-ct-risk-aramp',
          site: 'A',
          name: 'A Ramp Rush',
          x: 648,
          y: 652,
          radius: 78,
          watchX: 540,
          watchY: 715,
          watchRadius: 135,
          allowSmoke: true,
          warning:
            'Неперекритий A Ramp: без раннього стоп-моліка, HE або смоку атака на швидкості забігає на Tetris і розрізає опорників A.',
        },
        {
          id: 'mirage-ct-risk-palace',
          site: 'A',
          name: 'Palace Lurk / Exec',
          x: 642,
          y: 742,
          radius: 75,
          watchX: 525,
          watchY: 735,
          watchRadius: 135,
          allowSmoke: false,
          warning:
            'Неконтрольований Palace: без моліка, HE чи флешки люркер T виходить із палацу в борт опорникам на Stairs і Default.',
        },
        {
          id: 'mirage-ct-risk-underpass',
          site: 'Mid',
          name: 'Underpass Lurk',
          x: 450,
          y: 392,
          radius: 75,
          watchX: 465,
          watchY: 485,
          watchRadius: 120,
          allowSmoke: false,
          warning:
            'Ризик флангу з Underpass: без контролю, моліка або HE гравець атаки тихо піднімається під Window чи виходить у спину Connector.',
        },
        {
          id: 'mirage-ct-risk-bapps',
          site: 'B',
          name: 'B Apps Fast Rush',
          x: 355,
          y: 220,
          radius: 80,
          watchX: 235,
          watchY: 280,
          watchRadius: 140,
          allowSmoke: true,
          warning:
            'Неприкритий прохід B Apps: без стоп-моліка, HE або смоку на вході швидкий раш 5 в B змітає соло-опорника ще до підмоги з Mid.',
        },
        {
          id: 'mirage-ct-risk-catsplit',
          site: 'B',
          name: 'Short / Arches B Split',
          x: 385,
          y: 290,
          radius: 74,
          watchX: 265,
          watchY: 315,
          watchRadius: 125,
          allowSmoke: true,
          warning:
            'Вразливий перехід Short (Arches): без стримування Mid/Cat утиліті атака робить B Split одночасно з Apps і Short, відрізаючи опорника B.',
        },
        {
          id: 'mirage-ct-risk-defaultplant',
          site: 'A',
          name: 'A Default / Safe Plant',
          x: 535,
          y: 760,
          radius: 72,
          watchX: 465,
          watchY: 735,
          watchRadius: 115,
          allowSmoke: false,
          warning:
            'Неприкрита зона пленту A: без моліка чи HE на Default атака безпечно ставить C4 під смоками й займає пост-плент позиції.',
        },
      ],
      smokeNuances: [
        {
          id: 'mirage-ct-smoke-aramp',
          site: 'A',
          name: 'A Ramp Stop Smoke',
          x: 645,
          y: 650,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку A Ramp: T можуть розбити дим гранатою HE або дати поп-флеш із Ramp та вийти одночасно з Palace — тримайте кросфаєр.',
        },
        {
          id: 'mirage-ct-smoke-palace',
          site: 'A',
          name: 'Palace Stop Smoke',
          x: 640,
          y: 738,
          triggerRadius: 64,
          warning:
            'Контр-гра проти смоку Palace: вихід зверху закритий, але T можуть прокрастися під край диму або прискорити A Ramp у таймінг.',
        },
        {
          id: 'mirage-ct-smoke-bapps',
          site: 'B',
          name: 'B Apps Stop Smoke',
          x: 335,
          y: 220,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку B Apps: раш загальмовано, але атака часто кидає флешку крізь дим або переводить тиск на Short/Underpass.',
        },
        {
          id: 'mirage-ct-smoke-mid',
          site: 'Mid',
          name: 'Top Mid / Mid Control Smoke',
          x: 585,
          y: 455,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку Mid: снайпера на Top Mid відрізано, але T можуть тихо спуститися в Underpass або вийти під флеш у Connector.',
        },
        {
          id: 'mirage-ct-smoke-adefuse',
          site: 'A',
          name: 'A Site Retake / Defuse Smoke',
          x: 535,
          y: 762,
          triggerRadius: 66,
          warning:
            'Нюанс ретейк-смоку на A: дим прикриває дефʼюз, але остерігайтеся прострілу з Ramp/Palace та моліка на бомбу — синхронізуйте флеш або фейк.',
        },
      ],
    },
  },

  de_dust2: {
    T: {
      sniperLines: [
        {
          id: 'dust2-awp-mid',
          site: 'Mid',
          name: 'Mid Doors AWP',
          x: 462,
          y: 345,
          zoneX: 465,
          zoneY: 495,
          radius: 130,
          warning:
            'Відкритий приціл AWP із Mid Doors: перехід Mid / Xbox без диму на Xbox чи флешки небезпечний через снайпера на дверях.',
        },
        {
          id: 'dust2-awp-longcar',
          site: 'A',
          name: 'A Long Car / Site AWP',
          x: 912,
          y: 278,
          zoneX: 855,
          zoneY: 455,
          radius: 135,
          warning:
            'Відкрита лінія з A Long Car: рух по довгій без смоку на крос або флешу над Long підставляє команду під AWP.',
        },
        {
          id: 'dust2-awp-short',
          site: 'A',
          name: 'A Short / Stairs AWP',
          x: 635,
          y: 245,
          zoneX: 620,
          zoneY: 360,
          radius: 105,
          warning:
            'Відкрита лінія на A Short: вихід на зіг без флешки або диму дає снайперу на A / Stairs легкий пік.',
        },
        {
          id: 'dust2-awp-bplat',
          site: 'B',
          name: 'B Site / Back Plat AWP',
          x: 185,
          y: 120,
          zoneX: 165,
          zoneY: 265,
          radius: 105,
          warning:
            'Відкрита лінія з B Plat: вихід із Upper Tunnels без поп-флешу чи смоку легко приймає снайпер із сайту.',
        },
      ],
      ratSpots: [
        {
          id: 'dust2-rat-goose',
          site: 'A',
          name: 'Goose',
          x: 840,
          y: 82,
          radius: 75,
          warning:
            'Ризик карману: Goose на A не перевірений моліком або флешкою — там часто ховається опорник у глибокій позиції.',
        },
        {
          id: 'dust2-rat-pit',
          site: 'A',
          name: 'Pit',
          x: 885,
          y: 635,
          radius: 85,
          warning:
            'Ризик карману: яма Pit на Long не зачищена — ворог у Pit контролює весь вихід із Long Doors.',
        },
        {
          id: 'dust2-rat-darkb',
          site: 'B',
          name: 'Dark B (Back Plat)',
          x: 105,
          y: 112,
          radius: 75,
          warning:
            'Ризик карману: Dark B / Back Plat не закритий Molotov чи HE — опорник може прийняти вихід із темки.',
        },
        {
          id: 'dust2-rat-ninja',
          site: 'A',
          name: 'Ninja (A Boxes)',
          x: 775,
          y: 168,
          radius: 68,
          warning:
            'Ризик карману: Ninja за ящиками на A не перевірений — ворог може вийти в спину під час пленту.',
        },
        {
          id: 'dust2-rat-bcar',
          site: 'B',
          name: 'B Car / Close Tunnels',
          x: 195,
          y: 305,
          radius: 78,
          warning:
            'Ризик карману: позиція Car на B не вибита моліком чи флешкою — високий ризик зловити спрей на виході з темки.',
        },
        {
          id: 'dust2-rat-blue',
          site: 'A',
          name: 'Blue / Long Corner',
          x: 725,
          y: 472,
          radius: 75,
          warning:
            'Ризик карману: кут Blue біля Long Doors не зачищений — CT можуть піджати під флешку прямо за дверима.',
        },
      ],
      smokeNuances: [
        {
          id: 'dust2-smoke-xbox',
          site: 'Mid',
          name: 'Xbox Smoke',
          x: 478,
          y: 412,
          triggerRadius: 68,
          warning:
            'Нюанс смоку Xbox: дає безпечно піднятися на Short, але CT можуть піджати Lower Tunnels або дати флеш із Mid Doors.',
        },
        {
          id: 'dust2-smoke-ctcross',
          site: 'A',
          name: 'CT Cross Smoke (A)',
          x: 680,
          y: 215,
          triggerRadius: 68,
          warning:
            'Нюанс смоку CT Cross: перекриває перетяжку, але залишається буст на Short (Elevator) та відкритий Goose — перевірте верх.',
        },
        {
          id: 'dust2-smoke-longcorner',
          site: 'A',
          name: 'Long Corner Smoke',
          x: 745,
          y: 530,
          triggerRadius: 65,
          warning:
            'Нюанс смоку Long Corner: допомагає вийти з Doors, але снайпер із Pit або Car чекатиме на виході з диму — додайте поп-флеш.',
        },
        {
          id: 'dust2-smoke-bdoors',
          site: 'B',
          name: 'B Doors Smoke',
          x: 258,
          y: 215,
          triggerRadius: 62,
          warning:
            'Нюанс смоку B Doors: двері закриті, але через B Window захисники все ще можуть кидати флеші та прострілювати плент.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'dust2-ct-awp-tmid',
          site: 'Mid',
          name: 'T Spawn / Top Mid AWP (Cross)',
          x: 468,
          y: 625,
          zoneX: 462,
          zoneY: 275,
          radius: 120,
          warning:
            'Відкритий простріл T AWP через Mid Doors: перебіжка на B або ротація через центр без смоку на двері часто ловить постріл зі спавну атаки.',
        },
        {
          id: 'dust2-ct-awp-longpit',
          site: 'A',
          name: 'A Long / Pit T AWP',
          x: 880,
          y: 585,
          zoneX: 850,
          zoneY: 245,
          radius: 135,
          warning:
            'Довга лінія T AWP із Pit/Long: опорник на A Site або Car без смоку на крос чи контр-флешу програє дальню дуель снайперу в ямі.',
        },
        {
          id: 'dust2-ct-awp-short',
          site: 'A',
          name: 'Catwalk / Xbox → A Short',
          x: 565,
          y: 385,
          zoneX: 655,
          zoneY: 235,
          radius: 108,
          warning:
            'Відкрита лінія атаки з Catwalk на Short: без диму на сходах або поп-флешу гравець на A/Goose відкритий під швидкий пік зігу.',
        },
        {
          id: 'dust2-ct-awp-btunnels',
          site: 'B',
          name: 'Upper Tunnels → B Site',
          x: 155,
          y: 355,
          zoneX: 215,
          zoneY: 205,
          radius: 108,
          warning:
            'Простріл із Upper Tunnels на B: гравець на відкритій позиції пленту або біля дверей без стоп-утиліті потрапляє під ранній префайр/AWP із темки.',
        },
      ],
      ratSpots: [
        {
          id: 'dust2-ct-risk-btunnels',
          site: 'B',
          name: 'B Upper Tunnels Rush',
          x: 155,
          y: 315,
          radius: 80,
          watchX: 185,
          watchY: 165,
          watchRadius: 150,
          allowSmoke: true,
          warning:
            'Незакритий вихід із Upper Tunnels: без стоп-моліка, HE або смоку на вході швидкий раш 5 в B змітає опорника ще до ротації з Mid.',
        },
        {
          id: 'dust2-ct-risk-longdoors',
          site: 'A',
          name: 'Long Doors Fast Push',
          x: 710,
          y: 565,
          radius: 82,
          watchX: 830,
          watchY: 430,
          watchRadius: 155,
          allowSmoke: true,
          warning:
            'Вразливий контроль Long Doors: без раннього моліка, HE чи флешки T займають Blue/Pit під перші таймінги й відрізають опорника Long.',
        },
        {
          id: 'dust2-ct-risk-shortpush',
          site: 'A',
          name: 'A Short / Catwalk Crunch',
          x: 625,
          y: 340,
          radius: 76,
          watchX: 735,
          watchY: 200,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Неприкритий A Short: без стоп-утиліті або смоку атака швидко піднімається на зіг і затискає сайт A разом із Long.',
        },
        {
          id: 'dust2-ct-risk-lowertunnels',
          site: 'Mid',
          name: 'Lower Tunnels Lurk / Split',
          x: 365,
          y: 395,
          radius: 75,
          watchX: 435,
          watchY: 295,
          watchRadius: 135,
          allowSmoke: false,
          warning:
            'Ризик виходу з Lower Tunnels: без контролю, HE чи моліка гравці T можуть раптово вибити Mid Doors і зайти в B Split.',
        },
        {
          id: 'dust2-ct-risk-bmidsplit',
          site: 'B',
          name: 'CT Mid → B Doors Split',
          x: 335,
          y: 210,
          radius: 78,
          watchX: 230,
          watchY: 185,
          watchRadius: 130,
          allowSmoke: true,
          warning:
            'Відкритий прохід CT Mid до B: при втраті центру без стоп-смоку чи флешки T розрізають B через двері та вікно під час виходу з темки.',
        },
        {
          id: 'dust2-ct-risk-aplant',
          site: 'A',
          name: 'A Site Default Plant',
          x: 795,
          y: 175,
          radius: 72,
          watchX: 745,
          watchY: 195,
          watchRadius: 120,
          allowSmoke: false,
          warning:
            'Неприкрита зона пленту A: без моліка чи HE по дефолту T вільно ставлять бомбу під Long і закріплюються у Pit/Goose.',
        },
      ],
      smokeNuances: [
        {
          id: 'dust2-ct-smoke-btunnels',
          site: 'B',
          name: 'Upper Tunnels Stop Smoke',
          x: 160,
          y: 315,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку в B Tunnels: дим стримує раш, але T можуть вийти під флешку через дим або перетягнутися через Lower у Mid-to-B спліт.',
        },
        {
          id: 'dust2-ct-smoke-longdoors',
          site: 'A',
          name: 'Long Doors Stop Smoke',
          x: 710,
          y: 560,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку Long Doors: прохід затримано, але атака часто пробиває дим поп-флешками над дахом або розбиває його HE-гранатою.',
        },
        {
          id: 'dust2-ct-smoke-midcross',
          site: 'Mid',
          name: 'Mid Doors Cross Smoke',
          x: 458,
          y: 322,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку Mid Doors: перебіжка на B безпечна, але втрачається інфа по центру — T можуть тихо вийти на Short або в Lower Tunnels.',
        },
        {
          id: 'dust2-ct-smoke-short',
          site: 'A',
          name: 'A Short / Stairs Stop Smoke',
          x: 632,
          y: 315,
          triggerRadius: 65,
          warning:
            'Контр-гра проти смоку Short: вихід на зіг перекритий, але T можуть стрибнути на CT/Elevator під флеш або синхронізувати пуш по Long.',
        },
      ],
    },
  },

  de_inferno: {
    T: {
      sniperLines: [
        {
          id: 'inferno-awp-banana',
          site: 'B',
          name: 'Banana Car / CT AWP',
          x: 500,
          y: 375,
          zoneX: 465,
          zoneY: 460,
          radius: 115,
          warning:
            'Відкрита лінія на Banana: підйом до Car без смоку чи флешки підставляє гравців під AWP і подвійний спам HE.',
        },
        {
          id: 'inferno-awp-arch',
          site: 'Mid',
          name: 'Arch / Top Mid AWP',
          x: 783,
          y: 505,
          zoneX: 715,
          zoneY: 545,
          radius: 135,
          warning:
            'Відкрита лінія з Arch: прохід Top Mid / Short без диму на Arch або флешки потрапляє під снайпера з арки.',
        },
        {
          id: 'inferno-awp-pit',
          site: 'A',
          name: 'Pit / Graveyard',
          x: 888,
          y: 805,
          zoneX: 810,
          zoneY: 695,
          radius: 120,
          warning:
            'Відкритий кросфаєр із Pit: вихід на A без моліка в Pit або флешки над Short дуже вразливий для опорника в ямі.',
        },
        {
          id: 'inferno-awp-moto',
          site: 'A',
          name: 'Moto / Library AWP',
          x: 885,
          y: 545,
          zoneX: 822,
          zoneY: 640,
          radius: 100,
          warning:
            'Відкрита лінія з Moto / Library: снайпер тримає вихід із Long/Short — бажано відрізати Moto смоком.',
        },
      ],
      ratSpots: [
        {
          id: 'inferno-rat-dark',
          site: 'B',
          name: 'Dark (B)',
          x: 434,
          y: 182,
          radius: 68,
          warning:
            'Ризик карману: Dark на B не зачищений Molotov або флешкою — там дуже часто сидить опорник, який відпускає вихід.',
        },
        {
          id: 'inferno-rat-newbox',
          site: 'B',
          name: 'Newbox',
          x: 452,
          y: 158,
          radius: 68,
          warning:
            'Ризик карману: за Newbox може ховатися захисник — обовʼязково вибийте цю точку моліком або HE перед плентом.',
        },
        {
          id: 'inferno-rat-sandbags',
          site: 'B',
          name: 'Sandbags (Banana)',
          x: 480,
          y: 445,
          radius: 68,
          warning:
            'Ризик карману: Sandbags на Banana не перевірені моліком — там може сидіти гравець із дробовиком або MP9.',
        },
        {
          id: 'inferno-rat-cubby',
          site: 'A',
          name: 'Cubby / Porch (Short)',
          x: 725,
          y: 545,
          radius: 68,
          warning:
            'Ризик карману: Cubby / Porch не зачищений гранатою — небезпечний близький кут при виході на Short/Arch.',
        },
        {
          id: 'inferno-rat-boiler',
          site: 'Mid',
          name: 'Boiler',
          x: 695,
          y: 621,
          radius: 65,
          warning:
            'Ризик карману: Boiler не перевірений — ворог може піджати з кишені та розстріляти спину виходу на Short.',
        },
        {
          id: 'inferno-rat-underbalc',
          site: 'A',
          name: 'Under Balcony (A)',
          x: 842,
          y: 775,
          radius: 75,
          warning:
            'Ризик карману: кут Under Balcony / Mini-Pit не вибитий моліком — опорник забере гравців, що стрибають із Apts.',
        },
      ],
      smokeNuances: [
        {
          id: 'inferno-smoke-coffins',
          site: 'B',
          name: 'Coffins Smoke',
          x: 562,
          y: 140,
          triggerRadius: 65,
          warning:
            'Нюанс смоку Coffins: дим закриває гроб, але залишаються Newbox та Dark — обовʼязково закиньте молік або флеш у сайт.',
        },
        {
          id: 'inferno-smoke-ctb',
          site: 'B',
          name: 'CT B Smoke',
          x: 615,
          y: 235,
          triggerRadius: 65,
          warning:
            'Нюанс смоку CT B: перетяжку відрізано, але захисники можуть застрибнути на буст біля CT або кинути контр-флеш поверх диму.',
        },
        {
          id: 'inferno-smoke-arch',
          site: 'Mid',
          name: 'Arch Smoke',
          x: 780,
          y: 495,
          triggerRadius: 65,
          warning:
            'Нюанс смоку Arch: арка закрита, але Pit і Moto відкриті на Short — синхронізуйте флешку над дахами або молік у Pit.',
        },
        {
          id: 'inferno-smoke-moto',
          site: 'A',
          name: 'Moto Smoke',
          x: 878,
          y: 550,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Moto: закриває Library/Moto, але залишаються Graveyard та Pit — перевірте правий фланг перед плентом.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'inferno-ct-awp-mid',
          site: 'Mid',
          name: 'T Ramp / Bottom Mid AWP',
          x: 485,
          y: 655,
          zoneX: 705,
          zoneY: 645,
          radius: 130,
          warning:
            'Відкрита лінія T AWP із Bottom Mid: пік мідла з Arch чи Short без раннього смоку або флешу підставляє CT під прямий постріл атаки.',
        },
        {
          id: 'inferno-ct-awp-banana',
          site: 'B',
          name: 'Bottom Banana / T Ramp AWP',
          x: 438,
          y: 525,
          zoneX: 495,
          zoneY: 365,
          radius: 120,
          warning:
            'Лінія T AWP по Banana: опорник на Car чи вході B без диму або флешу відкритий під ранній пік і подвійний спам HE знизу банана.',
        },
        {
          id: 'inferno-ct-awp-apts',
          site: 'A',
          name: 'Apts Balcony → Pit / Site A',
          x: 765,
          y: 825,
          zoneX: 845,
          zoneY: 725,
          radius: 112,
          warning:
            'Простріл із Balcony (Apts): опорники в Pit або на сайті A без контролю апсів потрапляють під чистий пік і кросфаєр із Short.',
        },
        {
          id: 'inferno-ct-awp-secondmid',
          site: 'A',
          name: 'Top Mid / Boiler → Short & Arch',
          x: 670,
          y: 655,
          zoneX: 775,
          zoneY: 555,
          radius: 112,
          warning:
            'Відкрита лінія через Top Mid на Arch/Short: перетяжка захисників на A без смоку або контр-флешу прострілюється з Boiler і центру.',
        },
      ],
      ratSpots: [
        {
          id: 'inferno-ct-risk-banana',
          site: 'B',
          name: 'Banana Early Rush',
          x: 472,
          y: 430,
          radius: 80,
          watchX: 505,
          watchY: 255,
          watchRadius: 170,
          allowSmoke: true,
          warning:
            'Неприкритий Banana: без раннього стоп-моліка, HE або диму атака миттєво забирає Car і затискає опорників B на пленті.',
        },
        {
          id: 'inferno-ct-risk-apts',
          site: 'A',
          name: 'Apartments / Balcony Lurk',
          x: 735,
          y: 832,
          radius: 78,
          watchX: 835,
          watchY: 735,
          watchRadius: 145,
          allowSmoke: false,
          warning:
            'Неконтрольовані Apartments: без моліка, HE чи флешу в апси гравець T тихо займає Balcony і зрізає опорника Pit у спину.',
        },
        {
          id: 'inferno-ct-risk-boiler',
          site: 'Mid',
          name: 'Boiler / Short Burst',
          x: 695,
          y: 622,
          radius: 72,
          watchX: 760,
          watchY: 600,
          watchRadius: 125,
          allowSmoke: false,
          warning:
            'Вразливий Boiler: без стоп-утиліті по Top Mid/Boiler атака вривається на Short і розрізає захист A навпіл.',
        },
        {
          id: 'inferno-ct-risk-archwrap',
          site: 'Mid',
          name: 'Arch / Library Wrap',
          x: 782,
          y: 498,
          radius: 75,
          watchX: 825,
          watchY: 525,
          watchRadius: 125,
          allowSmoke: true,
          warning:
            'Вразлива ротація через Arch: при втраті Mid без стоп-смоку чи флешки атака забирає Arch і виходить у спину на A (Library) або B (CT).',
        },
        {
          id: 'inferno-ct-risk-bplant',
          site: 'B',
          name: 'B Site Default / Oranges Plant',
          x: 490,
          y: 225,
          radius: 75,
          watchX: 525,
          watchY: 205,
          watchRadius: 125,
          allowSmoke: false,
          warning:
            'Незакритий плент B: без моліка чи HE на дефолт/First Oranges атака комфортно ставить бомбу і відходить у пост-плент на Banana/Dark.',
        },
        {
          id: 'inferno-ct-risk-shortlane',
          site: 'A',
          name: 'Lane / Short A Crunch',
          x: 745,
          y: 735,
          radius: 75,
          watchX: 820,
          watchY: 685,
          watchRadius: 130,
          allowSmoke: true,
          warning:
            'Незагальмований вихід по Lane (Short): без стоп-утиліті T на швидкості заходять на A разом із Balcony, не даючи Pit зробити розміни.',
        },
      ],
      smokeNuances: [
        {
          id: 'inferno-ct-smoke-banana',
          site: 'B',
          name: 'Banana Stop Smoke (Car / Deep)',
          x: 488,
          y: 395,
          triggerRadius: 72,
          warning:
            'Контр-гра проти смоку Banana: T часто розбивають дим HE-гранатою або вилітають під поп-флеш над дахом — готуйте контр-молік і другий темп.',
        },
        {
          id: 'inferno-ct-smoke-mid',
          site: 'Mid',
          name: 'Top Mid / Bracket Stop Smoke',
          x: 655,
          y: 655,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку Top Mid: прямий пік закритий, але T можуть непомітно пройти в Apartments або Boiler — не віддавайте інфу по Second Mid.',
        },
        {
          id: 'inferno-ct-smoke-apts',
          site: 'A',
          name: 'Apts / Balcony Smoke',
          x: 760,
          y: 825,
          triggerRadius: 64,
          warning:
            'Контр-гра проти смоку Apts: вихід із балкону затримано, але T можуть стрибнути крізь край диму в Under Balcony під флеш із Short.',
        },
        {
          id: 'inferno-ct-smoke-bretake',
          site: 'B',
          name: 'B Site Retake / Defuse Smoke',
          x: 505,
          y: 225,
          triggerRadius: 66,
          warning:
            'Нюанс ретейк-смоку на B: прикриває дефʼюз, але T зазвичай тримають молік/HE з Banana і Dark — перевіряйте Newbox і простріл через дим.',
        },
      ],
    },
  },

  de_ancient: {
    T: {
      sniperLines: [
        {
          id: 'ancient-awp-mid',
          site: 'Mid',
          name: 'Mid / Red Room AWP',
          x: 472,
          y: 280,
          zoneX: 478,
          zoneY: 455,
          radius: 135,
          warning:
            'Відкритий приціл AWP із Red Room (House): вихід на Mid без смоку в Red Room або флешу дуже ризикований.',
        },
        {
          id: 'ancient-awp-donut',
          site: 'A',
          name: 'Donut (A / Mid Cross)',
          x: 308,
          y: 365,
          zoneX: 292,
          zoneY: 275,
          radius: 105,
          warning:
            'Відкрита лінія з Donut: під час виходу на A без диму на Donut захисник легко забирає гравців у перехресному вогні.',
        },
        {
          id: 'ancient-awp-blong',
          site: 'B',
          name: 'B Long / Alley AWP',
          x: 832,
          y: 312,
          zoneX: 775,
          zoneY: 430,
          radius: 115,
          warning:
            'Відкрита лінія з B Long: снайпер із дальнього проходу контролює весь вхід на B Ramp без смоку на Long.',
        },
      ],
      ratSpots: [
        {
          id: 'ancient-rat-cave',
          site: 'B',
          name: 'Cave (Cheetah)',
          x: 662,
          y: 415,
          radius: 78,
          warning:
            'Ризик карману: Cave (Cheetah) не зачищений моліком або флешкою — опорник із Cave розрізає вихід на B у борт.',
        },
        {
          id: 'ancient-rat-temple',
          site: 'A',
          name: 'Temple (A)',
          x: 295,
          y: 185,
          radius: 75,
          warning:
            'Ризик карману: Temple на A не закритий utility — звідти легко зустрічати вихід із A Main і робити ретейк.',
        },
        {
          id: 'ancient-rat-cubby',
          site: 'Mid',
          name: 'Mid Cubby / Elbow',
          x: 485,
          y: 540,
          radius: 75,
          warning:
            'Ризик карману: Cubby біля Elbow не перевірений — CT часто піджимають сюди під стартовий дим на Mid.',
        },
        {
          id: 'ancient-rat-amain',
          site: 'A',
          name: 'Close A Main',
          x: 195,
          y: 360,
          radius: 72,
          warning:
            'Ризик карману: близький кут A Main не перевірений моліком чи флешкою — захист може зустріти агресивним піджимом.',
        },
        {
          id: 'ancient-rat-bpillar',
          site: 'B',
          name: 'B Pillar / Back Site',
          x: 750,
          y: 404,
          radius: 72,
          warning:
            'Ризик карману: позиція за Pillar на B не вибита гранатами — опорник зможе тягнути час навколо колони.',
        },
      ],
      smokeNuances: [
        {
          id: 'ancient-smoke-redroom',
          site: 'Mid',
          name: 'Red Room Smoke',
          x: 472,
          y: 280,
          triggerRadius: 65,
          warning:
            'Нюанс смоку Red Room: центр закритий, але CT можуть швидко піджати Donut або вийти з Cave у таймінг.',
        },
        {
          id: 'ancient-smoke-donut',
          site: 'A',
          name: 'Donut Smoke',
          x: 308,
          y: 345,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Donut: Donut перекрито, але Temple та позиція за ящиками на A відкриті — закиньте молік/флеш на Temple.',
        },
        {
          id: 'ancient-smoke-cave',
          site: 'B',
          name: 'Cave Smoke',
          x: 662,
          y: 415,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Cave: печера відрізана, але остерігайтесь контр-флешки крізь дим із Cave або піджиму з Long B.',
        },
        {
          id: 'ancient-smoke-temple',
          site: 'A',
          name: 'CT / Temple Smoke',
          x: 305,
          y: 205,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Temple: перетяжка з CT закрита, але перевірте Donut і кут біля виходу з A Main.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'ancient-ct-awp-tmid',
          site: 'Mid',
          name: 'T Mid / Elbow AWP',
          x: 478,
          y: 555,
          zoneX: 472,
          zoneY: 295,
          radius: 135,
          warning:
            'Відкрита лінія T AWP з Elbow/Mid: вихід CT у Red Room чи перестрілка на Mid без диму або флешу підставляє під швидкий снайперський пік.',
        },
        {
          id: 'ancient-ct-awp-amain',
          site: 'A',
          name: 'A Main T AWP',
          x: 195,
          y: 425,
          zoneX: 290,
          zoneY: 255,
          radius: 118,
          warning:
            'Відкрита лінія з A Main: опорники на сайті A чи в Temple без стоп-смоку в Main потрапляють під чистий пік AWP атаки.',
        },
        {
          id: 'ancient-ct-awp-bramp',
          site: 'B',
          name: 'B Ramp / Doors T AWP',
          x: 785,
          y: 565,
          zoneX: 775,
          zoneY: 385,
          radius: 118,
          warning:
            'Простріл із B Ramp/Doors: гравці B на Pillar чи Long без диму/флешу відкриті під снайпера та вихід атаки через рампу.',
        },
      ],
      ratSpots: [
        {
          id: 'ancient-ct-risk-bramp',
          site: 'B',
          name: 'B Ramp / Lane Fast Hit',
          x: 780,
          y: 520,
          radius: 80,
          watchX: 755,
          watchY: 405,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Неприкритий B Ramp: без раннього стоп-моліка, HE чи смоку на двері/рампу T миттєво вриваються в B під флешки.',
        },
        {
          id: 'ancient-ct-risk-cave',
          site: 'B',
          name: 'Cave (Cheetah) Split',
          x: 662,
          y: 445,
          radius: 78,
          watchX: 745,
          watchY: 400,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Вразливий прохід Cave (Cheetah): без стоп-утиліті атака з Mid заходить у Cave і зрізає опорників B у фланг одночасно з B Ramp.',
        },
        {
          id: 'ancient-ct-risk-amain',
          site: 'A',
          name: 'A Main Fast Exec',
          x: 195,
          y: 360,
          radius: 76,
          watchX: 285,
          watchY: 255,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Незатриманий A Main: без стоп-смоку, моліка чи HE на вході атака швидко займає сайт A ще до ротації з Mid.',
        },
        {
          id: 'ancient-ct-risk-donut',
          site: 'A',
          name: 'Donut Crunch / Lurk',
          x: 308,
          y: 375,
          radius: 75,
          watchX: 305,
          watchY: 265,
          watchRadius: 135,
          allowSmoke: false,
          warning:
            'Ризик флангу через Donut: після втрати Mid без моліка чи флешки T заходять у Donut і закривають опорника A в кліщі з A Main.',
        },
        {
          id: 'ancient-ct-risk-elbow',
          site: 'Mid',
          name: 'Mid / Elbow Fast Control',
          x: 485,
          y: 515,
          radius: 76,
          watchX: 472,
          watchY: 360,
          watchRadius: 145,
          allowSmoke: false,
          warning:
            'Незатриманий вихід на Mid (Elbow): без раннього HE/моліка чи флешки T безкоштовно забирають центр і відкривають спліти на обидва пленти.',
        },
      ],
      smokeNuances: [
        {
          id: 'ancient-ct-smoke-amain',
          site: 'A',
          name: 'A Main Stop Smoke',
          x: 195,
          y: 355,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку A Main: прохід закритий, але T можуть розбити дим HE-гранатою або вдарити одночасно через Donut — контролюйте Mid.',
        },
        {
          id: 'ancient-ct-smoke-mid',
          site: 'Mid',
          name: 'Mid / Elbow Stop Smoke',
          x: 480,
          y: 485,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку Mid: снайпера на Elbow відрізано, але T можуть піджати Cave або вийти в Donut під флеш крізь дим.',
        },
        {
          id: 'ancient-ct-smoke-bramp',
          site: 'B',
          name: 'B Ramp / Doors Stop Smoke',
          x: 782,
          y: 515,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку B Ramp: прямий вихід на B зупинено, але залишається небезпечний захід із Cave (Cheetah) та HE-брейк смоку в дверях.',
        },
        {
          id: 'ancient-ct-smoke-cave',
          site: 'B',
          name: 'Cave Defensive Smoke',
          x: 662,
          y: 415,
          triggerRadius: 64,
          warning:
            'Контр-гра проти смоку Cave: печеру закрито, але атака може кинути поп-флеш із Cave або прискорити B Ramp у таймінг.',
        },
      ],
    },
  },

  de_anubis: {
    T: {
      sniperLines: [
        {
          id: 'anubis-awp-mid',
          site: 'Mid',
          name: 'Mid Double Doors AWP',
          x: 565,
          y: 365,
          zoneX: 550,
          zoneY: 495,
          radius: 130,
          warning:
            'Відкритий приціл AWP із Mid: прохід по центру без смоку або флешки легко знімає снайпер із Double Doors.',
        },
        {
          id: 'anubis-awp-water',
          site: 'Mid',
          name: 'Water / Canal Connector',
          x: 590,
          y: 580,
          zoneX: 685,
          zoneY: 550,
          radius: 115,
          warning:
            'Відкрита лінія по Water / Connector: спуск у воду без флешки чи контролю Mid підставляє під кросфаєр із Connector та A.',
        },
        {
          id: 'anubis-awp-heaven',
          site: 'A',
          name: 'A Heaven / Plateau AWP',
          x: 695,
          y: 235,
          zoneX: 770,
          zoneY: 315,
          radius: 115,
          warning:
            'Відкрита лінія з Heaven (A): без смоку на Heaven/Camera снайпер легко контролює весь вихід із A Main.',
        },
        {
          id: 'anubis-awp-btemple',
          site: 'B',
          name: 'B Palace / Temple AWP',
          x: 340,
          y: 355,
          zoneX: 315,
          zoneY: 500,
          radius: 110,
          warning:
            'Відкрита лінія з Back B (Palace): вихід із B Main без диму на Temple дає опорнику пряму дуель.',
        },
      ],
      ratSpots: [
        {
          id: 'anubis-rat-dark',
          site: 'B',
          name: 'Dark (B)',
          x: 278,
          y: 480,
          radius: 72,
          warning:
            'Ризик карману: кут Dark зліва на B не перевірений моліком чи флешкою — дуже популярна позиція опорника.',
        },
        {
          id: 'anubis-rat-pillar',
          site: 'B',
          name: 'Pillar (B Site)',
          x: 332,
          y: 492,
          radius: 68,
          warning:
            'Ризик карману: за Pillar на B може сидіти захисник — вибийте позицію Molotov або HE перед заходом на плент.',
        },
        {
          id: 'anubis-rat-ebox',
          site: 'B',
          name: 'E-box / Connector',
          x: 398,
          y: 580,
          radius: 75,
          warning:
            'Ризик карману: E-box (Connector) не контролюється utility — ворог може вийти в спину гравцям на B або у Water.',
        },
        {
          id: 'anubis-rat-amain',
          site: 'A',
          name: 'Close A Main / Steps',
          x: 828,
          y: 435,
          radius: 72,
          warning:
            'Ризик карману: сходи A Main не зачищені — CT часто піджимають під ближній кут із пістолетами-кулеметами.',
        },
        {
          id: 'anubis-rat-fountain',
          site: 'A',
          name: 'Fountain / Back A',
          x: 795,
          y: 225,
          radius: 72,
          warning:
            'Ризик карману: кут Fountain позаду A не вибитий моліком — там часто чекають на вихід із Connector/Main.',
        },
      ],
      smokeNuances: [
        {
          id: 'anubis-smoke-ebox',
          site: 'B',
          name: 'E-box / Connector Smoke',
          x: 400,
          y: 580,
          triggerRadius: 65,
          warning:
            'Нюанс смоку E-box: Connector закрито, але опорники на Pillar та Back B (Palace) можуть зіграти кросфаєр — додайте молік за Pillar.',
        },
        {
          id: 'anubis-smoke-heaven',
          site: 'A',
          name: 'Heaven / Camera Smoke (A)',
          x: 685,
          y: 255,
          triggerRadius: 68,
          warning:
            'Нюанс смоку Heaven: верх перекрито, але перевірте ближній кут A Main та Fountain — звідти часто дають контр-флеш.',
        },
        {
          id: 'anubis-smoke-temple',
          site: 'B',
          name: 'B Palace / Temple Smoke',
          x: 328,
          y: 375,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Temple: Back B відрізано, але залишаються E-box і лівий кут Dark — обовʼязково зачистіть Dark.',
        },
        {
          id: 'anubis-smoke-mid',
          site: 'Mid',
          name: 'Mid Smoke',
          x: 565,
          y: 445,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Mid: центр закритий, але CT можуть швидко дропнутися у Water і перехопити спину через Connector.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'anubis-ct-awp-midbridge',
          site: 'Mid',
          name: 'Top Mid / Bridge T AWP',
          x: 555,
          y: 565,
          zoneX: 565,
          zoneY: 365,
          radius: 130,
          warning:
            'Відкритий приціл T AWP із Bridge/Mid: перебіжка або пік Double Doors без смоку чи флешу дуже часто закінчується миттєвим опен-кілом атаки.',
        },
        {
          id: 'anubis-ct-awp-amain',
          site: 'A',
          name: 'A Main / Rugs T AWP',
          x: 830,
          y: 445,
          zoneX: 745,
          zoneY: 275,
          radius: 120,
          warning:
            'Відкрита лінія з A Main: опорники на A Site і Plateau без стоп-смоку чи флешки потрапляють під снайпера зі сходів A Main.',
        },
        {
          id: 'anubis-ct-awp-bmain',
          site: 'B',
          name: 'B Main / Street T AWP',
          x: 215,
          y: 575,
          zoneX: 325,
          zoneY: 465,
          radius: 118,
          warning:
            'Простріл із B Main: гравці на B Site або виході з Temple/Palace без диму на вході відкриті під ранній пік AWP атаки.',
        },
        {
          id: 'anubis-ct-awp-water',
          site: 'Mid',
          name: 'Canal / Water → Connector',
          x: 685,
          y: 550,
          zoneX: 530,
          zoneY: 565,
          radius: 112,
          warning:
            'Відкрита лінія по Canal/Water: спуск захисників у воду або контроль Connector без флешки чи диму карається снайпером із Water.',
        },
      ],
      ratSpots: [
        {
          id: 'anubis-ct-risk-bmain',
          site: 'B',
          name: 'B Main Fast Exec',
          x: 245,
          y: 540,
          radius: 78,
          watchX: 325,
          watchY: 480,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Неприкритий B Main: без раннього стоп-моліка, HE або смоку атака миттєво вривається на B через вузький вхід і забирає Pillar/Dark.',
        },
        {
          id: 'anubis-ct-risk-ebox',
          site: 'B',
          name: 'Connector (E-box) Lurk / Split',
          x: 400,
          y: 580,
          radius: 76,
          watchX: 335,
          watchY: 495,
          watchRadius: 145,
          allowSmoke: true,
          warning:
            'Неконтрольований Connector (E-box): якщо T забрали Water без стоп-утиліті, гравець атаки заходить в E-box і ламає захист B у спину.',
        },
        {
          id: 'anubis-ct-risk-amain',
          site: 'A',
          name: 'A Main / Steps Rush',
          x: 825,
          y: 425,
          radius: 78,
          watchX: 755,
          watchY: 275,
          watchRadius: 155,
          allowSmoke: true,
          warning:
            'Незатриманий A Main: без стоп-моліка чи диму на сходах швидкий захід на A не залишає часу ротації з Mid/CT.',
        },
        {
          id: 'anubis-ct-risk-watera',
          site: 'A',
          name: 'Water → A Connector Split',
          x: 710,
          y: 445,
          radius: 76,
          watchX: 745,
          watchY: 295,
          watchRadius: 150,
          allowSmoke: false,
          warning:
            'Ризик A-спліту через Water/Connector: без гранат чи інфи по воді атака виходить під Plateau одночасно з A Main.',
        },
        {
          id: 'anubis-ct-risk-midcrunch',
          site: 'Mid',
          name: 'Mid Doors / Bridge Push',
          x: 560,
          y: 455,
          radius: 75,
          watchX: 560,
          watchY: 360,
          watchRadius: 135,
          allowSmoke: false,
          warning:
            'Незатриманий пуш Mid: без стоп-моліка/HE чи флешки T проривають Double Doors і миттєво відкривають вихід на обидва пленти.',
        },
      ],
      smokeNuances: [
        {
          id: 'anubis-ct-smoke-bmain',
          site: 'B',
          name: 'B Main Stop Smoke',
          x: 250,
          y: 540,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку B Main: вхід із вулиці закрито, але T часто переводять атаку в Water → E-box або вилітають під флеш із B Main.',
        },
        {
          id: 'anubis-ct-smoke-amain',
          site: 'A',
          name: 'A Main Stop Smoke',
          x: 822,
          y: 415,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку A Main: сходи перекриті, але T можуть розбити смок HE або синхронізувати спліт із Mid/Water — тримайте Connector.',
        },
        {
          id: 'anubis-ct-smoke-mid',
          site: 'Mid',
          name: 'Mid Double Doors Smoke',
          x: 565,
          y: 425,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку Mid: двері закриті, але без інфи по Water атака тихо спускається в Canal під B E-box або A Connector.',
        },
        {
          id: 'anubis-ct-smoke-ebox',
          site: 'B',
          name: 'Connector (E-box) Stop Smoke',
          x: 400,
          y: 580,
          triggerRadius: 64,
          warning:
            'Контр-гра проти смоку E-box: Connector перекритий, але T можуть кинути флешку крізь дим або вдарити одночасно з B Main.',
        },
      ],
    },
  },

  de_nuke: {
    T: {
      sniperLines: [
        {
          id: 'nuke-awp-outside',
          site: 'Mid',
          name: 'Outside / Garage AWP',
          x: 715,
          y: 665,
          zoneX: 545,
          zoneY: 670,
          radius: 135,
          warning:
            'Відкрита лінія на Outside з Garage: перехід вулиці без стінки смоків підставляє команду під снайпера з Garage і Heaven.',
        },
        {
          id: 'nuke-awp-heaven',
          site: 'A',
          name: 'Heaven (A Site)',
          x: 645,
          y: 465,
          zoneX: 575,
          zoneY: 510,
          radius: 105,
          warning:
            'Відкрита лінія з Heaven: вихід на A із Hut/Squeaky без смоку чи флешки у Heaven дає снайперу перевагу по висоті.',
        },
        {
          id: 'nuke-awp-ramp',
          site: 'B',
          name: 'Ramp Headshot AWP',
          x: 565,
          y: 350,
          zoneX: 555,
          zoneY: 415,
          radius: 100,
          warning:
            'Відкритий кут на Ramp: захід у рампу без флешки чи моліка на Headshot небезпечний через вузький коридор.',
        },
        {
          id: 'nuke-lower-awp-window',
          site: 'B',
          name: 'Control Room / Window (B)',
          floor: 'lower',
          x: 535,
          y: 485,
          zoneX: 555,
          zoneY: 575,
          radius: 110,
          warning:
            'Відкрита лінія з Control Room / Window на B: вихід через Double Doors або Vent без смоку чи флешу потрапляє під опорника у вікні.',
        },
      ],
      ratSpots: [
        {
          id: 'nuke-rat-hut',
          site: 'A',
          name: 'Hut / Close A',
          x: 518,
          y: 555,
          radius: 68,
          warning:
            'Ризик карману: верх/низ Hut не перевірені моліком — опорник може сидіти прямо над входом із Hut.',
        },
        {
          id: 'nuke-rat-hell',
          site: 'A',
          name: 'Hell / Lockers',
          x: 648,
          y: 510,
          radius: 68,
          warning:
            'Ризик карману: позиція Hell не зачищена — звідти швидко виходять у спину або підтримують Heaven.',
        },
        {
          id: 'nuke-rat-redbox',
          site: 'Mid',
          name: 'Red Box / Secret Corner',
          x: 570,
          y: 710,
          radius: 75,
          warning:
            'Ризик карману: за Red Box на вулиці може чекати агресивний CT під смок — перевірте кут перед спуском у Secret.',
        },
        {
          id: 'nuke-rat-vent',
          site: 'A',
          name: 'Vent / Squeaky Close',
          x: 540,
          y: 570,
          radius: 65,
          warning:
            'Ризик карману: біля Squeaky/Vent може стояти ближній гравець із шотганом або SMG під флешку.',
        },
        {
          id: 'nuke-rat-trophy',
          site: 'B',
          name: 'Radio / Trophy',
          x: 480,
          y: 465,
          radius: 70,
          warning:
            'Ризик карману: кут Radio/Trophy на шляху до Ramp часто піджимають CT для швидкої інфи.',
        },
        {
          id: 'nuke-lower-rat-dark',
          site: 'B',
          name: 'Dark / Back Site (B)',
          floor: 'lower',
          x: 615,
          y: 540,
          radius: 68,
          warning:
            'Ризик карману на B: позиція Dark за реактором не вибита моліком або HE — опорник може забрати в спину під час пленту.',
        },
        {
          id: 'nuke-lower-rat-decon',
          site: 'B',
          name: 'Decon / Single Door (B)',
          floor: 'lower',
          x: 610,
          y: 620,
          radius: 65,
          warning:
            'Ризик карману на B: біля Single Door / Decon може чекати ближній захисник із SMG — перевірте кут перед виходом.',
        },
      ],
      smokeNuances: [
        {
          id: 'nuke-smoke-outside',
          site: 'Mid',
          name: 'Outside Wall Smoke',
          x: 590,
          y: 685,
          triggerRadius: 75,
          warning:
            'Нюанс смоку Outside: дає пройти в Secret, але остерігайтесь прострілів із Garage та піджиму CT за Red Box.',
        },
        {
          id: 'nuke-smoke-mini',
          site: 'A',
          name: 'Main / Mini Smoke',
          x: 575,
          y: 620,
          triggerRadius: 60,
          warning:
            'Нюанс смоку Mini: нижній вихід закрито, але Heaven залишається повністю відкритим — додайте флеш наверх або смок у Heaven.',
        },
        {
          id: 'nuke-smoke-heaven',
          site: 'A',
          name: 'Heaven Smoke',
          x: 645,
          y: 465,
          triggerRadius: 60,
          warning:
            'Нюанс смоку Heaven: верх перекрито, але опорник може дропнутися в Hell або зіграти впритул під Hut/Vent.',
        },
        {
          id: 'nuke-lower-smoke-double',
          site: 'B',
          name: 'Double Doors / Ramp Smoke (B)',
          floor: 'lower',
          x: 545,
          y: 625,
          triggerRadius: 62,
          warning:
            'Нюанс смоку на B: прохід закритий, але залишаються Window і темна зона за реактором — додайте молік у Dark або флеш.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'nuke-ct-awp-tsilo',
          site: 'Mid',
          name: 'T Silo / Outside Yard AWP',
          x: 485,
          y: 650,
          zoneX: 665,
          zoneY: 665,
          radius: 135,
          warning:
            'Відкрита лінія T AWP із Silo та T-Outside: пік вулиці з Garage чи Heaven без смоку або флешу підставляє CT під дальній приціл атаки.',
        },
        {
          id: 'nuke-ct-awp-lobby',
          site: 'A',
          name: 'Squeaky / Hut → A Site & Heaven',
          x: 505,
          y: 560,
          zoneX: 595,
          zoneY: 510,
          radius: 108,
          warning:
            'Простріл із Hut/Squeaky на A: гравці на Main або Heaven без диму/флешки ловлять швидкий пік при відкритті дверей і виході з будки.',
        },
        {
          id: 'nuke-ct-awp-trophy',
          site: 'B',
          name: 'Trophy / Radio → Ramp',
          x: 485,
          y: 455,
          zoneX: 560,
          zoneY: 385,
          radius: 102,
          warning:
            'Відкрита лінія атаки з Radio/Trophy на Ramp: без стоп-смоку чи флешки опорник рампи відкритий під префайр і AWP атаки.',
        },
        {
          id: 'nuke-ct-lower-awp-secret',
          site: 'B',
          name: 'Secret Hall / Doors → B Site',
          floor: 'lower',
          x: 635,
          y: 635,
          zoneX: 560,
          zoneY: 560,
          radius: 112,
          warning:
            'Відкрита лінія на нижньому поверсі (Secret → B): без смоку в прохід або контр-флешки захисники на B та у Window ловлять пік із коридору.',
        },
      ],
      ratSpots: [
        {
          id: 'nuke-ct-risk-hut',
          site: 'A',
          name: 'Hut / Squeaky Fast A Rush',
          x: 522,
          y: 558,
          radius: 72,
          watchX: 585,
          watchY: 515,
          watchRadius: 125,
          allowSmoke: true,
          warning:
            'Неприкриті Hut і Squeaky: без раннього стоп-моліка чи HE на вихід із будки/дверей атака залітає на A і дропається у Vent за секунди.',
        },
        {
          id: 'nuke-ct-risk-secret',
          site: 'Mid',
          name: 'Outside → Secret Push',
          x: 605,
          y: 705,
          radius: 82,
          watchX: 695,
          watchY: 665,
          watchRadius: 140,
          allowSmoke: true,
          warning:
            'Неконтрольований прохід у Secret: без моліка, HE чи флешки в стінку смоків T безперешкодно спускаються в Secret на B.',
        },
        {
          id: 'nuke-ct-risk-ramp',
          site: 'B',
          name: 'Ramp Fast Rush',
          x: 540,
          y: 425,
          radius: 74,
          watchX: 565,
          watchY: 365,
          watchRadius: 120,
          allowSmoke: true,
          warning:
            'Вразливий вхід на Ramp: без стоп-моліка, HE або смоку на двері Trophy атака пробиває опорника рампи і миттєво забирає спуск на B.',
        },
        {
          id: 'nuke-ct-risk-main',
          site: 'A',
          name: 'Outside → Main (Mini) Crunch',
          x: 575,
          y: 622,
          radius: 70,
          watchX: 600,
          watchY: 530,
          watchRadius: 120,
          allowSmoke: false,
          warning:
            'Ризик заходу через Main (Mini): без контролю вулиці та HE/моліка T заходять у спину опорникам A одночасно з Hut.',
        },
        {
          id: 'nuke-ct-risk-ventdive',
          site: 'A',
          name: 'Squeaky → Vent Fast Dive',
          x: 548,
          y: 572,
          radius: 65,
          watchX: 575,
          watchY: 515,
          watchRadius: 105,
          allowSmoke: false,
          warning:
            'Ризик швидкого дропу у Vent: без гранати (HE/молік) біля дверей T миттєво падають на B, обходячи Ramp і Secret.',
        },
        {
          id: 'nuke-ct-lower-risk-vent',
          site: 'B',
          name: 'Vent Drop (B Lower)',
          floor: 'lower',
          x: 562,
          y: 580,
          radius: 68,
          watchX: 575,
          watchY: 535,
          watchRadius: 125,
          allowSmoke: false,
          warning:
            'Ризик дропу з Vent на B: без контролю або моліка/HE під вент атака випадає в спину опорникам на Double Doors і Ramp.',
        },
        {
          id: 'nuke-ct-lower-risk-ramp',
          site: 'B',
          name: 'Lower Ramp Rush (B)',
          floor: 'lower',
          x: 565,
          y: 425,
          radius: 72,
          watchX: 565,
          watchY: 525,
          watchRadius: 135,
          allowSmoke: true,
          warning:
            'Неприкритий спуск із Ramp на B: без стоп-смоку, моліка чи флешки атака вибиває Window і ставить бомбу за реактором.',
        },
      ],
      smokeNuances: [
        {
          id: 'nuke-ct-smoke-outside',
          site: 'Mid',
          name: 'Outside Defensive / Garage Smoke',
          x: 615,
          y: 680,
          triggerRadius: 72,
          warning:
            'Контр-гра проти смоку Outside: перекриває дальній пік, але T можуть піджати Red Box або тихо проскочити в Secret під край диму.',
        },
        {
          id: 'nuke-ct-smoke-hut',
          site: 'A',
          name: 'Hut / Squeaky Stop Smoke',
          x: 525,
          y: 558,
          triggerRadius: 62,
          warning:
            'Контр-гра проти смоку Hut/Squeaky: прямий вихід на A затримано, але T можуть вийти крізь дим у Vent або розбити смок HE — слухайте двері.',
        },
        {
          id: 'nuke-ct-smoke-ramp',
          site: 'B',
          name: 'Ramp / Trophy Stop Smoke',
          x: 532,
          y: 435,
          triggerRadius: 64,
          warning:
            'Контр-гра проти смоку Ramp: прохід на рампу закрито, але атака часто дає поп-флеш через смок або розвертає атаку на A через Lobby.',
        },
        {
          id: 'nuke-ct-lower-smoke-double',
          site: 'B',
          name: 'B Double Doors / Secret Stop Smoke',
          floor: 'lower',
          x: 595,
          y: 622,
          triggerRadius: 65,
          warning:
            'Контр-гра проти смоку на B Lower: Secret/Double Doors закрито, але залишаються захід із Ramp та дроп із Vent — контролюйте верхні таймінги.',
        },
      ],
    },
  },

  de_vertigo: {
    T: {
      sniperLines: [
        {
          id: 'vertigo-awp-aramp',
          site: 'A',
          name: 'A Ramp / Headshot AWP',
          x: 750,
          y: 520,
          zoneX: 615,
          zoneY: 610,
          radius: 125,
          warning:
            'Відкрита лінія на A Ramp: підйом по рампі без диму або флешки підставляє команду під приціл із Headshot та Short.',
        },
        {
          id: 'vertigo-awp-mid',
          site: 'Mid',
          name: 'Mid CT / Boost AWP',
          x: 515,
          y: 315,
          zoneX: 435,
          zoneY: 420,
          radius: 120,
          warning:
            'Відкритий приціл AWP із CT Mid: контроль центру без смоку на Mid або флешки легко карається снайпером.',
        },
        {
          id: 'vertigo-awp-bstairs',
          site: 'B',
          name: 'B Electric / Stairs AWP',
          x: 315,
          y: 245,
          zoneX: 205,
          zoneY: 365,
          radius: 115,
          warning:
            'Відкрита лінія на B Stairs: вихід зі сходів без флешки чи диму на Electric відкриває чистий пік опорнику B.',
        },
        {
          id: 'vertigo-lower-awp-aramp',
          site: 'A',
          name: 'Lower A Ramp (Top Ramp)',
          floor: 'lower',
          x: 565,
          y: 585,
          zoneX: 585,
          zoneY: 715,
          radius: 115,
          warning:
            'Відкрита лінія на Lower A Ramp: агресивний пік CT зверху рампи контролює підхід із T Spawn без флешки чи раннього смоку.',
        },
        {
          id: 'vertigo-lower-awp-bstairs',
          site: 'B',
          name: 'Lower B Stairs (Top Stairs)',
          floor: 'lower',
          x: 205,
          y: 392,
          zoneX: 215,
          zoneY: 488,
          radius: 105,
          warning:
            'Відкритий приціл по Lower B Stairs: підйом сходами без флешки або диму підставляє під AWP/опорника з верху B Stairs.',
        },
        {
          id: 'vertigo-lower-awp-midbottom',
          site: 'Mid',
          name: 'Mid Bottom / Lower Connector',
          floor: 'lower',
          x: 422,
          y: 432,
          zoneX: 402,
          zoneY: 585,
          radius: 105,
          warning:
            'Відкрита лінія через Mid Bottom / Lower Connector: швидкий піджим CT знизу мідла ловить перетяжку з T Spawn без флешки чи контролю.',
        },
      ],
      ratSpots: [
        {
          id: 'vertigo-rat-sandbags',
          site: 'A',
          name: 'Sandbags (A Ramp)',
          x: 545,
          y: 605,
          radius: 70,
          warning:
            'Ризик карману: Sandbags біля A Ramp не перевірені моліком — там може сидіти CT у щільному куті.',
        },
        {
          id: 'vertigo-rat-shorta',
          site: 'A',
          name: 'Short A / Scaffolding',
          x: 605,
          y: 540,
          radius: 70,
          warning:
            'Ризик карману: Short A не зачищений гранатою — опорник може зайти в борт під час підйому по A Ramp.',
        },
        {
          id: 'vertigo-rat-headshot',
          site: 'A',
          name: 'Headshot / Back A',
          x: 755,
          y: 525,
          radius: 72,
          warning:
            'Ризик карману: позиція Headshot за A не вибита Molotov чи HE — звідти дуже важко перестріляти опорника без гранат.',
        },
        {
          id: 'vertigo-rat-electric',
          site: 'B',
          name: 'Electric / Generator (B)',
          x: 315,
          y: 255,
          radius: 72,
          warning:
            'Ризик карману: позиція Electric/Generator не перевірена — захисник контролює весь плент B із укриття.',
        },
        {
          id: 'vertigo-rat-quad',
          site: 'B',
          name: 'Quad / Close B Stairs',
          x: 190,
          y: 320,
          radius: 72,
          warning:
            'Ризик карману: ближній кут Quad біля B Stairs не зачищений — небезпека отримати спрей упритул.',
        },
        {
          id: 'vertigo-lower-rat-tapproach',
          site: 'A',
          name: 'Lower A Ramp / Yellow Corner',
          floor: 'lower',
          x: 535,
          y: 635,
          radius: 68,
          warning:
            'Ризик карману на Lower A: ближній кут біля підйому на A Ramp часто піджимають CT із SMG/шотганом — перевірте флешкою або моліком.',
        },
        {
          id: 'vertigo-lower-rat-bstairs-cubby',
          site: 'B',
          name: 'Lower B Stairs / Lobby Cubby',
          floor: 'lower',
          x: 305,
          y: 470,
          radius: 68,
          warning:
            'Ризик карману біля Lower B Stairs: кут у лобі перед сходами на B не зачищений utility — опорник може зустріти впритул.',
        },
        {
          id: 'vertigo-lower-rat-elevator',
          site: 'Mid',
          name: 'Elevator Shaft / Lower Hall',
          floor: 'lower',
          x: 545,
          y: 505,
          radius: 70,
          warning:
            'Ризик карману в Elevator Hall / Mid Bottom: за ящиком біля шахти ліфта може ховатися агресивний гравець для удару в спину.',
        },
        {
          id: 'vertigo-lower-rat-connector',
          site: 'Mid',
          name: 'Lower Connector / Ladder Corner',
          floor: 'lower',
          x: 375,
          y: 530,
          radius: 65,
          warning:
            'Ризик карману в Lower Connector: вузький перехід між Lower B та Mid Bottom небезпечний без флешки чи HE.',
        },
      ],
      smokeNuances: [
        {
          id: 'vertigo-smoke-asite',
          site: 'A',
          name: 'A Site Plant Smoke',
          x: 685,
          y: 545,
          triggerRadius: 68,
          warning:
            'Нюанс смоку на A: дозволяє поставити бомбу, але остерігайтесь прострілів крізь дим із Headshot та швидкої ротації з Elevator.',
        },
        {
          id: 'vertigo-smoke-elevator',
          site: 'A',
          name: 'Elevator / Heaven Smoke',
          x: 681,
          y: 445,
          triggerRadius: 64,
          warning:
            'Нюанс смоку Elevator: ліфт закрито, але залишаються Headshot та Short A — закиньте молік у Headshot.',
        },
        {
          id: 'vertigo-smoke-mid',
          site: 'Mid',
          name: 'CT Mid Smoke',
          x: 505,
          y: 320,
          triggerRadius: 64,
          warning:
            'Нюанс смоку CT Mid: центр перекритий, але захисники можуть піджати Boost або дати кросфаєр із B Connector.',
        },
        {
          id: 'vertigo-smoke-bct',
          site: 'B',
          name: 'B Generator / CT Smoke',
          x: 345,
          y: 240,
          triggerRadius: 65,
          warning:
            'Нюанс смоку CT B: підхід із CT перекритий, але перевірте ближній кут Quad та White Box перед виходом зі сходів.',
        },
        {
          id: 'vertigo-lower-smoke-aramp',
          site: 'A',
          name: 'Lower A Ramp Smoke',
          floor: 'lower',
          x: 575,
          y: 640,
          triggerRadius: 68,
          warning:
            'Нюанс смоку на Lower A Ramp: дим перекриває прямий пік із верху рампи, але CT можуть піджатися впритул під край диму або кинути HE по таймінгу.',
        },
        {
          id: 'vertigo-lower-smoke-bstairs',
          site: 'B',
          name: 'Lower B Stairs Smoke',
          floor: 'lower',
          x: 210,
          y: 445,
          triggerRadius: 65,
          warning:
            'Нюанс смоку на Lower B Stairs: сходи закриті від далекого прицілу, але остерігайтеся піджиму впритул за ящиком на сходах або поп-флешу зверху.',
        },
        {
          id: 'vertigo-lower-smoke-midbottom',
          site: 'Mid',
          name: 'Mid Bottom / Lower Connector Smoke',
          floor: 'lower',
          x: 425,
          y: 515,
          triggerRadius: 65,
          warning:
            'Нюанс смоку в Mid Bottom / Connector: центр нижнього поверху відрізано, але ворог може тихо проскочити через Elevator Shaft або бічний прохід у спину.',
        },
      ],
    },
    CT: {
      sniperLines: [
        {
          id: 'vertigo-ct-awp-aramp',
          site: 'A',
          name: 'A Ramp T AWP',
          x: 575,
          y: 675,
          zoneX: 715,
          zoneY: 555,
          radius: 125,
          warning:
            'Відкрита лінія T AWP з A Ramp: захисники на Short, Headshot чи сайті A без стоп-смоку або флешки відкриті під ранній пік знизу рампи.',
        },
        {
          id: 'vertigo-ct-awp-tmid',
          site: 'Mid',
          name: 'T Mid / Connector AWP',
          x: 415,
          y: 480,
          zoneX: 510,
          zoneY: 340,
          radius: 120,
          warning:
            'Простріл T AWP по Mid: опорник на CT Mid або Boost без смоку в мідл чи контр-флешу потрапляє під прямий пік атаки.',
        },
        {
          id: 'vertigo-ct-awp-bstairs',
          site: 'B',
          name: 'B Stairs T AWP',
          x: 205,
          y: 420,
          zoneX: 255,
          zoneY: 255,
          radius: 115,
          warning:
            'Відкрита лінія з B Stairs: опорник на B Site чи Electric без стоп-смоку на сходи відкритий під швидкий пік зі сходів.',
        },
        {
          id: 'vertigo-ct-lower-awp-aramp',
          site: 'A',
          name: 'Lower A Ramp (T Approach AWP)',
          floor: 'lower',
          x: 585,
          y: 735,
          zoneX: 565,
          zoneY: 605,
          radius: 115,
          warning:
            'Відкрита лінія на Lower A Ramp: агресивний піджим CT униз по рампі без флешки чи смоку карається снайпером із підходу T Spawn.',
        },
        {
          id: 'vertigo-ct-lower-awp-bstairs',
          site: 'B',
          name: 'Lower B Lobby → B Stairs AWP',
          floor: 'lower',
          x: 245,
          y: 505,
          zoneX: 205,
          zoneY: 405,
          radius: 105,
          warning:
            'Лінія T AWP у Lower B Lobby: спуск CT по B Stairs без флешки або диму потрапляє під префайр атаки знизу.',
        },
        {
          id: 'vertigo-ct-lower-awp-midbottom',
          site: 'Mid',
          name: 'T Spawn → Mid Bottom AWP',
          floor: 'lower',
          x: 395,
          y: 625,
          zoneX: 435,
          zoneY: 465,
          radius: 105,
          warning:
            'Простріл із T Spawn у Mid Bottom: агресивний піджим CT через нижній мідл без флешки чи диму відкритий під снайпера атаки.',
        },
      ],
      ratSpots: [
        {
          id: 'vertigo-ct-risk-aramp',
          site: 'A',
          name: 'A Ramp Fast Hit',
          x: 585,
          y: 625,
          radius: 78,
          watchX: 690,
          watchY: 565,
          watchRadius: 150,
          allowSmoke: true,
          warning:
            'Неприкрита A Ramp: без раннього стоп-моліка, HE чи смоку на рампу атака забирає Yellow/Short і миттєво заходить на A.',
        },
        {
          id: 'vertigo-ct-risk-bstairs',
          site: 'B',
          name: 'B Stairs Fast Rush',
          x: 208,
          y: 368,
          radius: 76,
          watchX: 255,
          watchY: 255,
          watchRadius: 150,
          allowSmoke: true,
          warning:
            'Незатримана атака по B Stairs: без стоп-моліка, HE або диму на сходи раш B змітає опорника на Quad/Electric.',
        },
        {
          id: 'vertigo-ct-risk-midsplit',
          site: 'Mid',
          name: 'Mid → B/A Split Push',
          x: 455,
          y: 405,
          radius: 76,
          watchX: 495,
          watchY: 325,
          watchRadius: 135,
          allowSmoke: true,
          warning:
            'Неконтрольований Mid: без стоп-утиліті T проходять центр і відкривають спліт у B Connector або Elevator/CT Spawn.',
        },
        {
          id: 'vertigo-ct-risk-shorta',
          site: 'A',
          name: 'Short A / Scaffolding Crunch',
          x: 605,
          y: 540,
          radius: 72,
          watchX: 695,
          watchY: 545,
          watchRadius: 135,
          allowSmoke: false,
          warning:
            'Вразливий Short A: без моліка чи HE під Scaffolding атака пробиває короткий вихід і відсікає захисників на Elevator.',
        },
        {
          id: 'vertigo-ct-risk-aplant',
          site: 'A',
          name: 'A Default Plant (Smoke Wall)',
          x: 695,
          y: 565,
          radius: 72,
          watchX: 700,
          watchY: 530,
          watchRadius: 120,
          allowSmoke: false,
          warning:
            'Неприкритий дефолт-плент на A: без стоп-моліка чи HE за стінку диму T безперешкодно ставлять C4 під захистом A Ramp.',
        },
        {
          id: 'vertigo-ct-lower-risk-aramp',
          site: 'A',
          name: 'Lower A Ramp Timing Fight',
          floor: 'lower',
          x: 555,
          y: 650,
          radius: 70,
          watchX: 565,
          watchY: 610,
          watchRadius: 115,
          allowSmoke: true,
          warning:
            'Ризик таймінгу на Lower A Ramp: без раннього HE/моліка чи флешки атака першою займає підйом і вибиває агресивного CT.',
        },
        {
          id: 'vertigo-ct-lower-risk-blobby',
          site: 'B',
          name: 'Lower B Lobby Lurk',
          floor: 'lower',
          x: 295,
          y: 470,
          radius: 70,
          watchX: 245,
          watchY: 435,
          watchRadius: 115,
          allowSmoke: false,
          warning:
            'Ризик люрку в Lower B Lobby: без перевірки гранатою атака ховається за стінкою лобі й зрізає агресивний піджим CT зі сходів.',
        },
        {
          id: 'vertigo-ct-lower-risk-elevator',
          site: 'Mid',
          name: 'Lower Elevator / Mid Hall Lurk',
          floor: 'lower',
          x: 535,
          y: 505,
          radius: 70,
          watchX: 485,
          watchY: 495,
          watchRadius: 115,
          allowSmoke: false,
          warning:
            'Неконтрольований Lower Hall: атака може тихо перетягнутися через шахту ліфта/низ мідла в спину піджиму CT.',
        },
        {
          id: 'vertigo-ct-lower-risk-connector',
          site: 'Mid',
          name: 'Lower Connector Timing',
          floor: 'lower',
          x: 375,
          y: 530,
          radius: 68,
          watchX: 410,
          watchY: 480,
          watchRadius: 110,
          allowSmoke: false,
          warning:
            'Вразливий Lower Connector: вузький перехід між B і Mid небезпечний для агресії CT без поп-флешки чи HE.',
        },
      ],
      smokeNuances: [
        {
          id: 'vertigo-ct-smoke-aramp',
          site: 'A',
          name: 'A Ramp Stop Smoke',
          x: 585,
          y: 635,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку A Ramp: рампу перекрито, але T часто пробивають дим HE-гранатою або виходять під флеш у Short A — тримайте кросфаєр.',
        },
        {
          id: 'vertigo-ct-smoke-bstairs',
          site: 'B',
          name: 'B Stairs Stop Smoke',
          x: 208,
          y: 375,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку B Stairs: сходи закрито, але T можуть вистрибнути під поп-флеш на Quad або перевести тиск через Mid у B Connector.',
        },
        {
          id: 'vertigo-ct-smoke-mid',
          site: 'Mid',
          name: 'Mid Defensive Smoke',
          x: 465,
          y: 395,
          triggerRadius: 66,
          warning:
            'Контр-гра проти смоку Mid: прямий простріл перекрито, але T можуть тихо прокрастися вздовж краю в B Connector або піджати Elevator.',
        },
        {
          id: 'vertigo-ct-smoke-adefuse',
          site: 'A',
          name: 'A Site Retake / Defuse Smoke',
          x: 695,
          y: 565,
          triggerRadius: 68,
          warning:
            'Нюанс ретейк-смоку на A: дим дозволяє працювати по бомбі, але T зазвичай спамлять дефолт крізь дим із Ramp та тримають молік — додайте ретейк-флеш.',
        },
        {
          id: 'vertigo-ct-lower-smoke-aramp',
          site: 'A',
          name: 'Lower A Ramp Stop Smoke',
          floor: 'lower',
          x: 575,
          y: 650,
          triggerRadius: 68,
          warning:
            'Контр-гра проти смоку Lower A: підйом загальмовано, але T можуть розбити дим HE або дати ранню флеш наверх рампи.',
        },
        {
          id: 'vertigo-ct-lower-smoke-bstairs',
          site: 'B',
          name: 'Lower B Stairs Stop Smoke',
          floor: 'lower',
          x: 210,
          y: 445,
          triggerRadius: 65,
          warning:
            'Контр-гра проти смоку Lower B: сходи перекрито, але атака може перетягнутися через Lower Connector у Mid — не віддавайте контроль центру.',
        },
        {
          id: 'vertigo-ct-lower-smoke-midbottom',
          site: 'Mid',
          name: 'Lower Mid / Connector Smoke',
          floor: 'lower',
          x: 425,
          y: 515,
          triggerRadius: 65,
          warning:
            'Контр-гра проти смоку Mid Bottom: центр нижнього поверху закрито, але T можуть обійти через Lower B Lobby або A Ramp у таймінг.',
        },
      ],
    },
  },
};

// Expose both explicit side branches (`T`, `CT`) and top-level legacy aliases (`T`) for backwards compatibility.
export const MAP_TACTICS_DATA = Object.fromEntries(
  Object.entries(RAW_MAP_TACTICS_DATA).map(([mapKey, sides]) => [
    mapKey,
    {
      T: sides.T,
      CT: sides.CT,
      sniperLines: sides.T.sniperLines,
      ratSpots: sides.T.ratSpots,
      smokeNuances: sides.T.smokeNuances,
    },
  ])
);

export function getMapTacticsForSide(mapKey, side = 'T') {
  const mapEntry = MAP_TACTICS_DATA[mapKey];
  if (!mapEntry) return null;
  const normalizedSide = side === 'CT' ? 'CT' : 'T';
  return mapEntry[normalizedSide] || mapEntry.T || null;
}
