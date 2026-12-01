/* The floor is y=0 in figure space. Positive x faces the opponent. */
(() => {
  'use strict';
  const base = typeof document === 'undefined' ? null : new URL('assets/arena/', document.currentScript.src);
  const load = name => {
    if (!base) return null;
    const image = new Image();
    image.src = new URL(name + '.webp', base).href;
    return image;
  };
  const company = load('company'), limbs = load('limbs'), relics = load('relics'), accents = load('accents');
  const clothImage = load('cloth'), tonic = load('tonic');
  const armoury = load('armoury'), vestments = load('vestments'), flasks=load('flasks'), mantles=load('mantles');
  const costumes = {hook:0,reaper:1,guard:2,bell:3,censer:4};
  const assets = [company, limbs, relics, accents, clothImage, tonic, armoury, vestments, flasks, mantles].filter(Boolean);
  const ready = Promise.all(assets.map(image => image.decode()));

  const point = (x,y) => ({x,y});
  const mix = (a,b,t) => a+(b-a)*t;
  const rad = degrees => degrees*Math.PI/180;
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const blend = (a,b,t) => point(mix(a.x,b.x,t),mix(a.y,b.y,t));
  const offset = (p,x,y) => point(p.x+x,p.y+y);
  function rotated(p, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return point(c*p.x-s*p.y,s*p.x+c*p.y);
  }

  // Coordinates measured in each 160 px square of the painted cast sheet.
  // Arm end is the palm around the handle, not the bottom of the knuckles.
  // The ankle and toe are separate anchors so the toe stays on the tiles.
  const cast = [
    {arm:[[72,14],[61,77],[88,125],[106,142]], leg:[[65,14],[57,57],[47,123],[144,148]],
      spine:[[79,136],[83,13]], skull:[[78,139],[80,69]], armWidth:.062,legWidth:.093},
    {arm:[[72,16],[43,68],[81,121],[103,138]], leg:[[72,10],[52,50],[40,122],[144,148]],
      spine:[[92,125],[93,10]], skull:[[77,138],[79,69]], armWidth:.052,legWidth:.082},
    {arm:[[74,16],[65,77],[83,123],[107,140]], leg:[[67,14],[75,52],[49,123],[143,146]],
      spine:[[79,136],[83,15]], skull:[[81,140],[77,72]], armWidth:.074,legWidth:.102},
    {arm:[[65,29],[58,80],[83,119],[99,140]], leg:[[78,13],[73,57],[53,127],[142,149]],
      spine:[[87,133],[90,13]], skull:[[79,136],[80,68]], armWidth:.060,legWidth:.092}
  ];
  // Rest measurements in actor units. The arm terminates at the wrist;
  // the short wrist-to-palm bone turns the grip without stretching the sleeve.
  const anatomy=[
    {hip:44.2,spine:28.6,head:6.7,shoulder:7.2,waist:4.2,upper:14.8,lower:12.3,palm:3.8,thigh:20.3,shin:20.2,hunch:0},
    {hip:40.9,spine:26.0,head:6.3,shoulder:6.4,waist:4.0,upper:14.3,lower:11.7,palm:3.3,thigh:19.3,shin:18.7,hunch:5},
    {hip:45.2,spine:29.3,head:6.7,shoulder:8.0,waist:4.8,upper:15.6,lower:12.7,palm:3.8,thigh:21.2,shin:20.5,hunch:0},
    {hip:42.7,spine:28.0,head:6.5,shoulder:6.7,waist:4.1,upper:14.8,lower:12.1,palm:3.5,thigh:19.9,shin:19.5,hunch:3}
  ];
  const jointRadius = Object.freeze({
    pelvis:6, neck:3, head:6,
    nearShoulder:3.8,farShoulder:3.8,nearElbow:2.2,farElbow:2.2,nearWrist:1.6,farWrist:1.6,nearHand:1.7,farHand:1.7,
    nearHip:5,farHip:5,nearKnee:3.8,farKnee:3.8,nearAnkle:4.6,farAnkle:4.6,nearToe:1.7,farToe:1.7
  });
  const contactRadii = cast.map((_,col) => Object.freeze({...jointRadius,
    head:[5.8,6.0,6.2,6.2][col], pelvis:[6.1,5.5,6.8,6.1][col]}));
  function contacts(col) { return contactRadii[col]; }

  // Every painted solid and its collider use these same atlas cuts and anchors.
  const section = (row,a,b,lo,hi,sx,sy,from,to) => ({row,a,b,lo,hi,sx,sy,from,to});
  const sections=cast.map((c,col)=>{
    const [s,e,w,h]=c.arm, [hip,k,a,t]=c.leg;
    const limb=(tile,row,a,b,sx,sy,from,to)=>({...section(row,a,b,0,160,sx,sy,from,to),tile});
    return {
      upperArm:limb(0,2,s,e,c.armWidth,.204,'Shoulder','Elbow'),
      forearm:limb(1,2,e,w,c.armWidth*1.08,.204,'Elbow','Wrist'),
      hand:limb(2,2,w,h,c.armWidth*.90,.165,'Wrist','Hand'),
      thigh:limb(3,3,hip,k,c.legWidth,.24,'Hip','Knee'),
      calf:limb(4,3,k,a,c.legWidth,.23,'Knee','Ankle'),
      foot:limb(5,3,a,t,c.legWidth,.14,'Ankle','Toe'),
      body:section(1,...c.spine,0,160,[.141,.129,.153,.144][col]*(col===2?1:-1),.225,'pelvis','neck'),
      skull:section(0,...c.skull,0,160,[.106,.094,.105,.103][col],.102,'neck','head')
    };
  });
  // Hoods and visors were painted from different portraits. Register each
  // jaw at its own collar so the thin skull inside a long hood stays adult-sized.
  const helmetSections=[
    [[64,128],[68,65],.116], [[95,125],[99,62],.112],
    [[72,141],[76,80],.108], [[77,141],[80,80],.110], [[78,108],[84,53],.112]
  ].map(([base,center,width])=>section(0,base,center,0,160,width,.110,'neck','head'));
  // BEGIN baked solid outlines
  const outlines=[
    {
      upperArm:[0.77763,3.815,0.20577,3.7089,0.07684,3.2381,-0.10289,1.995,-0.11948,1.82,-0.13633,1.5832,-0.17054,0.9857,-0.1879,0.625,-0.19403,-0.8609,-0.18049,-1.4289,-0.1662,-1.8112,-0.13735,-2.5139,-0.09216,-3.1035,-0.03115,-3.704,-0.00051,-3.9732,0.09293,-4.4096,0.23539,-4.5069,0.34644,-4.5206,0.79347,-3.8946,1.06638,-3.1497,1.08272,-3.0367,1.11591,-2.6868,1.13301,-2.3881,1.15037,-2.0274,1.1685,-1.481,1.18841,-0.5012,1.19275,0.5513,1.18075,1.4908,1.16696,1.9969,1.15267,2.3792,1.13786,2.6377,1.10773,3.0308,0.84095,3.7718],
      forearm:[0.05617,3.7121,-0.15812,2.9096,-0.19108,2.4405,-0.20513,2.0742,-0.21795,1.6421,-0.22711,1.0124,-0.22772,-0.0782,-0.20696,-1.1976,-0.1685,-2.1483,-0.13859,-2.638,-0.11111,-2.996,-0.08608,-3.2224,-0.03846,-3.5434,-0.0171,-3.5722,0.85592,-3.4652,0.9365,-3.317,0.99084,-2.8767,1.08058,-2.0989,1.11599,-1.7614,1.13248,-1.5268,1.14774,-1.2264,1.16178,-0.8601,1.17216,-0.2963,1.13553,1.6791,1.04518,4.3048,1.02259,4.3994,0.17705,3.9344],
      hand:[-0.06599,3.4858,-0.1055,3.3251,-0.3664,1.0908,-0.39328,0.8251,-0.41385,0.5068,-0.41548,0.0309,-0.22607,-1.5451,0.10876,-2.3733,0.80856,-2.8121,0.93177,-2.8584,0.99023,-2.8554,1.38045,-2.6761,1.589,-2.4536,1.63483,-2.3455,1.84501,-1.6471,1.9446,-1.0074,1.92892,0.102,1.73951,1.678,1.54684,2.3022,1.46945,2.4567,1.39837,2.5587,1.20407,2.707,-0.01385,3.5414],
      thigh:[0.17048,4.4417,0.05416,4.4352,-0.10973,4.2777,-0.13351,4.2022,-0.18172,3.9584,-0.20809,3.5119,-0.23833,2.5088,-0.27116,1.1347,-0.29314,-2.0191,-0.25139,-2.703,-0.209,-3.294,-0.14347,-3.9024,-0.02908,-4.1742,0.15406,-4.5905,0.40855,-4.7803,0.75817,-4.6682,0.97156,-4.0814,1.16182,-3.4774,1.18625,-3.3091,1.23898,-2.4161,1.26858,-1.5057,1.28344,0.6277,1.26677,1.5726,1.24751,2.1464,1.20641,2.923,1.18522,3.2185,1.16337,3.4213,1.14088,3.5313,0.8639,3.8312,0.21675,4.4071],
      calf:[0.66965,4.5007,0.44247,4.526,0.21493,4.4585,-0.07673,3.5189,-0.0922,3.4402,-0.10842,3.1758,-0.14235,2.2756,-0.16118,1.3614,-0.16978,-0.7735,-0.15843,-1.7159,-0.14558,-2.2869,-0.11838,-3.0576,-0.1044,-3.3502,-0.07571,-3.7496,-0.03155,-4.0703,-0.01645,-4.0843,0.52883,-4.1265,0.81713,-4.0225,1.03369,-2.9198,1.08122,-2.405,1.11365,-1.8762,1.13024,-1.519,1.14721,-1.0689,1.16455,-0.526,1.18376,0.481,1.18637,1.1308,1.17502,2.0731,1.14707,2.6582,1.13235,2.7651,0.68474,4.4866],
      foot:[-0.2164,4.1161,-0.25081,2.7436,-0.27032,0.7145,-0.26659,0.5503,-0.24122,0.1547,-0.19792,-0.3081,-0.16731,-0.5732,-0.12775,-0.8719,-0.07922,-1.2043,0.01412,-1.7048,0.07684,-1.9403,0.17168,-2.1462,0.2949,-2.1583,0.96035,-1.503,1.00666,-1.3765,1.04401,-1.2164,1.12545,-0.471,1.14638,0.0511,1.14265,0.2153,1.12997,0.4131,1.10832,0.6445,1.05979,0.9769,0.97542,1.4438,0.87313,1.978,0.47887,3.4581,-0.05654,5.0176,-0.1245,5.1226,-0.17081,4.9961,-0.185,4.8992],
      body:[0.73154,11.2719,0.81353,10.331,0.86292,9.5127,1.07023,3.9884,1.07857,3.7111,1.08701,3.2928,1.08856,1.1782,1.07376,-0.8046,1.05834,-1.9415,1.05052,-2.369,1.01906,-3.797,1.00322,-4.3701,0.89214,-8.0995,0.8762,-8.5316,0.77992,-10.2783,0.02445,-11.1275,7e-05,-11.1413,-0.07359,-10.4777,-0.10682,-9.5092,-0.13193,-8.5362,-0.16724,-4.7483,-0.17941,0.745,-0.18211,4.4102,-0.1745,5.1196,-0.13594,7.962,-0.08905,10.527,-0.08103,10.6725,0.69091,11.249],
      skull:[0.723,-8.2129,1.36203,-5.6973,1.46371,-5.2946,1.55155,-4.783,1.6104,-4.3713,1.71472,-3.333,1.93982,-0.7296,1.95542,-0.4147,1.95938,0.5388,1.94599,0.7538,1.78396,3.0151,1.28951,7.7861,1.26184,8.004,1.2199,8.225,1.13426,8.2432,0.09559,5.8123,-0.03551,5.2038,-0.18353,3.9627,-0.26194,2.2825,-0.2637,1.8587,0.1297,-6.6024,0.15736,-6.8204,0.66591,-8.2008]
    },
    {
      upperArm:[1.04685,2.0821,0.09548,2.8484,0.03552,2.6771,-0.00491,2.5286,-0.04671,2.2771,-0.19369,1.3455,-0.24027,0.7336,-0.2639,0.402,-0.27892,-0.7307,-0.26486,-1.1197,-0.2501,-1.4573,-0.23399,-1.692,-0.21719,-1.8751,-0.18222,-2.1385,-0.07527,-2.7741,0.03783,-2.9464,1.06556,-2.3058,1.16459,-2.089,1.18822,-1.7573,1.22005,-0.8079,1.23303,0.1703,1.22647,1.1257,1.19287,1.492,1.14042,1.887,1.12225,1.9672],
      forearm:[-0.0223,2.2985,-0.03947,2.2039,-0.08803,1.7548,-0.19937,0.5967,-0.20766,0.0062,-0.18891,-1.0406,-0.15397,-1.9378,0.04046,-2.259,0.05961,-2.2746,0.97907,-1.9918,1.05369,-1.944,1.09001,-1.865,1.10619,-1.7153,1.13462,-1.1955,1.14686,-0.8254,1.15614,-0.29,1.12061,1.6935,1.09653,1.9845,1.07541,2.1103,0.25504,2.6155,0.05034,2.4565],
      hand:[-0.07982,1.6075,-0.32283,1.1914,-0.36387,1.0467,-0.39412,0.8141,-0.41358,0.4936,-0.41684,0.0413,-0.23874,-1.4085,-0.03465,-1.6333,1.01066,-2.481,1.13592,-2.543,1.19316,-2.5301,1.86707,-1.791,1.91351,-1.6902,2.07769,-1.1113,2.10794,-0.8787,2.17171,0.0388,2.0044,1.4007,1.85541,2.1347,1.78199,2.2535,1.64053,2.4474,1.44723,2.5843,1.33276,2.5585,0.12754,1.8349],
      thigh:[1.19679,2.6674,0.89821,2.7482,0.02108,2.6269,-0.00463,2.5865,-0.03459,2.3036,-0.13866,0.6466,-0.20851,-0.485,-0.22552,-1.4549,-0.20548,-1.7378,-0.14112,-2.344,-0.04395,-2.5057,0.93903,-3.4756,1.1947,-3.1523,1.22609,-2.7886,1.26455,-2.0207,1.30425,0.2425,1.29556,1.172,1.28119,1.7782,1.26399,2.2228,1.24537,2.5865],
      calf:[0.99525,2.5512,0.10802,3.015,-0.07395,2.6194,-0.11664,2.3329,-0.13107,2.1828,-0.14696,1.6235,-0.15517,-0.6685,-0.14456,-1.5825,-0.13277,-2.1692,-0.1204,-2.5921,-0.10773,-2.9332,-0.08181,-3.4516,-0.01261,-3.5198,1.04715,-2.3465,1.08955,-2.1419,1.11958,-1.5143,1.13488,-1.1187,1.15077,-0.5593,1.15957,1.8963,1.06416,2.4011,1.03677,2.5102],
      foot:[-0.17868,4.056,-0.25807,0.8691,-0.23298,0.161,-0.22264,-0.0322,-0.20416,-0.2575,-0.17755,-0.515,-0.14281,-0.8048,-0.09181,-1.1589,0.079,-1.8348,1.07541,-0.4507,1.11166,-0.2897,1.12572,-0.1931,1.13758,0.0644,1.1169,0.4507,1.04742,1.0301,0.92913,1.8027,0.7258,2.6074,-0.02401,5.1183,-0.0706,5.1505,-0.11499,5.0217,-0.14311,4.8286],
      body:[0.83252,11.7175,0.90224,10.9525,0.9284,10.5689,0.94589,10.0551,0.9634,9.4124,0.98094,8.6406,1.05125,4.7797,1.06007,4.1358,1.06904,2.7179,1.06934,1.17,1.06094,-0.3791,0.9405,-7.1028,0.93185,-7.3619,0.90587,-7.8812,0.86244,-8.1448,0.54945,-8.4432,-0.00706,-8.515,-0.13754,-8.2738,-0.1637,-7.8902,-0.18116,-7.5055,-0.2423,-6.0943,-0.25107,-5.7085,-0.2867,-1.327,-0.28802,5.5099,-0.27942,6.027,-0.24484,7.0635,-0.22752,7.4527,-0.21885,7.5829,-0.06261,9.022,0.78035,11.7108],
      skull:[1.14634,-7.2681,1.39432,-6.8446,1.48229,-6.579,1.55612,-6.2168,1.67519,-5.3929,1.74974,-4.8427,1.79497,-4.381,1.82536,-4.0106,1.87202,-3.1731,1.90348,-2.5208,1.9353,-1.7745,1.96818,-0.7463,1.97603,1.321,1.94956,1.9842,1.93614,2.2688,1.88178,3.2194,1.79845,4.1754,1.71405,4.8495,1.67167,5.1396,1.38702,6.5096,1.07019,7.0393,0.2892,7.4683,0.20231,7.4846,0.14331,7.2136,0.11292,6.8432,-0.28965,0.0545,-0.29179,-0.5093,-0.26389,-0.7967,-0.11029,-2.3301,0.10089,-3.9684,0.69916,-6.7138,0.78499,-7.0121,0.88565,-7.2191]
    },
    {
      upperArm:[0.38248,5.0805,0.20012,4.6093,0.13347,4.3573,0.06649,4.0315,-0.01841,3.347,-0.08729,2.5778,-0.20806,1.1763,-0.22663,0.6699,-0.23393,-1.0297,-0.19092,-2.4664,-0.17648,-2.9206,-0.1614,-3.2271,-0.13061,-3.6923,-0.0995,-4.0836,-0.05237,-4.5596,-0.02063,-4.8031,0.02746,-5.0575,0.25631,-5.2102,1.0684,-3.1581,1.08507,-3.0951,1.11967,-2.6735,1.13728,-2.3888,1.15521,-2.0303,1.17378,-1.5239,1.19426,-0.5742,1.1987,0.4603,1.18648,1.4319,1.17235,1.96,1.15759,2.3404,1.03444,4.2011,1.00238,4.3707,0.46421,5.026],
      forearm:[0.0097,4.7845,-0.04892,4.3758,-0.15722,3.0053,-0.19205,2.4695,-0.20819,2.1226,-0.22305,1.6967,-0.23536,1.1128,-0.24002,0.055,-0.22216,-1.051,-0.18434,-2.0471,-0.15417,-2.5691,-0.12782,-2.8542,-0.10403,-2.9813,0.20991,-3.5755,0.81994,-3.6579,0.92614,-3.5034,1.07692,-2.0711,1.13299,-1.5044,1.16526,-0.8106,1.18012,-0.3847,1.18606,0.5942,1.17968,0.9892,1.14568,1.7482,1.11934,2.0333,1.01907,2.8576,0.97277,3.0328,0.09466,4.9081],
      hand:[-0.19717,1.7836,-0.27576,1.5623,-0.30995,1.4228,-0.38189,0.8305,-0.38899,0.2042,-0.38233,-0.1668,-0.30417,-0.9429,-0.2531,-1.2322,-0.10656,-1.7291,0.1763,-2.6652,0.39122,-2.883,1.05996,-3.3391,1.12479,-3.3732,1.17941,-3.3493,1.56529,-2.8694,1.74291,-2.5426,1.97203,-1.5079,2.00977,-1.0552,2.01332,-0.742,1.95248,0.6025,1.85035,1.1811,1.64253,2.0253,1.41073,2.672,1.33569,2.7639,0.88187,3.0021,0.82725,2.9783,0.25709,2.5426,-0.15276,1.8653],
      thigh:[0.10502,5.4112,-0.04964,5.0797,-0.22742,4.422,-0.27765,4.1761,-0.32192,3.3205,-0.34306,2.7912,-0.30435,-1.171,-0.26434,-2.5719,-0.23228,-3.1601,-0.2022,-3.5451,-0.17411,-3.7269,-0.1209,-3.7857,0.85696,-4.2135,1.0136,-4.0852,1.11505,-3.6948,1.21452,-3.1013,1.26375,-2.7537,1.28688,-2.4276,1.30802,-1.8982,1.32519,-0.9625,1.30435,1.171,1.26931,2.064,1.23823,2.5505,1.17808,3.3205,0.94738,5.3845,0.92028,5.4647,0.47051,5.7107],
      calf:[0.52499,6.133,0.35736,6.2734,0.32892,6.2465,0.05238,5.3361,-0.08112,3.2147,-0.0988,2.8488,-0.11746,2.3823,-0.14008,1.5131,-0.16083,-0.6012,-0.156,-1.5442,-0.14722,-2.0845,-0.12768,-2.9637,-0.09245,-3.6784,-0.06698,-3.9535,-0.05326,-3.9904,0.86737,-3.4671,0.98308,-3.158,1.02821,-2.8659,1.0596,-2.5369,1.10967,-1.7414,1.12734,-1.3755,1.147,-0.8083,1.1717,1.7087,1.16193,2.1483,1.13844,2.6248,0.99738,4.0372,0.57988,5.9856],
      foot:[-0.31047,4.7467,-0.32661,3.62,-0.2868,0.9742,-0.26178,0.4462,-0.23235,0.0508,-0.15953,-0.6396,-0.1257,-0.9022,-0.07275,-1.2297,0.16625,-2.0416,0.32287,-2.1305,1.02577,-0.8259,1.04929,-0.7582,1.08679,-0.5902,1.14706,-0.0565,1.16469,0.4744,1.14482,0.8372,1.10143,1.1323,1.02935,1.5248,0.89036,2.1446,0.47928,3.541,-0.03181,5.1293,-0.18918,5.5162,-0.23183,5.5133,-0.27888,5.3778,-0.29285,5.2776],
      body:[0.79153,-12.2685,0.8665,-11.5492,0.89166,-11.1055,0.90856,-10.6567,1.00233,-7.1942,1.09647,-3.2729,1.10511,-2.819,1.10675,-0.8305,1.10013,1.163,1.09276,2.2388,1.0775,3.7785,1.00581,7.0362,0.89294,10.4722,0.8768,10.9412,0.836,11.5783,-0.07263,12.1345,-0.09779,11.6908,-0.13272,9.4166,-0.17718,5.6179,-0.18185,-0.0417,-0.14459,-4.9618,-0.09831,-8.9691,-0.09043,-9.433,-0.08242,-9.744,-0.07429,-9.902,0.75848,-12.2483],
      skull:[0.43846,-8.1257,1.7645,-6.7262,1.81945,-6.2823,1.83228,-6.0665,1.86893,-5.2096,1.91658,-3.9272,1.94957,-2.651,1.97066,-1.6954,1.99543,0.524,2.00556,2.7373,1.98638,4.9383,1.94885,5.8692,1.9159,6.2762,1.88476,6.4734,1.1458,8.5819,1.10185,8.5634,0.28037,6.6399,-0.19314,3.6005,-0.2481,3.1566,-0.2884,2.7188,-0.27561,1.2515,-0.15204,-1.1159,0.22511,-7.2687,0.24159,-7.4722,0.27272,-7.6695,0.37985,-8.1504]
    },
    {
      upperArm:[0.52339,3.503,0.42481,3.3643,-0.06947,2.3111,-0.1289,2.1559,-0.34888,1.0474,-0.36915,0.8758,-0.43207,-0.1787,-0.43485,-0.8981,-0.39779,-1.4541,-0.37915,-1.7021,-0.34139,-2.0783,-0.30317,-2.3346,-0.20692,-2.7954,-0.16823,-2.9317,-0.10997,-3.0763,0.04664,-3.1421,0.82991,-3.4113,1.12657,-2.7554,1.14685,-2.5838,1.16758,-2.2923,1.18855,-1.9408,1.21022,-1.4094,1.23352,-0.4585,1.2377,0.6207,1.22184,1.5881,1.20413,2.076,1.1673,2.6919,1.14819,2.8201,0.60169,3.4701],
      forearm:[0.60019,4.6955,0.40482,4.3064,-0.1781,3.012,-0.20113,2.9078,-0.25588,2.0238,-0.26935,1.5386,-0.27964,0.9264,-0.27878,-0.1303,-0.25012,-1.2732,-0.20002,-2.2484,-0.16266,-2.7157,-0.13008,-2.9925,-0.09909,-3.2058,1.13988,-1.4881,1.1645,-1.4474,1.18435,-1.2162,1.20101,-0.858,1.21289,-0.3093,1.17148,1.3416,1.02915,3.9498,0.77413,4.917,0.69867,4.8583],
      hand:[0.00831,3.2909,-0.30099,0.9007,-0.33118,0.6512,-0.34675,0.1921,-0.2626,-1.013,-0.1583,-1.1427,0.81057,-2.0609,0.94872,-1.9935,1.17288,-1.7939,1.30372,-1.6218,1.42724,-1.3448,1.71179,-0.6462,1.7493,-0.5015,1.78316,-0.3044,1.82892,0.4042,1.79599,0.8758,1.71824,1.3074,1.65145,1.5819,0.70639,3.523,0.05314,3.3309],
      thigh:[0.81554,4.8735,0.67868,4.7523,0.01477,3.5846,-0.12361,3.0958,-0.19393,2.5756,-0.21775,2.3104,-0.24347,1.5855,-0.25862,-2.091,-0.23934,-2.9287,-0.21893,-3.4906,-0.17583,-4.063,-0.1093,-4.462,-0.06431,-4.5748,0.63587,-5.6338,0.74929,-5.6861,0.99958,-5.6171,1.02302,-5.4437,1.19128,-3.219,1.21548,-2.8618,1.24044,-2.3208,1.26653,-1.504,1.27562,0.7019,1.25634,1.5395,1.23631,2.1934,1.19397,2.9496,1.17243,3.2357,1.10665,3.8186,1.06204,4.0233,0.86091,4.8526],
      calf:[0.68034,5.3145,0.18227,5.5888,0.15278,5.4582,-0.04472,3.7868,-0.0755,3.4734,-0.09154,3.2253,-0.10822,2.8858,-0.12619,2.3635,-0.14609,1.5669,-0.16156,-0.6268,-0.15326,-1.4755,-0.14367,-2.1415,-0.12063,-2.925,-0.10846,-3.2253,-0.00919,-5.3537,0.13054,-5.7977,0.2145,-6.0458,0.32732,-6.2547,1.0531,-2.5985,1.06849,-2.4418,1.10056,-1.9456,1.13392,-1.2666,1.15254,-0.6529,1.16865,1.6322,0.83546,5.0273],
      foot:[-0.18967,3.1669,-0.21655,0.7126,-0.21234,0.5492,-0.17304,-0.6272,-0.1393,-0.8878,-0.08587,-1.2132,0.17989,-2.0877,0.2249,-2.0863,1.14765,-0.4859,1.17019,0.0383,1.14208,0.4299,1.06476,0.9835,0.94243,1.5356,0.75541,2.1511,-0.05458,4.2182,-0.13054,4.0194,-0.1615,3.8221],
      body:[0.8342,12.602,0.88453,12.0477,0.90978,11.6265,0.93511,11.0614,1.05456,6.3604,1.08934,3.9271,1.09036,2.1993,1.08297,0.6119,1.06691,-0.4031,1.04277,-1.8538,0.98607,-4.6146,0.91288,-7.6706,0.90472,-7.9622,0.88831,-8.4013,0.86357,-8.8441,0.79752,-9.8807,0.7642,-9.8951,0.0143,-10.0751,-0.07751,-9.8267,-0.11951,-9.2688,-0.13634,-8.988,-0.20453,-6.4252,-0.2047,-6.1372,-0.17777,4.6758,-0.16358,8.8585,-0.12269,10.1723,-0.11445,10.3199,-0.07313,10.9138,0.38466,11.8317,0.79254,12.584],
      skull:[0.10064,-7.9422,1.38044,-7.765,1.82482,-6.2656,1.91436,-5.6568,1.94531,-4.9389,1.9631,-3.4986,1.9814,5.0495,1.67771,7.45,1.66323,7.5545,1.63405,7.6605,1.53179,7.9801,1.45828,7.9877,0.37006,7.9968,-0.07256,7.3213,-0.19195,6.5095,-0.2398,4.7632,-0.32125,1.0632,-0.32169,0.8572,-0.21708,-5.2312,0.04183,-7.9362]
    }
  ];
  const helmetOutlines=[
    [1.09442,-6.6707,1.15986,-6.4686,1.70811,-3.9334,1.79605,-3.0442,1.81408,-2.82,1.90872,-1.2364,1.92787,-0.8965,1.93344,-0.3178,1.90277,1.4403,1.8892,1.6792,1.75591,2.6712,1.66444,3.0625,1.50977,3.4832,1.33929,3.9113,0.85612,4.8336,0.77711,4.8703,-0.13236,2.7355,-0.14928,2.6271,-0.32961,0.3858,-0.33185,0.1543,-0.15784,-1.5542,-0.12847,-1.8004,0.21044,-4.5157,1.06282,-6.656],
    [0.17508,-10.1796,0.22354,-10.0892,0.40262,-9.6084,1.4979,-4.4884,1.87583,-1.4033,1.91264,-0.8587,1.91368,-0.7469,1.86918,1.2933,1.84381,1.9781,1.81532,2.3276,1.71403,3.3832,1.65497,3.8586,1.62439,3.9846,1.364,4.9993,1.27124,5.2655,0.66101,6.2128,0.5514,6.3742,0.42495,6.431,0.00356,5.4979,-0.02909,5.4003,-0.11125,5.1005,-0.30926,4.2915,-0.34295,4.0821,-0.41138,3.5517,-0.42927,3.3353,-0.49586,-3.8178,-0.07595,-8.159,0.11393,-9.9277,0.14346,-10.1654],
    [0.21046,-7.1256,0.93499,-6.7899,1.13399,-6.5514,1.18503,-6.3571,1.54439,-4.7811,1.64853,-4.1768,2.26018,-0.2209,2.26224,-0.0053,2.23372,0.4399,1.8586,4.0655,1.69037,5.3288,1.19065,7.926,1.15903,8.0479,1.09476,8.184,0.23259,8.8819,0.21626,8.8889,0.18258,8.7953,-0.18165,-0.1378,-0.18474,-0.4611,0.1309,-6.8748,0.16148,-7.1044],
    [0.2193,-8.1122,1.29759,-6.3759,1.56729,-5.3637,1.90563,-3.9336,2.02413,-3.4221,2.16622,-1.9272,2.20214,-1.4985,2.22091,-1.1743,2.22332,-0.8447,2.20858,-0.6196,2.07346,1.0771,1.99571,1.6534,1.52118,4.0129,0.43807,8.3355,0.40617,8.4562,0.30804,8.4886,0.12413,7.9987,0.07105,7.4656,0.01394,6.3831,-0.00643,5.8392,-0.06917,3.9876,-0.22306,-1.358,-0.22466,-1.5778,0.02386,-7.9375,0.03941,-8.0527],
    [0.05538,-7.9257,0.13128,-7.7516,0.5928,-6.3733,0.69072,-5.9888,0.80864,-5.5051,1.06447,-4.4384,1.20237,-3.8556,1.36027,-3.1735,1.42025,-2.876,1.54426,-2.0583,1.6703,-1.1293,1.75636,-0.3987,1.88647,0.7529,1.93051,1.1739,1.93457,1.3965,1.93725,3.5358,1.61631,4.8797,1.20964,6.5069,1.01817,6.9744,0.87855,7.2942,0.77282,7.4784,0.48952,7.8953,0.38176,7.9682,-0.5433,5.1003,-0.75946,3.218,-0.91896,-2.5339,-0.921,-2.6453,-0.82371,-4.2887,0.01946,-7.9014]
  ];
  // END baked solid outlines

  // Two-link inverse kinematics. Clamp the wrist slightly inside full reach
  // to keep a stable bend at full extension and throughout an interruption.
  function chain(root, target, upper, lower, side) {
    const dx = target.x-root.x, dy = target.y-root.y;
    const distance = Math.hypot(dx,dy) || 1;
    const length = clamp(distance,Math.abs(upper-lower)+.01,upper+lower-.03);
    const x = dx/distance, y = dy/distance;
    const along = (upper*upper-lower*lower+length*length)/(2*length);
    const across = side*Math.sqrt(Math.max(0,upper*upper-along*along));
    return [point(root.x+x*along-y*across,root.y+y*along+x*across),
      point(root.x+x*length,root.y+y*length)];
  }
  function transformed(root, x, y, angle) {
    const v = rotated(point(x,y),angle);
    return offset(root,v.x,v.y);
  }
  function held(kind, hand, angle, left, right, top, bottom) {
    return {kind,point:hand,angle,extent:{left,right,top,bottom}};
  }
  // Each outline is the convex boundary of its painted weapon, in actor units
  // about the measured grip. The shield has a separate grip behind its boss.
  const weapons={
    knife: {cell:0,extent:[-5.78,-3.59,19.22,3.54],hit:[19.11,-0.03],
      hull:[[-5.05,-1.2],[-4.53,-1.67],[-4.22,-1.82],[5.42,-3.54],[19.06,0],[5.36,3.44],[5,3.44],[-4.43,1.56],[-5.21,0.83],[-5.78,-0.05]]},
    maul: {cell:1,extent:[-10.59,-8.66,32.41,8.75],hit:[32.23,0.05],
      hull:[[-10.5,-0.37],[-10.13,-1.47],[-8.66,-2.95],[24.12,-8.56],[28.27,-8.56],[29.28,-8.47],[30.29,-7.73],[30.75,-6.72],[32.23,-0.74],[32.23,0.83],[30.75,6.91],[30.2,8.01],[29.93,8.29],[29.56,8.47],[23.94,8.56],[-8.75,3.22],[-10.22,1.66],[-10.5,0.55]]},
    glaive: {cell:2,extent:[-11.42,-9.41,50.58,5.15],hit:[50.33,-7.91],
      hull:[[-11.3,-0.63],[-9.66,-2.01],[-9.29,-2.13],[50.33,-9.29],[50.33,-7.28],[49.83,-5.02],[49.2,-3.26],[47.32,-0.13],[45.18,2.01],[43.68,3.01],[41.17,4.14],[38.66,4.77],[37.78,4.89],[33.26,4.89],[27.11,4.64],[-9.16,1.76],[-9.91,1.51],[-11.3,0.13],[-11.42,-0.25]]},
    hook: {cell:3,extent:[-8.21,-6.06,26.79,4.42],hit:[26.28,-0.63],
      hull:[[-8.21,-0.38],[-7.83,-0.76],[20.47,-5.81],[22.87,-5.43],[24.77,-3.66],[25.78,-2.27],[26.28,-0.63],[26.28,0.51],[26.03,1.77],[25.52,2.78],[24.64,3.54],[23.88,3.92],[21.48,3.92],[-7.83,0.76],[-8.21,0.38]]},
    reaper: {cell:4,extent:[-13.57,-25.36,40.43,2.33],hit:[39.88,-0.27],
      hull:[[-13.57,-0.41],[16.17,-24.67],[17.82,-24.94],[20.7,-24.94],[23.03,-24.53],[25.49,-23.85],[28.37,-22.48],[30.02,-21.38],[32.62,-18.91],[34.4,-16.45],[36.59,-13.16],[37.69,-10.28],[38.51,-7.54],[39.88,-0.27],[39.75,1.1],[39.34,1.78],[-12.47,0.96],[-13.16,0.82],[-13.57,0.41]]},
    guard: {cell:5,extent:[-14.96,-5.77,38.04,5.34],hit:[37.65,-4.1],
      hull:[[-14.96,-0.64],[-14.64,-1.6],[-13.78,-2.46],[22.97,-5.66],[26.5,-5.56],[37.83,-4.17],[37.83,3.53],[33.98,4.17],[24.9,5.24],[23.08,5.24],[-13.68,2.14],[-14.53,1.39],[-14.96,0.11]]},
    bell: {cell:6,extent:[-9.86,-5.51,32.14,7.04],hit:[31.76,0.51],
      hull:[[-9.86,-0.38],[-9.48,-0.77],[22.15,-5.12],[27.66,-4.35],[28.81,-3.59],[31.63,0.13],[31.76,0.51],[31.5,1.54],[28.81,5.25],[27.53,5.89],[21.64,6.53],[-9.48,0.77],[-9.86,0.38]]},
    censer: {cell:7,extent:[-8.87,-8.48,39.13,8.19],hit:[39.04,-0.58],
      hull:[[-8.77,-0.29],[-8.29,-0.87],[-7.23,-1.73],[-6.55,-2.02],[29.11,-8.39],[37.88,-1.93],[39.04,-0.58],[37.88,0.87],[29.49,8],[-6.84,2.22],[-7.23,2.02],[-8.58,0.87],[-8.77,0.48]]},
    bellShield: {cell:8,extent:[-11.69,-15.53,11.31,17.25],hit:[11.21,-9.1],
      hull:[[-11.69,-12.27],[-11.5,-12.75],[-0.38,-15.53],[10.93,-12.75],[11.12,-12.55],[11.21,-8.43],[10.83,-2.49],[10.16,1.34],[9.01,4.6],[7.48,7.86],[5.65,10.73],[2.11,15.05],[-0.1,17.15],[-0.29,17.15],[-1.53,16.1],[-4.41,12.94],[-6.13,10.73],[-7.28,9.01],[-8.72,6.42],[-9.97,3.45],[-11.02,-0.38],[-11.6,-5.46]]}
  };
  function paintedGear(name,hand,angle) {
    const profile=weapons[name];
    const [left,top,right,bottom]=profile.extent;
    return {...held(name,hand,angle,left,right,top,bottom),profile,outline:profile.hull};
  }
  // Half-plane clip at the actual break point. Both pieces retain their own
  // silhouette when they are painted, released and struck by the floor.
  function fragment(g,front) {
    const cut=7, e=g.extent;
    const outline=g.outline || [[e.left,-1.12],[e.right-14,-1.12],[e.right-8,e.top],
      [e.right,0],[e.right-8,e.bottom],[e.right-14,1.12],[e.left,1.12]];
    const clipped=[];
    for (let i=0;i<outline.length;i++) {
      const a=outline[i], b=outline[(i+1)%outline.length];
      const inside=front ? a[0]>=cut : a[0]<=cut;
      if (inside) clipped.push(a);
      if ((a[0]<cut && b[0]>cut) || (a[0]>cut && b[0]<cut))
        clipped.push([cut,a[1]+(b[1]-a[1])*(cut-a[0])/(b[0]-a[0])]);
    }
    const xs=clipped.map(p=>p[0]),ys=clipped.map(p=>p[1]);
    return {...g,kind:front ? g.kind : 'splinter',cut:front?'front':'grip',outline:clipped,
      extent:{left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)}};
  }
  function createGear(col,j,p,gripAngle,hipKeeper) {
    let near = null, far = null, belt = null;
    if (col===0) {
      if (p.power) {
        const rear = 10 + p.power*.48;
        near = weapons[p.weaponVariant] ? paintedGear(p.weaponVariant,j.nearHand,gripAngle) :
          held('pike',j.nearHand,gripAngle,-rear,39+p.power*.95,-3.5,3.5);
      } else if (p.broken) {
        near = weapons[p.brokenVariant] ? fragment(paintedGear(p.brokenVariant,j.nearHand,gripAngle),false) :
          held('splinter',j.nearHand,gripAngle,-9,7,-1.2,1.2);
      }
      far = held('lamp',j.farHand,0,-4.6,4.6,-.7,15);
      if (p.drink>0) {
        // The pike rests in the keeper at the hip while that same hand drinks.
        // The far hand continues to support the lamp by its brass loop.
        belt = near && {...near,point:hipKeeper,angle:rad(17)};
        near = held('tonic',j.nearHand,rad(-108*p.drink),-3.5,3.5,-6.8,4.6);
        near.flask=p.potionVariant;
      }
    } else if (col===1) {
      near = held('axe',j.nearHand,gripAngle,-5.4,17.9,-7.3,7.0);
    } else if (col===2) {
      near = held('lance',j.nearHand,gripAngle,-15,51,-4.4,4.4);
      far = held('shield',j.farHand,rad(-11+8*(p.strike||0)+28*(p.openGuard||0)),-10.2,12.8,-14.8,13.2);
    } else {
      near = held('crozier',j.nearHand,gripAngle,-9,42,-6.2,6.2);
    }
    if (col && weapons[p.enemyVariant]) {
      near=paintedGear(p.enemyVariant,j.nearHand,gripAngle);
      if (p.enemyVariant==='bell') far=paintedGear('bellShield',j.farHand,far.angle);
    }
    return {near,far,belt};
  }
  function cape(col,j,time,wind,strike,step,variant) {
    if ((col===1 && variant!=='reaper') || col===2) return null;
    const clasp = offset(j.farShoulder,-.8,-1.5);
    const length = col===0 ? 46 : 38;
    const points = [clasp];
    for (let i=1;i<=5;i++) {
      const t = i/5;
      const sweep = (strike*8-wind*3.5+step*3+1.25*Math.sin(time*2.3-t*2.1))*t*t;
      points.push(offset(clasp,-3*t-9*t*t-sweep,length*t));
    }
    return points;
  }
  function placeArm(j,side,target,build,bend,elbowSide) {
    // Solve the upper arm to the actual palm target. A limited wrist angle
    // gives the forearm and fist a continuous two-bone resultant.
    const {upper,lower,palm}=build, dx=lower+palm*Math.cos(bend),dy=palm*Math.sin(bend);
    const [elbow,hand]=chain(j[side+'Shoulder'],target,upper,Math.hypot(dx,dy),elbowSide);
    const heading=Math.atan2(hand.y-elbow.y,hand.x-elbow.x)-Math.atan2(dy,dx);
    j[side+'Elbow']=elbow;
    j[side+'Wrist']=offset(elbow,lower*Math.cos(heading),lower*Math.sin(heading));
    j[side+'Hand']=hand;
  }
  function pose(col,time,parameters={}) {
    const {strike=0,wind=0,hurt=0,guard=0,step=0,walk=0,salute=0,drink=0,equip=0,stow=0} = parameters;
    const breathe = Math.sin(time*2.04+col*1.76);
    const idle = Math.sin(time*1.37+col*2.11);
    const forward = clamp(strike,0,1);
    const stance = Math.sin(time*2.7+col)*walk;
    const build=anatomy[col];
    const lean = rad(build.hunch+forward*11-wind*7-hurt*12-guard*3);
    const pelvis = point(1.4*forward-2*hurt,-build.hip+.38*breathe+2.2*forward+1.6*hurt);
    const feet=parameters.footOffsets;
    const near = feet ? point(10.5+feet.near.x,-5+feet.near.y) :
      point(10.5+step*5+stance*.8,-5.0-Math.max(0,-step)*1.8);
    const far = feet ? point(-15.5+feet.far.x,-6.7+feet.far.y) :
      point(-15.5+step*2-stance*.65,-6.7-Math.max(0,step)*2.4);
    if (feet) {
      const reachable=(target,hipX,hipY,span)=>{
        const dx=target.x-pelvis.x-hipX;
        return target.y-hipY-Math.sqrt(Math.max(0,span*span-dx*dx));
      };
      const reach=build.thigh+build.shin-.04;
      pelvis.y=Math.max(pelvis.y,reachable(near,build.waist,-.2,reach),reachable(far,-build.waist,-1.5,reach));
    }
    const j = {pelvis};
    j.neck = transformed(pelvis,.2,-build.spine,lean);
    j.head = transformed(j.neck,.7,-build.head,lean+rad(idle*.9+hurt*8));
    const shoulderX=col===2 ? -build.shoulder : build.shoulder;
    j.nearShoulder = transformed(pelvis,shoulderX+1.2*forward,-build.spine+4.1,lean);
    j.farShoulder = transformed(pelvis,-shoulderX-.7*forward,-build.spine+2.9,lean);
    j.nearHip = offset(pelvis,build.waist,-.2);
    j.farHip = offset(pelvis,-build.waist,-1.5);
    // Near boot leads. The farther boot occupies a higher depth plane.
    [j.nearKnee,j.nearAnkle] = chain(j.nearHip,near,build.thigh,build.shin,-1);
    [j.farKnee,j.farAnkle] = chain(j.farHip,far,build.thigh,build.shin,-1);
    j.nearToe = offset(j.nearAnkle,8.7,3.3);
    j.farToe = offset(j.farAnkle,8.5,3.3);

    const nearRest = offset(j.nearShoulder,11.0,-.4*breathe+22.5);
    const grips = [point(27.8,1.8),point(26.4,6.3),point(29.2,3.6),point(26.6,1.8)];
    let primary = blend(nearRest,offset(j.nearShoulder,grips[col].x,grips[col].y),forward);
    primary = blend(primary,offset(j.nearShoulder,col===1?17:12.5,col===1?-2:16.2),wind);
    primary = blend(primary,offset(j.nearShoulder,12.5,12.6),guard);
    primary = blend(primary,offset(j.nearShoulder,12.8,14.2),equip);
    primary = blend(primary,offset(j.nearShoulder,col===2 ? -14 : 15.5,-18),salute);
    const hipKeeper=offset(pelvis,8,1);
    primary = blend(primary,hipKeeper,stow);
    // The palm cups the body of the bottle. At its apex the raised base
    // pours toward the lips, leaving the glass neck visible ahead of the hand.
    primary = blend(primary,offset(j.head,11.5,1.0),drink);
    placeArm(j,'near',primary,build,rad(7-15*forward+9*wind-14*drink),1);
    const baseFar = offset(j.farShoulder,-3.2+idle*.3,28.0);
    let offHand = baseFar;
    if (col===2) {
      offHand = offset(j.farShoulder,14.5+13.0*forward,10.0-4.5*forward);
      offHand=blend(offHand,offset(j.farShoulder,14,23.8),parameters.openGuard||0);
    }
    else if (col!==0) offHand = offset(j.farShoulder,-1.0-3.0*forward,26.7+idle*.55);
    placeArm(j,'far',offHand,build,rad(col===2?-8:6),col===2?-1:1);

    let angle = rad(-18+idle*1.2+forward*17-wind*22-guard*49-equip*27-salute*48);
    if (col===1) angle = rad(-29+idle*1.5-wind*40+forward*56);
    if (col===3) angle = rad(-40+idle*1.7-wind*23+forward*49);
    const style = parameters.enemyVariant || parameters.weaponVariant;
    if (style==='maul' || style==='bell') angle+=rad(-wind*20+forward*18);
    if (style==='knife' || style==='hook') angle+=rad(-wind*11+forward*8);
    if (style==='glaive' || style==='reaper') angle+=rad(-wind*14+forward*12);
    angle+=stow*(rad(17)-angle);
    return {col,time,parameters,costume:costumes[parameters.enemyVariant],joints:j,
      cloth:cape(col,j,time,wind,forward,step,parameters.enemyVariant),gear:createGear(col,j,parameters,angle,hipKeeper)};
  }
  function gearPoint(gear,x,y) {
    return transformed(gear.point,x,y,gear.angle);
  }
  function landmarks(p) {
    const j=p.joints, near=p.gear.near, far=p.gear.far;
    const hit = near?.profile && !near.cut ? gearPoint(near,...near.profile.hit) :
      near ? gearPoint(near,near.extent.right,near.kind==='axe'?near.extent.bottom*.58:0) : j.nearHand;
    const guard = (far?.kind==='shield' || far?.kind==='bellShield') ? gearPoint(far,far.extent.right-1,0) :
      near?.profile || near?.kind==='pike' ? gearPoint(near,Math.min(18,near.extent.right*.62),0) : blend(j.nearHand,j.nearElbow,.24);
    return {hit,guard,target:offset(blend(j.neck,j.pelvis,.35),2,0)};
  }

  // Map calibrated source anchors onto the two live joint positions. The
  // source retains the natural sideways curve of each individual limb.
  function piece(ctx,col,section,from,to,costume,far=false) {
    const {row,a,b,lo,hi,sx,sy}=section;
    const px=(b[0]-a[0])*sx, py=(b[1]-a[1])*sy;
    const dx=to.x-from.x, dy=to.y-from.y;
    const sourceLength=Math.hypot(px,py), length=Math.hypot(dx,dy);
    const ax=px/sourceLength,ay=py/sourceLength,ux=dx/length,uy=dy/length;
    // Length calibration scales only along the bone. Preserve its painted girth.
    const ratio=length/sourceLength;
    const m00=(ux*ax*ratio+uy*ay)*sx,m01=(ux*ay*ratio-uy*ax)*sy;
    const m10=(uy*ax*ratio-ux*ay)*sx,m11=(uy*ay*ratio+ux*ax)*sy;
    ctx.save();
    ctx.transform(m00,m10,m01,m11,from.x-m00*a[0]-m01*a[1],from.y-m10*a[0]-m11*a[1]);
    if (section.tile!==undefined) {
      const column=costume===undefined ? col : costume+4;
      ctx.drawImage(limbs,column*160,(section.tile+(far?6:0))*160,160,160,0,0,160,160);
    } else {
      ctx.drawImage(costume===undefined ? company : vestments,(costume??col)*160,row*160+lo,160,hi-lo,0,lo,160,hi-lo);
    }
    ctx.restore();
  }
  function arm(ctx,p,side) {
    const {col,joints:j}=p, s=sections[col];
    const elbow=j[side+'Elbow'],wrist=j[side+'Wrist'],far=side==='far';
    piece(ctx,col,s.upperArm,j[side+'Shoulder'],elbow,p.costume,far);
    piece(ctx,col,s.forearm,elbow,wrist,p.costume,far);
    piece(ctx,col,s.hand,wrist,j[side+'Hand'],p.costume,far);
  }
  function leg(ctx,p,side) {
    const {col,joints:j}=p, s=sections[col];
    const knee=j[side+'Knee'],ankle=j[side+'Ankle'];
    piece(ctx,col,s.thigh,j[side+'Hip'],knee,p.costume,side==='far');
    piece(ctx,col,s.calf,knee,ankle,p.costume,side==='far');
    piece(ctx,col,s.foot,ankle,j[side+'Toe'],p.costume,side==='far');
  }
  function drawGear(ctx,g) {
    if (!g) return;
    const {kind,extent:e}=g;
    ctx.save();ctx.translate(g.point.x,g.point.y);ctx.rotate(g.angle);
    if (g.reveal<1) {
      const q=clamp(g.reveal,0,1);
      ctx.beginPath();ctx.rect(e.left*q,e.top-1,(e.right-e.left)*q,e.bottom-e.top+2);ctx.clip();
    }
    if (g.opacity!==undefined) ctx.globalAlpha*=clamp(g.opacity,0,1);
    if (g.profile) {
      const i=g.profile.cell;
      const [left,top,right,bottom]=g.profile.extent;
      if (g.cut) {ctx.beginPath();ctx.rect(e.left,e.top,e.right-e.left,e.bottom-e.top);ctx.clip();}
      ctx.drawImage(armoury,(i%3)*256+2,Math.floor(i/3)*152+2,252,148,left,top,right-left,bottom-top);
    } else if (kind==='pike' || kind==='lance' || kind==='crozier' || kind==='splinter') {
      ctx.fillStyle='#30251d';ctx.fillRect(e.left,-1.12,e.right-e.left,2.24);
      ctx.fillStyle='#ab8261';ctx.fillRect(e.left,-.85,e.right-e.left,.55);
      ctx.fillStyle='#654834';ctx.fillRect(e.left,-.16,e.right-e.left,.55);
      ctx.fillStyle='#c18e54';ctx.fillRect(e.left,-1.03,1.45,2.06);
      for (let i=-4;i<=4;i+=1.4) {
        ctx.fillStyle='#503c30';ctx.fillRect(i,-1.27,.68,2.54);
      }
      if (kind==='pike' || kind==='lance') {
        const blade=kind==='lance'?19:14;
        ctx.drawImage(relics,225,235,222,200,e.right-blade,e.top,blade,e.bottom-e.top);
      } else if (kind==='crozier') {
        ctx.drawImage(company,482,2,156,156,e.right-12.2,-6.2,12.2,11.6);
        ctx.drawImage(accents,2,2,220,220,e.right-10.5,-6.1,6.0,3.9);
        ctx.fillStyle='#c7a166';ctx.fillRect(e.right-13,-1.7,1.1,3.4);
      }
    } else if (kind==='axe') {
      ctx.drawImage(accents,226,226,220,220,e.left,e.top,e.right-e.left,e.bottom-e.top);
    } else if (kind==='shield') {
      ctx.drawImage(relics,4,228,216,215,e.left,e.top,e.right-e.left,e.bottom-e.top);
    } else if (kind==='lamp') {
      ctx.drawImage(relics,228,4,216,217,e.left,e.top,e.right-e.left,e.bottom-e.top);
    } else if (kind==='tonic') {
      const i={cordial:0,ironroot:1,elixir:2}[g.flask];
      if (i===undefined) ctx.drawImage(tonic,e.left,e.top,e.right-e.left,e.bottom-e.top);
      else ctx.drawImage(flasks,i*64,0,64,112,e.left,e.top,e.right-e.left,e.bottom-e.top);
    }
    ctx.restore();
  }
  function drape(ctx,p) {
    const line=p.cloth, col=p.col;
    const widths=col===0 ? [1.6,3.7,5.3,6.4,7.0,7.4] : [2,3.1,4.1,4.9,5.7,6.4];
    const edges=line.map((v,i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const w=widths[i];
      const x=dy*w/len,y=-dx*w/len;
      return [point(v.x-x,p.fallen?Math.min(0,v.y-y):v.y-y),
        point(v.x+x,p.fallen?Math.min(0,v.y+y):v.y+y)];
    });
    const mantle=p.costume===1 || p.costume===4;
    const spriteX=mantle ? (p.costume===1?0:64) : (col===0?0:64);
    // One clipped affine strip per pair of cloth links. Shared cross-sections
    // leave no gap when the material folds near the floor.
    for (let i=0;i<edges.length-1;i++) {
      const [a,b]=edges[i],[c,d]=edges[i+1];
      const topWidth=widths[i], bottomWidth=widths[i+1], frame=Math.max(topWidth,bottomWidth);
      const forwardX=line[i+1].x-line[i].x,forwardY=line[i+1].y-line[i].y;
      const dx=(b.x-a.x)*frame/topWidth,dy=(b.y-a.y)*frame/topWidth;
      ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.lineTo(d.x,d.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();
      ctx.transform(dx/64,dy/64,forwardX/44,forwardY/44,line[i].x-dx*.5,line[i].y-dy*.5);
      ctx.drawImage(mantle?mantles:clothImage,spriteX,i*44,64,44,0,-.3,64,44.6);ctx.restore();
    }
  }
  const restingCloth=new Map();
  function drawCloth(ctx,p) {
    if (!p.cloth) return;
    if (p.fallen) { drape(ctx,p); return; }
    // An upright cape bends sideways. Two sheared, prepainted panels preserve
    // its curved silhouette without rebuilding five clip paths on each blink.
    const length=p.col===0 ? 46 : 38, density=3;
    const localX=t=>-3*t-9*t*t;
    const key=p.costume===undefined?p.col:4+p.costume;
    let tile=restingCloth.get(key);
    if (!tile) {
      tile=document.createElement('canvas');
      tile.width=32*density; tile.height=(length+12)*density;
      const paint=tile.getContext('2d');
      paint.setTransform(density,0,0,density,24*density,4*density);
      const line=Array.from({length:6},(_,i)=>point(localX(i/5),length*i/5));
      drape(paint,{col:p.col,costume:p.costume,cloth:line});
      restingCloth.set(key,tile);
    }
    const middle=Math.round((4+length*.6)*density);
    for (let band=0;band<2;band++) {
      const first=band?3:0,last=band?5:3;
      const a=p.cloth[first], b=p.cloth[last], from=first/5, to=last/5;
      const shear=((b.x-a.x)-(localX(to)-localX(from)))/(length*(to-from));
      const top=band?middle:0,bottom=band?tile.height:middle;
      ctx.save();
      ctx.transform(1,0,shear,1,a.x-localX(from)-shear*length*from,p.cloth[0].y);
      ctx.drawImage(tile,0,top,tile.width,bottom-top,-24,top/density-4,tile.width/density,(bottom-top)/density);
      ctx.restore();
    }
  }
  function paint(ctx,p) {
    const c=cast[p.col], j=p.joints;
    if (!c || !company?.complete || !company.naturalWidth) return;
    drawCloth(ctx,p);
    leg(ctx,p,'far');
    drawGear(ctx,p.gear.belt);
    const shield=p.gear.far?.kind==='shield' || p.gear.far?.kind==='bellShield';
    if (!shield) drawGear(ctx,p.gear.far);
    arm(ctx,p,'far');
    leg(ctx,p,'near');
    piece(ctx,p.col,sections[p.col].body,j.pelvis,j.neck,p.costume);
    piece(ctx,p.col,helmetSections[p.costume] || sections[p.col].skull,j.neck,j.head,p.costume);
    if (shield) drawGear(ctx,p.gear.far);
    drawGear(ctx,p.gear.outgoing);
    drawGear(ctx,p.gear.near);
    arm(ctx,p,'near');
  }
  function solids(col,costume) {
    const result=[];
    for (const [name,s] of Object.entries(sections[col])) {
      for (const side of /^[A-Z]/.test(s.from)?['near','far']:['']) {
        const outline=name==='skull' && costume!==undefined ? helmetOutlines[costume] : outlines[col][name];
        result.push({from:side+s.from,to:side+s.to,outline});
      }
    }
    return result;
  }
  window.BrazierRig=Object.freeze({pose,paint,drawGear,fragment,landmarks,contacts,solids,sections,helmetSections,anatomy,ready});
})();
