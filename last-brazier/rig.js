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
  const company = load('company'), relics = load('relics'), accents = load('accents');
  const clothImage = load('cloth'), tonic = load('tonic');
  const armoury = load('armoury'), vestments = load('vestments'), flasks=load('flasks'), mantles=load('mantles');
  const costumes = {hook:0,reaper:1,guard:2,bell:3,censer:4};
  const assets = [company, relics, accents, clothImage, tonic, armoury, vestments, flasks, mantles].filter(Boolean);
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
    {arm:[[80,13],[62,79],[103,143]], leg:[[65,14],[48,76],[51,123],[144,148]],
      spine:[[79,136],[83,13]], skull:[[78,139],[80,69]], armWidth:.062,legWidth:.093},
    {arm:[[72,17],[44,75],[99,141]], leg:[[72,10],[58,46],[43,122],[144,148]],
      spine:[[92,125],[93,10]], skull:[[77,138],[79,69]], armWidth:.052,legWidth:.082},
    {arm:[[74,16],[64,78],[107,140]], leg:[[67,14],[69,50],[57,123],[143,146]],
      spine:[[79,136],[83,15]], skull:[[81,140],[77,72]], armWidth:.074,legWidth:.102},
    {arm:[[65,29],[61,81],[99,141]], leg:[[78,13],[72,58],[61,127],[142,149]],
      spine:[[87,133],[90,13]], skull:[[79,136],[80,68]], armWidth:.060,legWidth:.092}
  ];
  const jointRadius = Object.freeze({
    pelvis:8, neck:4.5, head:12.4,
    nearShoulder:4.6,farShoulder:4.6,nearElbow:2.7,farElbow:2.7,nearHand:2.2,farHand:2.2,
    nearHip:5,farHip:5,nearKnee:3.8,farKnee:3.8,nearAnkle:4.6,farAnkle:4.6,nearToe:1.7,farToe:1.7
  });
  const contactRadii = cast.map((_,col) => Object.freeze({...jointRadius,
    head:[12.5,10.6,12.6,12.6][col], pelvis:[8.3,7.4,9.0,8.6][col]}));
  function contacts(col) { return contactRadii[col]; }

  // Every painted solid and its collider use these same atlas cuts and anchors.
  const section = (row,a,b,lo,hi,sx,sy,from,to) => ({row,a,b,lo,hi,sx,sy,from,to});
  const sections=cast.map((c,col)=>{
    const [s,e,h]=c.arm, [hip,k,a,t]=c.leg;
    return {
      upperArm:section(2,s,e,0,e[1]+5,c.armWidth,.204,'Shoulder','Elbow'),
      forearm:section(2,e,h,e[1]-4,160,c.armWidth,.204,'Elbow','Hand'),
      thigh:section(3,hip,k,0,k[1]+4,c.legWidth,.24,'Hip','Knee'),
      calf:section(3,k,a,k[1]-4,a[1]+4,c.legWidth,.23,'Knee','Ankle'),
      foot:section(3,a,t,a[1]-5,160,c.legWidth,.15,'Ankle','Toe'),
      body:section(1,...c.spine,0,160,.159,.242,'pelvis','neck'),
      skull:section(0,...c.skull,0,160,col===1?.136:.144,.158,'neck','head')
    };
  });
  // BEGIN baked solid outlines
  const outlines=[
    {
      upperArm:[0.76693,3.9938,0.22216,4.1061,0.09836,3.6848,-0.0755,2.5108,-0.09169,2.3423,-0.10825,2.112,-0.14214,1.5279,-0.15946,1.174,-0.16856,-0.3089,-0.15693,-0.8819,-0.14415,-1.2695,-0.11823,-1.9828,-0.07649,-2.5895,-0.01971,-3.213,0.00887,-3.4938,0.09688,-3.9657,0.23232,-4.1173,0.33803,-4.1735,0.76506,-3.7185,1.05591,-3.2355,1.09571,3.2523,0.82712,3.9264],
      forearm:[0.01211,3.4422,-0.04543,3.1037,-0.10209,2.7043,-0.01657,-3.138,0.94005,-3.3766,1.04899,-3.3471,1.10921,-3.1912,1.12338,-3.0914,1.19152,-2.4096,1.22867,-1.7449,1.24185,-0.5106,1.21513,1.3151,1.17254,2.0891,1.15393,2.2936,1.1362,2.4371,1.08569,2.6853,0.73392,4.3009,0.10244,3.6762],
      thigh:[0.93123,3.9438,0.12787,4.3793,0.04747,4.4137,-0.06614,4.3137,-0.08275,4.2466,-0.11662,4.0199,-0.13585,3.5828,-0.15902,2.5909,-0.18482,1.2291,-0.20715,-1.9152,-0.17985,-2.6133,-0.15189,-3.2189,-0.10798,-3.8498,-0.02955,-4.1616,0.09607,-4.6419,0.27151,-4.9208,0.51337,-4.9312,1.03293,-4.448,1.08941,3.5053,1.01097,3.817],
      calf:[0.50009,4.419,0.1816,4.144,-0.09415,3.788,-0.07573,-3.9284,0.0957,-4.4388,0.37211,-4.3616,1.09459,-3.9739,1.07817,2.9058,0.90607,3.695,0.52135,4.4249],
      foot:[-0.23185,4.5445,-0.3937,0.7917,0.27609,-1.9459,0.94848,-1.5878,0.99734,-1.4606,1.03715,-1.2963,1.12672,-0.5179,1.15203,0.0326,1.14931,0.2072,1.13754,0.4188,1.11672,0.6674,1.06874,1.027,0.98456,1.5345,0.88227,2.1161,0.48402,3.7439,-0.05994,5.4767,-0.12962,5.5981,-0.17849,5.4708,-0.19387,5.3702],
      body:[0.73072,-12.7106,0.81278,-11.6496,0.86222,-10.7268,1.06994,-4.4975,1.0783,-4.1848,1.08677,-3.713,1.08848,-1.3286,1.07382,0.9073,1.05848,2.1893,1.0507,2.6714,1.01933,4.2817,1.00354,4.9279,0.89273,9.1333,0.87682,9.6205,0.78068,11.5901,0.02527,12.5478,0.00089,12.5633,-0.07282,11.815,-0.10613,10.7229,-0.1313,9.6257,-0.16689,5.3544,-0.17946,-0.8401,-0.18243,-4.9731,-0.17487,-5.7731,-0.13652,-8.9782,-0.08982,-11.8706,-0.08181,-12.0347,0.69008,-12.6848],
      skull:[0.73088,-11.1583,1.3675,-7.7405,1.46878,-7.1934,1.55613,-6.4984,1.61459,-5.939,1.71791,-4.5283,1.94052,-0.9912,1.95582,-0.5635,1.95887,0.7321,1.94527,1.0241,1.78107,4.0964,1.28204,10.5784,1.25417,10.8745,1.21202,11.1747,1.12636,11.1994,0.09001,7.8968,-0.0405,7.0701,-0.18733,5.3838,-0.26413,3.1011,-0.26548,2.5253,0.13603,-8.9702,0.1639,-9.2663,0.67378,-11.1418]
    },
    {
      upperArm:[0.92047,2.3171,0.06433,2.892,0.01072,2.7087,-0.02538,2.5521,-0.06255,2.2922,-0.19316,1.3312,-0.23405,0.7101,-0.25476,0.3737,-0.26648,-0.7617,-0.25323,-1.1479,-0.23944,-1.4825,-0.22459,-1.7138,-0.2092,-1.8936,-0.17736,-2.1499,-0.08025,-2.7638,0.02165,-2.9133,0.94419,-2.0662,1.06627,-1.931,1.10303,1.6302,1.00486,2.141,0.98841,2.2175],
      forearm:[-0.09096,1.9668,-0.02581,-2.255,0.95854,-3.2045,0.97383,-3.213,1.16229,-2.6619,1.176,-2.5687,1.22771,-1.9922,1.23907,-1.7464,1.26922,-0.7545,1.24489,0.8223,1.21626,1.6955,1.19862,1.8566,1.16413,2.1279,1.11514,2.3567,1.08458,2.3737,0.10143,2.2635,-0.06196,2.0516],
      thigh:[0.99126,3.0708,0.01236,2.6328,-0.01618,2.5831,-0.04843,2.2895,-0.15758,0.5961,-0.23076,-0.56,-0.24563,-1.5354,-0.22205,-1.8109,-0.1476,-2.3934,-0.03841,-2.5199,1.06333,-3.134,1.15379,2.7998,1.12774,2.9127],
      calf:[0.99807,2.7973,0.15848,3.4215,-0.01403,3.0588,-0.0412,2.8457,-0.06387,-2.7983,-0.03834,-2.9942,0.04022,-3.0911,1.04416,-2.1095,1.06321,2.6347,1.03735,2.7488],
      foot:[-0.17869,4.4178,-0.28252,1.0521,-0.26181,0.2996,0.11097,-1.3074,1.07406,-0.485,1.11233,-0.3184,1.12742,-0.2177,1.14138,0.0537,1.12292,0.4649,1.05585,1.0857,0.94014,1.916,0.73755,2.7894,-0.01275,5.5263,-0.06025,5.5653,-0.10663,5.4336,-0.1368,5.2321],
      body:[0.83182,-14.4425,0.90158,-13.4996,0.92776,-13.0267,0.94528,-12.3935,0.96284,-11.6013,0.98042,-10.6501,1.05096,-5.8912,1.05982,-5.0976,1.06888,-3.35,1.06927,-1.442,1.06097,0.4673,0.94093,8.7545,0.9323,9.0739,0.90634,9.7141,0.86293,10.039,0.54996,10.4067,-0.00654,10.4952,-0.13704,10.198,-0.16322,9.7251,-0.18071,9.2509,-0.24194,7.5116,-0.25073,7.036,-0.28662,1.6356,-0.28835,-6.7913,-0.27979,-7.4286,-0.24527,-8.7061,-0.22797,-9.1859,-0.21931,-9.3463,-0.06315,-11.1201,0.77965,-14.4342],
      skull:[1.14985,-10.516,1.39763,-9.9032,1.48547,-9.519,1.55913,-8.9949,1.6778,-7.8028,1.75209,-7.0067,1.79709,-6.3388,1.8273,-5.8028,1.87355,-4.591,1.9047,-3.6472,1.93616,-2.5674,1.96854,-1.0798,1.97539,1.9113,1.9486,2.8709,1.93505,3.2827,1.88022,4.658,1.79643,6.0413,1.7117,7.0166,1.66919,7.4363,1.38387,9.4185,1.06678,10.185,0.28559,10.8057,0.19869,10.8293,0.13982,10.4372,0.10961,9.9013,-0.28967,0.0788,-0.29154,-0.7369,-0.26351,-1.1527,-0.10916,-3.3714,0.10281,-5.7417,0.70241,-9.7141,0.78838,-10.1456,0.88915,-10.4451]
    },
    {
      upperArm:[0.37819,5.0568,0.19865,4.5968,0.13299,4.349,0.06698,4.0273,-0.0168,3.3481,-0.08485,2.5832,-0.20419,1.1891,-0.22265,0.6839,-0.23049,-1.0152,-0.18875,-2.4545,-0.17473,-2.9097,-0.16002,-3.2171,-0.12992,-3.6842,-0.09947,-4.0773,-0.0533,-4.5563,-0.02217,-4.8018,0.02502,-5.0592,0.25006,-5.226,1.06468,-3.4578,1.10016,4.2251,0.45856,4.9972],
      forearm:[-0.14097,3.9632,-0.01222,-2.7108,0.15885,-3.2178,0.96026,-3.7931,1.08577,-3.6102,1.14644,-3.4111,1.24155,-2.4886,1.26497,-2.0302,1.2746,-1.6934,1.29381,-0.1806,1.27996,0.5371,1.24264,1.6355,1.19293,2.5407,1.1736,2.7062,1.04804,3.3625,1.03149,3.3845,0.02589,4.5107],
      thigh:[0.15209,5.3365,-0.01393,5.0986,-0.20687,4.5491,-0.26184,4.3338,-0.31514,3.5067,-0.34151,2.9912,-0.33064,-0.9857,-0.29898,-2.4077,-0.26954,-3.0138,-0.24067,-3.416,-0.21235,-3.6143,-0.15654,-3.705,0.874,-4.719,1.04058,-4.685,1.12303,-4.3621,1.09823,4.7134,1.04215,4.906,0.54076,5.4158],
      calf:[0.50643,6.2306,0.3416,6.1261,0.3139,6.0578,-0.03336,4.9499,-0.07477,-4.6127,-0.00664,-4.6963,1.03865,-3.7292,1.0708,3.6971,1.04531,4.1375,1.01938,4.4761,0.97983,4.8315,0.56094,6.1637],
      foot:[-0.37804,5.4311,-0.50242,1.0567,0.26291,-1.7806,1.02123,-0.8846,1.04719,-0.8197,1.08905,-0.6525,1.15846,-0.1039,1.18175,0.4545,1.16319,0.8457,1.11867,1.1719,1.04393,1.6102,0.8987,2.3098,0.46568,3.9151,-0.07387,5.7541,-0.24081,6.2118,-0.28692,6.2216,-0.33885,6.0917,-0.35474,5.9895],
      body:[0.7922,-12.7498,0.86713,-12.0023,0.89227,-11.5412,0.90914,-11.0748,1.00272,-7.4765,1.09665,-3.4013,1.10527,-2.9296,1.1068,-0.8631,1.10007,1.2086,1.09263,2.3266,1.07729,3.9268,1.00542,7.3123,0.89237,10.883,0.8762,11.3704,0.83537,12.0325,-0.07329,12.6106,-0.09843,12.1495,-0.13324,9.786,-0.17749,5.8383,-0.18185,-0.0434,-0.14432,-5.1564,-0.09782,-9.321,-0.08991,-9.8031,-0.08189,-10.1263,-0.07375,-10.2905,0.75916,-12.7288],
      skull:[0.4232,-11.1482,1.75186,-9.2282,1.80765,-8.6192,1.82088,-8.3231,1.85914,-7.1474,1.9092,-5.388,1.94459,-3.6371,1.96747,-2.3261,1.99642,0.719,2.0107,3.7555,1.99565,6.7752,1.95988,8.0524,1.92768,8.6107,1.89692,8.8814,1.16192,11.7742,1.11793,11.7488,0.29284,9.1097,-0.18638,4.9397,-0.24217,4.3307,-0.28329,3.7302,-0.27326,1.7171,-0.15414,-1.531,0.21145,-9.9725,0.22755,-10.2516,0.25831,-10.5223,0.36454,-11.1821]
    },
    {
      upperArm:[0.50767,3.5991,0.41119,3.4422,-0.07202,2.2979,-0.13007,2.1318,-0.34406,0.9828,-0.36366,0.8075,-0.42363,-0.2584,-0.42516,-0.9782,-0.38787,-1.5273,-0.36916,-1.7719,-0.33149,-2.141,-0.29356,-2.3902,-0.19835,-2.8331,-0.16016,-2.9623,-0.10276,-3.0961,0.05101,-3.133,0.81998,-3.2576,1.09073,-2.5424,1.10263,3.0361,0.96834,3.1884,0.58456,3.5806],
      forearm:[0.38284,4.4888,0.25486,4.1309,-0.1112,2.9768,-0.02825,-2.5678,0.90114,-2.3044,0.95035,-2.2513,1.03089,-2.0645,1.07833,-1.8934,1.124,-1.6044,1.2297,-0.871,1.24404,-0.7157,1.2575,-0.5014,1.27913,0.2812,1.27118,0.812,1.24713,1.3055,1.22573,1.6221,0.90778,3.9363,0.49648,4.6913,0.44727,4.6382],
      thigh:[0.8005,4.8084,0.66665,4.6981,0.01694,3.5833,-0.11866,3.1055,-0.18775,2.591,-0.21122,2.3276,-0.23686,1.6048,-0.25423,-2.0704,-0.23597,-2.9095,-0.21641,-3.4731,-0.17469,-4.0488,-0.10994,-4.4531,-0.06604,-4.5695,0.61758,-5.6843,0.7284,-5.7456,0.97308,-5.6966,1.06304,-5.4699,1.1108,4.6369],
      calf:[0.66087,5.7829,0.1531,5.6525,0.1235,5.4982,-0.02747,3.9919,-0.04264,3.8229,-0.08056,-5.6339,0.33802,-6.0584,1.05,-1.9866,1.06878,2.6959,0.81965,5.6219],
      foot:[-0.25521,3.7099,-0.30965,1.1175,-0.30678,0.9431,-0.28498,0.2083,0.13821,-1.319,1.08831,-0.6468,1.15482,-0.5588,1.18463,-0.0102,1.15825,0.4132,1.08026,1.0227,0.95353,1.6441,0.75742,2.3519,-0.09811,4.7834,-0.1824,4.5955,-0.21795,4.3957],
      body:[0.8338,-13.9146,0.88414,-13.3025,0.90941,-12.8375,0.93476,-12.2135,1.05436,-7.0229,1.08921,-4.3361,1.09029,-2.4284,1.08295,-0.6757,1.06692,0.4451,1.04282,2.0468,0.98621,5.0953,0.91312,8.4696,0.90497,8.7915,0.88858,9.2764,0.86386,9.7653,0.79784,10.9099,0.76451,10.9258,0.01462,11.1245,-0.0772,10.8503,-0.11921,10.2342,-0.13605,9.9242,-0.20432,7.0944,-0.2045,6.7765,-0.17792,-5.1628,-0.16387,-9.7812,-0.12302,-11.2318,-0.11478,-11.3948,-0.07348,-12.0506,0.38428,-13.0641,0.79214,-13.8947],
      skull:[0.1038,-11.1039,1.38352,-10.8562,1.82731,-8.7599,1.91661,-7.9087,1.94727,-6.905,1.96449,-4.8913,1.97939,7.0596,1.67476,10.4158,1.66023,10.5619,1.63101,10.7101,1.52862,11.1569,1.45511,11.1675,0.36689,11.1802,-0.07547,10.2358,-0.19453,9.1008,-0.24169,6.6594,-0.32168,1.4865,-0.32203,1.1985,-0.21501,-7.3137,0.04498,-11.0955]
    }
  ];
  const helmetOutlines=[
    [1.18162,-9.3003,1.24018,-9.0441,1.72561,-5.9112,1.80051,-4.8432,1.81562,-4.5753,1.89239,-2.6916,1.90781,-2.2876,1.90937,-1.6078,1.87058,0.4433,1.85672,0.7192,1.09233,8.6816,0.97894,9.8008,0.94998,9.8087,-0.01168,1.2276,-0.16274,-1.4522,-0.16336,-1.7241,0.00609,-3.6748,0.03443,-3.9546,0.36071,-7.0363,1.15265,-9.2924],
    [0.41212,-9.9072,0.45588,-9.783,0.61676,-9.1466,1.58823,-2.6088,1.9159,1.2473,1.94642,1.9192,1.94673,2.0551,1.89439,4.5181,1.86729,5.3418,1.83926,5.7575,1.74067,7.0087,1.68398,7.5683,1.65533,7.7122,1.41159,8.8668,1.32531,9.1624,0.76231,10.1318,0.66124,10.2953,0.54537,10.3269,0.16568,9.0698,0.1364,8.9417,0.06305,8.5535,-0.11325,7.5131,-0.14284,7.2491,-0.20233,6.5851,-0.21743,6.3171,-0.23734,-2.3842,0.17118,-7.5289,0.3548,-9.6195,0.38315,-9.8993],
    [0.28764,-10.5054,0.92855,-9.2705,1.10236,-8.7376,1.14492,-8.4246,1.44139,-5.9463,1.52508,-5.0328,2.01036,0.8712,2.00893,1.1588,1.97674,1.7171,1.58722,6.107,1.41804,7.5957,0.93303,10.4885,0.90299,10.6153,0.84362,10.7253,0.06429,10.7084,0.04963,10.6999,0.02102,10.5392,-0.16808,-1.6832,-0.16593,-2.1146,0.21289,-10.2601,0.24365,-10.5308],
    [0.28979,-10.9368,1.22932,-7.6549,1.45677,-6.0816,1.74002,-3.8993,1.83908,-3.1212,1.94636,-1.0404,1.97282,-0.4483,1.98534,-0.0085,1.98319,0.4229,1.96709,0.7021,1.82437,2.7828,1.74747,3.4595,1.29323,6.0816,0.2703,10.683,0.24025,10.8099,0.15227,10.7591,-0.00545,9.9471,-0.04585,9.2028,-0.08268,7.7395,-0.09376,7.012,-0.12557,4.5422,-0.19311,-2.5629,-0.19168,-2.8505,0.11311,-10.8945,0.12849,-11.0298],
    [0.56067,-10.3057,0.61985,-10.0262,0.97542,-7.9172,1.04965,-7.3518,1.13877,-6.6446,1.33189,-5.0882,1.43589,-4.2391,1.55477,-3.2482,1.59942,-2.8226,1.68908,-1.6834,1.77891,-0.4002,1.83898,0.5992,1.92918,2.1704,1.9593,2.7421,1.95966,3.0301,1.93367,5.7701,1.6561,7.2502,1.30538,9.0288,1.14418,9.4841,1.02692,9.789,0.93888,9.9457,0.70398,10.2675,0.61576,10.2803,-0.09556,5.9183,-0.24582,3.3477,-0.29927,-4.1333,-0.29945,-4.2773,-0.19904,-6.3079,0.53127,-10.3014]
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
        belt = near && {...near,point:hipKeeper};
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
    const clasp = offset(j.nearShoulder,-1.5,-1.6);
    const length = col===0 ? 46 : 38;
    const points = [clasp];
    for (let i=1;i<=5;i++) {
      const t = i/5;
      const sweep = (strike*8-wind*3.5+step*3+1.25*Math.sin(time*2.3-t*2.1))*t*t;
      points.push(offset(clasp,-3*t-9*t*t-sweep,length*t));
    }
    return points;
  }
  function pose(col,time,parameters={}) {
    const {strike=0,wind=0,hurt=0,guard=0,step=0,walk=0,salute=0,drink=0,equip=0} = parameters;
    const breathe = Math.sin(time*2.04+col*1.76);
    const idle = Math.sin(time*1.37+col*2.11);
    const forward = clamp(strike,0,1);
    const stance = Math.sin(time*2.7+col)*walk;
    const lean = rad(forward*10-wind*7-hurt*12-guard*3);
    const pelvis = point(1.4*forward-2*hurt,-37.3+.38*breathe+2.2*forward+1.6*hurt);
    const feet=parameters.footOffsets;
    const near = feet ? point(6.2+feet.near.x,-5+feet.near.y) :
      point(6.2+step*5+stance*.8,-5.0-Math.max(0,-step)*1.8);
    const far = feet ? point(-12+feet.far.x,-6.7+feet.far.y) :
      point(-12+step*2-stance*.65,-6.7-Math.max(0,step)*2.4);
    if (feet) {
      const reachable=(target,hipX,hipY,span)=>{
        const dx=target.x-pelvis.x-hipX;
        return target.y-hipY-Math.sqrt(Math.max(0,span*span-dx*dx));
      };
      pelvis.y=Math.max(pelvis.y,reachable(near,1.6,-.2,34.06),reachable(far,-3.8,-1.5,34.46));
    }
    const j = {pelvis};
    j.neck = transformed(pelvis,.2,-31.5,lean);
    j.head = transformed(j.neck,1.0,-9.6,lean+rad(idle*.9+hurt*8));
    j.nearShoulder = transformed(pelvis,-5.5,-26.9,lean);
    j.farShoulder = transformed(pelvis,col===2?5.4:-9.2,-28.7,lean);
    j.nearHip = offset(pelvis,1.6,-.2);
    j.farHip = offset(pelvis,-3.8,-1.5);
    // Near boot leads. The farther boot occupies a higher depth plane.
    [j.nearKnee,j.nearAnkle] = chain(j.nearHip,near,17.8,16.3,-1);
    [j.farKnee,j.farAnkle] = chain(j.farHip,far,18.0,16.5,-1);
    j.nearToe = offset(j.nearAnkle,8.7,3.3);
    j.farToe = offset(j.farAnkle,8.5,3.3);

    const nearRest = offset(j.nearShoulder,12.5,-.4*breathe+23.2);
    const grips = [point(29.0,3),point(28.0,6.3),point(30.1,2.6),point(25.4,1.4)];
    let primary = blend(nearRest,offset(j.nearShoulder,grips[col].x,grips[col].y),forward);
    primary = blend(primary,offset(j.nearShoulder,col===1?17:12.5,col===1?-2:16.2),wind);
    primary = blend(primary,offset(j.nearShoulder,12.5,12.6),guard);
    primary = blend(primary,offset(j.nearShoulder,12.8,14.2),equip);
    primary = blend(primary,offset(j.nearShoulder,col===2 ? -14 : 15.5,-18),salute);
    // The palm cups the body of the bottle. At its apex the raised base
    // pours toward the lips, leaving the glass neck visible ahead of the hand.
    primary = blend(primary,offset(j.head,13.4,2.0),drink);
    [j.nearElbow,j.nearHand] = chain(j.nearShoulder,primary,15.1,14.4,1);
    const baseFar = offset(pelvis,-16.9+idle*.25,-5.7);
    let offHand = baseFar;
    if (col===2) {
      offHand = offset(j.farShoulder,10.5+forward,5.5-3.5*forward);
      offHand=blend(offHand,offset(j.farShoulder,14,23.8),parameters.openGuard||0);
    }
    else if (col!==0) offHand = offset(j.farShoulder,-14-2*forward,22+idle*.55);
    [j.farElbow,j.farHand] = chain(j.farShoulder,offHand,14.9,14.2,col===2?-1:1);

    let angle = rad(-18+idle*1.2+forward*17-wind*22-guard*49-equip*27-salute*48);
    if (col===1) angle = rad(-29+idle*1.5-wind*40+forward*56);
    if (col===3) angle = rad(-40+idle*1.7-wind*23+forward*49);
    const style = parameters.enemyVariant || parameters.weaponVariant;
    if (style==='maul' || style==='bell') angle+=rad(-wind*20+forward*18);
    if (style==='knife' || style==='hook') angle+=rad(-wind*11+forward*8);
    if (style==='glaive' || style==='reaper') angle+=rad(-wind*14+forward*12);
    return {col,time,parameters,costume:costumes[parameters.enemyVariant],joints:j,
      cloth:cape(col,j,time,wind,forward,step,parameters.enemyVariant),gear:createGear(col,j,parameters,angle,nearRest)};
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
  function piece(ctx,col,section,from,to,costume) {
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
    ctx.drawImage(costume===undefined ? company : vestments,(costume??col)*160,row*160+lo,160,hi-lo,0,lo,160,hi-lo);
    ctx.restore();
  }
  function arm(ctx,p,side) {
    const {col,joints:j}=p, s=sections[col];
    const elbow=j[side+'Elbow'];
    piece(ctx,col,s.upperArm,j[side+'Shoulder'],elbow,p.costume);
    piece(ctx,col,s.forearm,elbow,j[side+'Hand'],p.costume);
  }
  function leg(ctx,p,side) {
    const {col,joints:j}=p, s=sections[col];
    const knee=j[side+'Knee'],ankle=j[side+'Ankle'];
    piece(ctx,col,s.thigh,j[side+'Hip'],knee,p.costume);
    piece(ctx,col,s.calf,knee,ankle,p.costume);
    piece(ctx,col,s.foot,ankle,j[side+'Toe'],p.costume);
  }
  function drawGear(ctx,g) {
    if (!g) return;
    const {kind,extent:e}=g;
    ctx.save();ctx.translate(g.point.x,g.point.y);ctx.rotate(g.angle);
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
    piece(ctx,p.col,sections[p.col].skull,j.neck,j.head,p.costume);
    if (shield) drawGear(ctx,p.gear.far);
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
  window.BrazierRig=Object.freeze({pose,paint,drawGear,fragment,landmarks,contacts,solids,sections,ready});
})();
