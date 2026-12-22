// Tactical knowledge base for CS2 Active Duty maps.
// Coordinates are in 1024x1024 official Valve PNG radar space (matching TacticBoard CANVAS_SIZE).
// Types:
//   - sniperLines: open AWP / long-angle sightlines (`x, y` = sniper vantage point, `zoneX, zoneY, radius` = exposed corridor)
//   - ratSpots: close pockets / off-angles that require Molotov / HE / Flash check
//   - smokeNuances: counter-play warnings triggered when a smoke lands near a key choke point

export const MAP_TACTICS_DATA = {
  de_mirage: {
    sniperLines: [
      {
        id: 'mirage-awp-window',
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
        name: 'Sandwich',
        x: 548,
        y: 635,
        radius: 75,
        warning:
          'Ризик карману: Sandwich не закритий моліком чи флешкою — там може сидіти опорник із SMG/шотганом для мультікілу.',
      },
      {
        id: 'mirage-rat-underpalace',
        name: 'Under Palace (Shadow)',
        x: 610,
        y: 760,
        radius: 75,
        warning:
          'Ризик карману: Under Palace (Shadow) не зачищений моліком або HE — опорник може відпустити перших і вбити в спину.',
      },
      {
        id: 'mirage-rat-firebox',
        name: 'Firebox',
        x: 515,
        y: 735,
        radius: 68,
        warning:
          'Ризик карману: позиція Firebox відкрита — без Molotov або HE опорник зможе тягнути час і розбивати вихід на A.',
      },
      {
        id: 'mirage-rat-ninja',
        name: 'Ninja (A)',
        x: 576,
        y: 778,
        radius: 65,
        warning:
          'Ризик карману: кут Ninja на A не перевірений utility — там часто чекають із ближньою зброєю під смок.',
      },
      {
        id: 'mirage-rat-closeb',
        name: 'Close B Apps (Van)',
        x: 192,
        y: 215,
        radius: 75,
        warning:
          'Ризик карману: Close B Apps / Van не вибиті моліком чи флешкою — там може сидіти опорник на близькій дистанції.',
      },
      {
        id: 'mirage-rat-connector',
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
        name: 'CT Smoke',
        x: 432,
        y: 788,
        triggerRadius: 68,
        warning:
          'Нюанс смоку CT: дим відрізає прохід, але опорник може запікати з Ticket/буста або піджатися впритул під край смоку.',
      },
      {
        id: 'mirage-smoke-stairs',
        name: 'Stairs Smoke',
        x: 532,
        y: 608,
        triggerRadius: 60,
        warning:
          'Нюанс смоку Stairs: увага на Sandwich та Under Palace — звідти можуть зіграти в таймінг під смок або випригнути з Jungle.',
      },
      {
        id: 'mirage-smoke-jungle',
        name: 'Jungle / Connector Smoke',
        x: 468,
        y: 605,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Jungle: перекриває Jungle, але перевірте верх Connector і можливу поп-флеш через край смоку.',
      },
      {
        id: 'mirage-smoke-window',
        name: 'Window Smoke',
        x: 400,
        y: 472,
        triggerRadius: 62,
        warning:
          'Нюанс смоку Window: вікно відрізано, але остерігайтеся піджиму CT з Connector або швидкого проскоку в Underpass.',
      },
      {
        id: 'mirage-smoke-market',
        name: 'Market Window Smoke',
        x: 255,
        y: 408,
        triggerRadius: 62,
        warning:
          'Нюанс смоку Market: вікно кухні закрито, але залишаються Bench, Van і прохід Market Door — закиньте молік на Bench.',
      },
    ],
  },

  de_dust2: {
    sniperLines: [
      {
        id: 'dust2-awp-mid',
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
        name: 'Goose',
        x: 840,
        y: 82,
        radius: 75,
        warning:
          'Ризик карману: Goose на A не перевірений моліком або флешкою — там часто ховається опорник у глибокій позиції.',
      },
      {
        id: 'dust2-rat-pit',
        name: 'Pit',
        x: 885,
        y: 635,
        radius: 85,
        warning:
          'Ризик карману: яма Pit на Long не зачищена — ворог у Pit контролює весь вихід із Long Doors.',
      },
      {
        id: 'dust2-rat-darkb',
        name: 'Dark B (Back Plat)',
        x: 105,
        y: 112,
        radius: 75,
        warning:
          'Ризик карману: Dark B / Back Plat не закритий Molotov чи HE — опорник може прийняти вихід із темки.',
      },
      {
        id: 'dust2-rat-ninja',
        name: 'Ninja (A Boxes)',
        x: 775,
        y: 168,
        radius: 68,
        warning:
          'Ризик карману: Ninja за ящиками на A не перевірений — ворог може вийти в спину під час пленту.',
      },
      {
        id: 'dust2-rat-bcar',
        name: 'B Car / Close Tunnels',
        x: 195,
        y: 305,
        radius: 78,
        warning:
          'Ризик карману: позиція Car на B не вибита моліком чи флешкою — високий ризик зловити спрей на виході з темки.',
      },
      {
        id: 'dust2-rat-blue',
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
        name: 'Xbox Smoke',
        x: 478,
        y: 412,
        triggerRadius: 68,
        warning:
          'Нюанс смоку Xbox: дає безпечно піднятися на Short, але CT можуть піджати Lower Tunnels або дати флеш із Mid Doors.',
      },
      {
        id: 'dust2-smoke-ctcross',
        name: 'CT Cross Smoke (A)',
        x: 680,
        y: 215,
        triggerRadius: 68,
        warning:
          'Нюанс смоку CT Cross: перекриває перетяжку, але залишається буст на Short (Elevator) та відкритий Goose — перевірте верх.',
      },
      {
        id: 'dust2-smoke-longcorner',
        name: 'Long Corner Smoke',
        x: 745,
        y: 530,
        triggerRadius: 65,
        warning:
          'Нюанс смоку Long Corner: допомагає вийти з Doors, але снайпер із Pit або Car чекатиме на виході з диму — додайте поп-флеш.',
      },
      {
        id: 'dust2-smoke-bdoors',
        name: 'B Doors Smoke',
        x: 258,
        y: 215,
        triggerRadius: 62,
        warning:
          'Нюанс смоку B Doors: двері закриті, але через B Window захисники все ще можуть кидати флеші та прострілювати плент.',
      },
    ],
  },

  de_inferno: {
    sniperLines: [
      {
        id: 'inferno-awp-banana',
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
        name: 'Dark (B)',
        x: 434,
        y: 182,
        radius: 68,
        warning:
          'Ризик карману: Dark на B не зачищений Molotov або флешкою — там дуже часто сидить опорник, який відпускає вихід.',
      },
      {
        id: 'inferno-rat-newbox',
        name: 'Newbox',
        x: 452,
        y: 158,
        radius: 68,
        warning:
          'Ризик карману: за Newbox може ховатися захисник — обовʼязково вибийте цю точку моліком або HE перед плентом.',
      },
      {
        id: 'inferno-rat-sandbags',
        name: 'Sandbags (Banana)',
        x: 480,
        y: 445,
        radius: 68,
        warning:
          'Ризик карману: Sandbags на Banana не перевірені моліком — там може сидіти гравець із дробовиком або MP9.',
      },
      {
        id: 'inferno-rat-cubby',
        name: 'Cubby / Porch (Short)',
        x: 725,
        y: 545,
        radius: 68,
        warning:
          'Ризик карману: Cubby / Porch не зачищений гранатою — небезпечний близький кут при виході на Short/Arch.',
      },
      {
        id: 'inferno-rat-boiler',
        name: 'Boiler',
        x: 695,
        y: 621,
        radius: 65,
        warning:
          'Ризик карману: Boiler не перевірений — ворог може піджати з кишені та розстріляти спину виходу на Short.',
      },
      {
        id: 'inferno-rat-underbalc',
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
        name: 'Coffins Smoke',
        x: 562,
        y: 140,
        triggerRadius: 65,
        warning:
          'Нюанс смоку Coffins: дим закриває гроб, але залишаються Newbox та Dark — обовʼязково закиньте молік або флеш у сайт.',
      },
      {
        id: 'inferno-smoke-ctb',
        name: 'CT B Smoke',
        x: 615,
        y: 235,
        triggerRadius: 65,
        warning:
          'Нюанс смоку CT B: перетяжку відрізано, але захисники можуть застрибнути на буст біля CT або кинути контр-флеш поверх диму.',
      },
      {
        id: 'inferno-smoke-arch',
        name: 'Arch Smoke',
        x: 780,
        y: 495,
        triggerRadius: 65,
        warning:
          'Нюанс смоку Arch: арка закрита, але Pit і Moto відкриті на Short — синхронізуйте флешку над дахами або молік у Pit.',
      },
      {
        id: 'inferno-smoke-moto',
        name: 'Moto Smoke',
        x: 878,
        y: 550,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Moto: закриває Library/Moto, але залишаються Graveyard та Pit — перевірте правий фланг перед плентом.',
      },
    ],
  },

  de_ancient: {
    sniperLines: [
      {
        id: 'ancient-awp-mid',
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
        name: 'Cave (Cheetah)',
        x: 662,
        y: 415,
        radius: 78,
        warning:
          'Ризик карману: Cave (Cheetah) не зачищений моліком або флешкою — опорник із Cave розрізає вихід на B у борт.',
      },
      {
        id: 'ancient-rat-temple',
        name: 'Temple (A)',
        x: 295,
        y: 185,
        radius: 75,
        warning:
          'Ризик карману: Temple на A не закритий utility — звідти легко зустрічати вихід із A Main і робити ретейк.',
      },
      {
        id: 'ancient-rat-cubby',
        name: 'Mid Cubby / Elbow',
        x: 485,
        y: 540,
        radius: 75,
        warning:
          'Ризик карману: Cubby біля Elbow не перевірений — CT часто піджимають сюди під стартовий дим на Mid.',
      },
      {
        id: 'ancient-rat-amain',
        name: 'Close A Main',
        x: 195,
        y: 360,
        radius: 72,
        warning:
          'Ризик карману: близький кут A Main не перевірений моліком чи флешкою — захист може зустріти агресивним піджимом.',
      },
      {
        id: 'ancient-rat-bpillar',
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
        name: 'Red Room Smoke',
        x: 472,
        y: 280,
        triggerRadius: 65,
        warning:
          'Нюанс смоку Red Room: центр закритий, але CT можуть швидко піджати Donut або вийти з Cave у таймінг.',
      },
      {
        id: 'ancient-smoke-donut',
        name: 'Donut Smoke',
        x: 308,
        y: 345,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Donut: Donut перекрито, але Temple та позиція за ящиками на A відкриті — закиньте молік/флеш на Temple.',
      },
      {
        id: 'ancient-smoke-cave',
        name: 'Cave Smoke',
        x: 662,
        y: 415,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Cave: печера відрізана, але остерігайтесь контр-флешки крізь дим із Cave або піджиму з Long B.',
      },
      {
        id: 'ancient-smoke-temple',
        name: 'CT / Temple Smoke',
        x: 305,
        y: 205,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Temple: перетяжка з CT закрита, але перевірте Donut і кут біля виходу з A Main.',
      },
    ],
  },

  de_anubis: {
    sniperLines: [
      {
        id: 'anubis-awp-mid',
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
        name: 'Dark (B)',
        x: 278,
        y: 480,
        radius: 72,
        warning:
          'Ризик карману: кут Dark зліва на B не перевірений моліком чи флешкою — дуже популярна позиція опорника.',
      },
      {
        id: 'anubis-rat-pillar',
        name: 'Pillar (B Site)',
        x: 332,
        y: 492,
        radius: 68,
        warning:
          'Ризик карману: за Pillar на B може сидіти захисник — вибийте позицію Molotov або HE перед заходом на плент.',
      },
      {
        id: 'anubis-rat-ebox',
        name: 'E-box / Connector',
        x: 398,
        y: 580,
        radius: 75,
        warning:
          'Ризик карману: E-box (Connector) не контролюється utility — ворог може вийти в спину гравцям на B або у Water.',
      },
      {
        id: 'anubis-rat-amain',
        name: 'Close A Main / Steps',
        x: 828,
        y: 435,
        radius: 72,
        warning:
          'Ризик карману: сходи A Main не зачищені — CT часто піджимають під ближній кут із пістолетами-кулеметами.',
      },
      {
        id: 'anubis-rat-fountain',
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
        name: 'E-box / Connector Smoke',
        x: 400,
        y: 580,
        triggerRadius: 65,
        warning:
          'Нюанс смоку E-box: Connector закрито, але опорники на Pillar та Back B (Palace) можуть зіграти кросфаєр — додайте молік за Pillar.',
      },
      {
        id: 'anubis-smoke-heaven',
        name: 'Heaven / Camera Smoke (A)',
        x: 685,
        y: 255,
        triggerRadius: 68,
        warning:
          'Нюанс смоку Heaven: верх перекрито, але перевірте ближній кут A Main та Fountain — звідти часто дають контр-флеш.',
      },
      {
        id: 'anubis-smoke-temple',
        name: 'B Palace / Temple Smoke',
        x: 328,
        y: 375,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Temple: Back B відрізано, але залишаються E-box і лівий кут Dark — обовʼязково зачистіть Dark.',
      },
      {
        id: 'anubis-smoke-mid',
        name: 'Mid Smoke',
        x: 565,
        y: 445,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Mid: центр закритий, але CT можуть швидко дропнутися у Water і перехопити спину через Connector.',
      },
    ],
  },

  de_nuke: {
    sniperLines: [
      {
        id: 'nuke-awp-outside',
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
        name: 'Hut / Close A',
        x: 518,
        y: 555,
        radius: 68,
        warning:
          'Ризик карману: верх/низ Hut не перевірені моліком — опорник може сидіти прямо над входом із Hut.',
      },
      {
        id: 'nuke-rat-hell',
        name: 'Hell / Lockers',
        x: 648,
        y: 510,
        radius: 68,
        warning:
          'Ризик карману: позиція Hell не зачищена — звідти швидко виходять у спину або підтримують Heaven.',
      },
      {
        id: 'nuke-rat-redbox',
        name: 'Red Box / Secret Corner',
        x: 570,
        y: 710,
        radius: 75,
        warning:
          'Ризик карману: за Red Box на вулиці може чекати агресивний CT під смок — перевірте кут перед спуском у Secret.',
      },
      {
        id: 'nuke-rat-vent',
        name: 'Vent / Squeaky Close',
        x: 540,
        y: 570,
        radius: 65,
        warning:
          'Ризик карману: біля Squeaky/Vent може стояти ближній гравець із шотганом або SMG під флешку.',
      },
      {
        id: 'nuke-rat-trophy',
        name: 'Radio / Trophy',
        x: 480,
        y: 465,
        radius: 70,
        warning:
          'Ризик карману: кут Radio/Trophy на шляху до Ramp часто піджимають CT для швидкої інфи.',
      },
      {
        id: 'nuke-lower-rat-dark',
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
        name: 'Outside Wall Smoke',
        x: 590,
        y: 685,
        triggerRadius: 75,
        warning:
          'Нюанс смоку Outside: дає пройти в Secret, але остерігайтесь прострілів із Garage та піджиму CT за Red Box.',
      },
      {
        id: 'nuke-smoke-mini',
        name: 'Main / Mini Smoke',
        x: 575,
        y: 620,
        triggerRadius: 60,
        warning:
          'Нюанс смоку Mini: нижній вихід закрито, але Heaven залишається повністю відкритим — додайте флеш наверх або смок у Heaven.',
      },
      {
        id: 'nuke-smoke-heaven',
        name: 'Heaven Smoke',
        x: 645,
        y: 465,
        triggerRadius: 60,
        warning:
          'Нюанс смоку Heaven: верх перекрито, але опорник може дропнутися в Hell або зіграти впритул під Hut/Vent.',
      },
      {
        id: 'nuke-lower-smoke-double',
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

  de_vertigo: {
    sniperLines: [
      {
        id: 'vertigo-awp-aramp',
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
        name: 'Sandbags (A Ramp)',
        x: 545,
        y: 605,
        radius: 70,
        warning:
          'Ризик карману: Sandbags біля A Ramp не перевірені моліком — там може сидіти CT у щільному куті.',
      },
      {
        id: 'vertigo-rat-shorta',
        name: 'Short A / Scaffolding',
        x: 605,
        y: 540,
        radius: 70,
        warning:
          'Ризик карману: Short A не зачищений гранатою — опорник може зайти в борт під час підйому по A Ramp.',
      },
      {
        id: 'vertigo-rat-headshot',
        name: 'Headshot / Back A',
        x: 755,
        y: 525,
        radius: 72,
        warning:
          'Ризик карману: позиція Headshot за A не вибита Molotov чи HE — звідти дуже важко перестріляти опорника без гранат.',
      },
      {
        id: 'vertigo-rat-electric',
        name: 'Electric / Generator (B)',
        x: 315,
        y: 255,
        radius: 72,
        warning:
          'Ризик карману: позиція Electric/Generator не перевірена — захисник контролює весь плент B із укриття.',
      },
      {
        id: 'vertigo-rat-quad',
        name: 'Quad / Close B Stairs',
        x: 190,
        y: 320,
        radius: 72,
        warning:
          'Ризик карману: ближній кут Quad біля B Stairs не зачищений — небезпека отримати спрей упритул.',
      },
      {
        id: 'vertigo-lower-rat-tapproach',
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
        name: 'A Site Plant Smoke',
        x: 685,
        y: 545,
        triggerRadius: 68,
        warning:
          'Нюанс смоку на A: дозволяє поставити бомбу, але остерігайтесь прострілів крізь дим із Headshot та швидкої ротації з Elevator.',
      },
      {
        id: 'vertigo-smoke-elevator',
        name: 'Elevator / Heaven Smoke',
        x: 681,
        y: 445,
        triggerRadius: 64,
        warning:
          'Нюанс смоку Elevator: ліфт закрито, але залишаються Headshot та Short A — закиньте молік у Headshot.',
      },
      {
        id: 'vertigo-smoke-mid',
        name: 'CT Mid Smoke',
        x: 505,
        y: 320,
        triggerRadius: 64,
        warning:
          'Нюанс смоку CT Mid: центр перекритий, але захисники можуть піджати Boost або дати кросфаєр із B Connector.',
      },
      {
        id: 'vertigo-smoke-bct',
        name: 'B Generator / CT Smoke',
        x: 345,
        y: 240,
        triggerRadius: 65,
        warning:
          'Нюанс смоку CT B: підхід із CT перекритий, але перевірте ближній кут Quad та White Box перед виходом зі сходів.',
      },
      {
        id: 'vertigo-lower-smoke-aramp',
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
};
