// Coordinates are percentages of each original print. Masks separate the engraved
// arms from the body, so the same joint can move a few degrees at rest or swing in combat.
const FighterRig = (() => {
  const arm = (pivot, outline, wind, strike) => ({pivot, outline, wind, strike});
  const support = (pivot, grip, outline) => ({pivot, grip, outline});
  const blade = (body, main, other, second) => ({body, main, other, second});
  const leftBody = '40,21 51,14 75,20 85,36 77,59 43,73 34,55 38,40';
  const crownBody = '43,18 68,17 82,31 78,67 43,69 38,52 40,35';
  const rigs = {
    '2c': blade('31,49 47,31 70,36 85,53 69,68 39,62',
      arm([38,51], '0,27 11,34 24,49 29,51 37,47 40,56 34,59 25,59 24,65 14,61 13,55 0,45', 40,-53)),
    '3c': blade(leftBody,
      arm([69,27], '39,0 100,0 100,14 82,13 70,7 74,18 76,25 69,29 63,23 60,16 57,10 47,13 40,10', -32,62)),
    '5c': blade('31,21 69,10 87,29 90,52 50,65 32,48 31,37',
      arm([21,44], '0,0 32,0 32,13 23,28 16,33 22,40 24,45 20,49 12,46 9,39 0,44', 38,-64)),
    '6c': blade('41,12 63,8 80,26 81,52 81,67 44,73 37,56 43,40',
      arm([40,50], '0,22 21,29 23,36 31,38 34,36 40,39 42,45 43,49 40,54 36,53 32,47 31,44 0,36 | 36,40 99,57 100,64 36,45', 16,-17),
      support([87,41],[79,54],'82,38 92,39 90,46 86,50 83,56 81,60 74,59 74,54 79,48')),
    '7c': blade('31,22 48,15 76,23 84,41 78,64 45,65 30,53',
      arm([29,41], '27,37 32,40 27,46 25,50 24,54 14,61 0,68 1,60 16,48 18,46 22,46', 23,-38), null,
      arm([75,38],'70,34 76,33 80,42 79,46 82,50 79,55 72,66 64,74 64,65 70,52 69,49 69,44', -17,42)),
    '8c': blade('37,21 54,15 76,23 81,44 77,67 39,73 36,54',
      arm([42,43],'0,19 31,19 31,38 34,40 37,39 40,40 44,43 44,46 56,50.8 59,49.2 62,49 67,52 68,55 67,57 79,61 81,62 80,66 78,68 65,61.5 63,63.2 58,62.4 54,60.4 54,56 43,51.7 41,53.2 37,52.7 33,51 31,47.8 29,47 26,47 23,51.3 0,53', 27,-30),
      support([75,37],[65,51],'73,34 78,33 82,35 83,38 82,40 80,43 78,45 75,48 72,50 69,52.7 67,54.2 61.2,49.7 63,47 65,44.5 67,43 68,40')),
    tc: blade('38,21 64,13 79,24 81,54 77,72 42,69 34,53',
      arm([41,48],'0,33 23,32 28,40 34,41 37,39 43,41 44,45 99,58 100,63 41,49 37,52 33,49 32,46 0,45', 18,-17),
      support([85,39],[84,56],'82,37 89,36 89,50 89,57 87,61 80,61 79,57 81,51')),
    jc: blade(leftBody,
      arm([47,40],'0,28 13,28 11,37 22,41 28,41 30,37 34,38 35,40 40,39 46,36 49,41 45,46 38,49 34,48 33,53 27,54 25,49 0,45', 47,-51)),
    qc: blade(null,arm([41,33],null,-14,20)),
    kc: blade('38,29 57,18 76,21 88,42 79,70 45,73 34,54',
      arm([34,34],'0,0 37,0 46,5 45,22 30,21 30,23 35,28 38,30 35,38 29,38 23,33 18,28 10,40 4,40 0,35 11,21', 39,-56)),
    ac: blade('46,26 66,19 80,30 86,63 63,75 42,67 42,53',
      arm([46,46],'0,11 27,13 33,28 39,33 45,36 48,37 50,40 98,63 98,68 48,45 45,49 42,48 42,43 32,37 23,35 0,33', 24,-26),
      support([74,43],[76,55],'70,39 78,38 80,52 79,60 73,60 70,56 72,50')),
    '2s': blade('34,19 53,10 76,22 83,46 77,64 37,72 34,57',
      arm([39,42],'38,37 42,42 36,47 33,49 30,51 23,51 0,61 0,56 22,44 25,41 30,40 32,41', 36,-42)),
    '3s': blade(crownBody,
      arm([37,43],'0,19 11,25 23,44 25,44 27,43 31,40 37,37 40,43 37,48 30,53 29,56 31,59 28,62 23,59 21,56 18,54 14,54 12,51 18,48 0,31', 40,-59)),
    '5s': blade('37,22 58,18 80,24 82,50 76,70 39,65 36,50',
      arm([27,39],'0,0 39,0 40,15 25,21 21,26 22,30 27,32 31,31 32,38 29,44 23,45 17,40 12,31 7,37 0,35', 40,-61)),
    '6s': blade('35,20 61,15 77,27 78,52 74,68 35,68 34,52',
      arm([21,41],'7,0 19,0 26,19 23,21 26,26 29,25 32,29 30,34 34,43 71,96 71,100 66,100 30,46 25,37 24,41 22,44 17,44 15,41 17,35 19,32 19,28 21,26 15,18', 16,-21),
      support([71,40],[43,51],'65,36 73,38 76,42 71,45 57,49 49,52 47,55 38,57 37,53 40,48 47,46 61,40')),
    '7s': blade(leftBody,
      arm([47,36],'0,28 28,31 28,25 35,24 38,27 39,29 45,28 48,32 49,38 44,41 39,40 38,44 33,44 30,43 28,38 0,34', 21,-19)),
    '8s': blade('36,16 56,11 77,19 82,42 78,70 39,72 30,55 34,39',
      arm([36,36],'30,35 33,34.5 37.8,35.6 40.5,38 41,40.6 39.2,44.6 36.2,47 35.7,50.2 34.2,52.6 30.5,53.5 27.7,52.2 25.1,51.2 23.4,49 23.7,46 25.2,44.3 24.7,42 27.4,40.6 29.5,41.4 30,39', -29,37)),
    ts: blade('36,19 58,13 78,22 82,53 72,69 35,67 38,46',
      arm([36,38],'0,0 34,0 31,7 23,18.7 23.5,21.3 35.4,30.1 37.9,28.7 40.8,31.4 39.7,35.4 65.3,50.5 67.9,49.4 71,51.3 71.5,54.2 92,65.5 94,67.2 92.9,71.3 89.9,71.2 68.6,57.7 66.2,58.4 63.4,56.1 62.5,53.8 39.5,39.6 38.3,41 34.6,40.5 31.9,38.6 31.6,35 32.2,32.2 20.8,23.6 19.6,24.5 18.1,28 19.6,33 23.2,38.4 21.6,40.1 0,40', 32,-39),
      support([79,37],[68,53],'74,32 84,34 86,40 81,45 73,52 72,57 66,59 62,54 65,50 71,45')),
    js: blade('32,21 60,18 72,26 76,55 69,68 32,68 37,51',
      arm([71,39],'3,8 10,12 20,20 40,34 56,42 60,45 56,49 42,42 20,29 9,21 3,14 | 52,44 56,42 62,42 66,40 70,38 73,40 73,44 69,46 63,47 61,50 69,54 70,57 67,58 59,52 52,50', 30,-48), null,
      arm([27,40],'100,5 100,12 91,20 78,29 55,44 45,50 40,48 44,42 65,29 84,17 96,9 | 26,38 31,38 35,41 38,42 42,41 47,42 46,47 42,49 38,49 33,54 30,55 30,53 36,48 32,47 26,45', -34,43)),
    qs: blade(null,arm([36,42],null,-15,23)),
    ks: blade(crownBody,
      arm([43,38],'0,30 9,30 44,41 47,42 50,40 54,41 55,45 59,47 67,53 70,56 66,60 56,54 50,53 43,58 42,56 46,51 39,52 24,47 10,42 0,39 | 39,34 43,34 49,40 52,44 49,48 45,48 41,45', 44,-40),
      support([65,39],[55,51],'61,34 69,35 68,42 64,47 60,52 58,55 53,56 50,53 52,48 57,45')),
    as: blade('37,20 54,14 73,17 78,46 78,66 36,71 33,53 37,39',
      arm([37,44],'0,20 15,8 28,13 30,23 26,29 29,30 33,30 35,32 39,35 39,41 80,53 80,60 39,45 35,45 31,41 27,39 24,37 16,46 5,43 0,40', 45,-39),
      support([72,39],[65,51],'68,34 77,34 76,41 71,49 70,54 66,56 61,55 61,51 65,47')),
    jk1: blade('39,30 61,22 73,35 75,60 47,69 39,51',
      arm([45.6,40],'2,33 18,33 24,34 25,37 30,37 34,41 36,42.3 38,41.5 42,37.7 45.8,36.8 48,39.5 47,42.7 44.7,45.7 36.2,51.2 34.3,53.5 23.8,51.1 23.8,53.5 17.5,53.5 17.5,48.5 17,43 3,41', 9,-27), null,
      arm([78,55],'76,50 81,48 83,45 86,44 88,41 90,36 97,21 99,24 93,42 91,46 91,49 87,53 84,58 78,60 75,58', -16,30)),
    jk2: blade('43,27 61,21 75,25 81,45 75,66 41,69 41,52',
      arm([32,49],'0,7 29,6 31,17 27,25 27,32 22,34 22,41 28,44 33,46 35,49 31,54 27,52 23,49 26,61 23,63 19,49 17,47 16,43 19,41 16,32 8,31 0,24', -20,32))
  };

  function bow(body, wood, rear, notch, top, bottom, point, supportHand, oldInk) {
    return {body, main:arm(supportHand,wood,0,0), rear, notch, top, bottom, point, oldInk};
  }
  rigs['4c'] = bow('43,21 59,14 80,18 83,36 75,53 78,68 47,68 40,52',
    '9,0 32,0 32,8 22,19 17,27 16,33 20,36 28,37 43,37 45,40 41,45 25,44 17,43 17,54 23,63 28,69 28,77 20,77 21,69 12,59 9,49 9,36 8,31',
    support([85,35],[61,37],'57,33 61,32 66,32 72,31 82,29 88,31 90,34 88,38 82,40 72,40 63,41 58,40'),
    [60,35],[28,3],[24,73],[1,34],[14,38],
    ['29,4 54.5,35 25,74','1,34.5 60,35']);
  rigs['9c'] = bow('43,25 58,18 72,23 83,34 83,47 79,72 42,75 36,58',
    '6,0 32,0 32,7 22,18 17,25 16,32 17,34 28,35 40,35 42,39 37,44 27,43 17,41 16,48 19,60 27,70 27,78 18,77 21,71 12,59 8,49 9,32 9,25',
    support([79,37],[61,35],'57,32 62,30 69,31 76,30 81,32 84,35 83,38 78,41 70,40 64,39 60,40 57,38'),
    [59,33],[28,2],[24,75],[1,33],[14,37],
    ['29,4 51,33 24.5,75','1,33.1 60,33.1']);
  rigs['9s'] = bow('44,17 60,8 77,15 85,31 88,55 79,73 38,75 34,49',
    '8,0 38,0 34,10 24,17 16,23 16,27 20,29 30,29 43,29 44,33 40,38 28,38 17,36 16,42 19,51 27,59 27,69 18,71 20,64 15,56 10,46 8,37',
    support([84,27],[62,29],'58,26 66,24 70,24 80,22 87,22 90,26 89,30 83,33 74,32 66,32 61,32 58,30'),
    [61,28],[30,2],[21,68],[1,28],[14,33],
    ['31.5,4 61,28 22.7,63.5','1,27.9 61,28']);
  rigs['4s'] = bow('44,21 49,13 68,12 79,21 85,34 78,56 43,61 41,44',
    '0,16 14,15 22,8 26,9 26,14 15,18 34,17 52,17 53,20 46,24 41,26 42,30 39,34 36,34 34,26 27,34 24,36 21,34 11,28 8,23 0,25',
    support([80,30],[54,25],'50,21 57,21 63,22 68,25 76,25 82,24 84,29 82,33 76,35 69,32 59,29 53,29 50,27'),
    [49,18.1],[23.1,11.1],[26.2,33.4],[1.8,19.4],[37,25],
    ['23.1,11.1 49,18.1 26.2,33.4','1.8,19.4 49,18.1']);

  // Shoulder, elbow and wrist are marked on the print. The palm and steel move
  // together around the wrist; a weapon's axis is independent of the forearm.
  const armJoints = (shoulder,elbow,wrist) => ({shoulder,elbow,wrist});
  const salute = (arm,hand,raised,turn,held,other=null) => ({arm,hand,raised,turn,held,other});
  const salutes = {
    '2c':salute(armJoints([44,36],[37,50],[27,53]),[22,55],[9,37],46,
      '0,22 28,46 28,53 32,60 20,66 0,54'),
    '3c':salute(armJoints([56,27],[72,25],[65,13]),[62,9],[47,-5],-8,
      '35,0 100,0 100,16 72,13 66,17 57,14 54,10 38,14'),
    '4c':salute(armJoints([52,38],[35,41],[19,39]),[14,38],[18,-2],84,
      '0,0 34,0 34,17 20,29 21,45 29,62 34,81 0,81'),
    '5c':salute(armJoints([33,37],[21,45],[12,35]),[12,30],[13,3],54,
      '0,0 40,0 38,18 21,29 17,36 12,39 3,48 0,46'),
    '6c':salute(armJoints([49,36],[42,51],[37,46]),[34,42],[23,11],38,
      '0,17 40,34 42,42 100,56 100,65 40,47 32,48 0,38',
      armJoints([78,33],[88,42],[82,51])),
    '7c':salute(armJoints([34,31],[28,42],[23,47]),[19,51],[3,23],123,
      '0,57 17,45 24,44 26,49 20,57 0,71'),
    '8c':salute(armJoints([45,31],[48,44],[40,46]),[36,46],[23,13],83,
      '0,15 34,18 31,35 38,39 42,40 44,45 59,51 62,49 69,51 70,57 83,62 81,69 66,62 59,64 54,61 53,56 41,51 34,53 25,48 23,54 0,55',
      armJoints([76,25],[76,39],[67,51])),
    '9c':salute(armJoints([48,37],[33,38],[19,37]),[14,37],[24,1],83,
      '0,0 35,0 34,14 21,28 21,44 33,72 30,81 0,81'),
    tc:salute(armJoints([48,30],[43,47],[41,44]),[38,44],[22,8],42,
      '0,30 29,32 35,38 41,39 43,43 100,57 100,65 42,49 33,49 23,45 0,45',
      armJoints([78,30],[85,43],[84,52])),
    jc:salute(armJoints([56,30],[46,41],[37,43]),[34.2,44.7],[42,-2],37,
      '0,24 15,26 13,36 23,40 30,37 35,36 36,48 33,55 0,49'),
    qc:salute(armJoints([54,33],[39,35],[24,33]),[20,33],[24,-1],71),
    kc:salute(armJoints([47,35],[33,34],[23,26]),[20,23],[40,-3],65,
      '0,0 49,0 48,22 28,23 25,30 19,30 10,42 0,41'),
    ac:salute(armJoints([55,32],[48,46],[46,43]),[46.4,40.7],[30,12],29,
      '0,7 28,10 37,30 45,35 48,37 51,40 100,62 100,70 47,46 41,47 34,38 24,36 0,35',
      armJoints([72,31],[78,44],[77,53])),
    '2s':salute(armJoints([44,28],[38,42],[31,44]),[27,46],[9,5],74,
      '0,53 23,42 31,39 33,47 28,54 0,64'),
    '3s':salute(armJoints([43,27],[35,44],[28,50]),[24,52],[19,0],-38,
      '0,14 17,25 25,44 30,44 29,51 33,60 23,64 12,56 0,38'),
    '4s':salute(armJoints([55,28],[42,36],[39,28]),[37,25],[38,-2],8,
      '0,7 55,7 55,22 43,26 41,29 34,29 27,38 0,31'),
    '5s':salute(armJoints([42,27],[27,40],[17,31]),[14,27],[36,-2],65,
      '0,0 42,0 42,16 24,23 21,31 14,34 5,38 0,37'),
    '6s':salute(armJoints([44,31],[21,41],[24,32]),[27.3,29.2],[21,8],7,
      '3,0 25,0 28,23 32,26 31,34 76,100 64,100 27,38 18,34 18,23',
      armJoints([67,30],[72,40],[48,49])),
    '7s':salute(armJoints([59,33],[44,39],[39,34]),[36.4,33],[33,0],21,
      '0,24 31,28 30,23 40,22 40,39 34,45 28,42 0,35'),
    '8s':salute(armJoints([39,28],[35,40],[31,45]),[25.2,45.2],[18,2],70,
      '20,38 29,38 33,43 36,47 37,53 31,56 23,53'),
    '9s':salute(armJoints([51,32],[36,34],[19,33]),[14,33],[33,-1],82,
      '0,0 41,0 35,15 22,25 20,40 32,64 29,74 0,74'),
    ts:salute(armJoints([47,25],[34,41],[34,35]),[35,33],[23,11],18,
      '0,0 39,0 37,21 35,27 41,29 42,36 99,67 99,74 37,40 30,41 27,34 18,27 0,42',
      armJoints([75,24],[84,37],[71,49])),
    js:salute(armJoints([65,30],[71,40],[61,44]),[57,46],[69,-4],-33,
      '0,5 9,7 53,37 59,41 62,42 64,47 61,50 71,55 68,60 54,51 0,15'),
    qs:salute(armJoints([49,32],[36,44],[22,41]),[18,40],[19,0],76),
    ks:salute(armJoints([45,28],[43,40],[48,45]),[52.5,49],[28,10],32,
      '0,26 47,39 56,39 60,47 73,55 68,63 51,54 42,60 38,54 39,50 0,41',
      armJoints([68,26],[66,40],[58,47])),
    as:salute(armJoints([43,28],[36,46],[36,39]),[33,37],[19,9],23,
      '0,6 32,6 31,26 38,30 40,39 85,53 84,62 37,45 30,44 25,39 17,48 0,45',
      armJoints([76,28],[73,40],[66,49])),
    jk1:salute(armJoints([69,42],[77,54.6],[84,51.6]),[87.5,49.3],[76,-3],-58,
      '80,40 90,35 97,17 100,18 100,34 93,48 90,54 84,55 81,50'),
    jk2:salute(armJoints([44,37],[31,50],[23,45]),[20,45],[16,0],74,
      '0,2 33,2 32,28 23,35 24,40 26,45 26,52 29,63 22,66 16,49 12,29 0,25')
  };
  // Milliseconds after the strike ends. Both the vocal accents and the actor use this clock.
  const chantBeats = [960,1490];
  const mouths = {
    '2c':[24,38],'3c':[32,30],'4c':[48,34],'5c':[32,29],'6c':[40,32],'7c':[27,26],'8c':[34,21],
    '9c':[50,30],tc:[38,25],jc:[60,23],qc:[50,24],kc:[52,31],ac:[50,24],
    '2s':[29,20],'3s':[40,20],'4s':[52,19],'5s':[51,19],'6s':[41,20],'7s':[56,25],'8s':[35,19],
    '9s':[53,27],ts:[49,18],js:[41,22],qs:[43,22],ks:[47,16],as:[42,22],jk1:[47,28],jk2:[41,24]
  };

  // The visible head is a separate plane during a salute. Trace the jaw and
  // the collar as well as the profile so a far cuff can pass behind a cheek.
  const saluteHeads={
    '2c':'9,7 31,0 66,0 66,8 52,19 51,32 48,38 44,40 37,40 34,43 24,44 15,43 15,32 11,26',
    '3c':'20,10 33,7 49,8 53,14 52,23 48,30 45,34 41,34.7 37,32 33,34.5 23,34.5 20,24',
    '4c':'44.4,20.9 49,15 58,12.6 75,8 76,19 69,25 65,33 62,33.5 58.9,33.4 57.6,34.7 55.4,36.3 52.4,37.1 49.6,37.1 48.5,36.5 48,34.7 46.5,34.4 46.5,33.3 44.7,32.3 43,31.5 43.4,24.6',
    '5c':'22,13 35,12 51,17 54,30 47,37 43,39.5 40.4,41 36.6,42 34,44.4 31,43.3 28.5,43.6 26.5,42.6 26.5,40.4 25.6,37.4 24.3,37.3 24.8,35.6 22.3,34.9 25.2,32.9 22.4,32.4 25,30.5 21.7,30 24.5,28.2 21,27.9 22,24',
    '6c':'33,16 38,10 52,10 58,20 55,28.5 49.6,29 46.2,34.8 42.7,33.5 38.6,34.5 35.4,32 33.5,27.5',
    '7c':'6,10 17,0 29,0 35,8 43,10 41,23 37.2,28 35.4,31.2 31,30.2 27.4,33 22.7,32.2 18.6,29.3 15.8,27.3 7,26',
    '8c':'29,11 34,5 50,4 55,11 54,24 48,31 48.7,34 43.1,37.3 39.6,40.3 37.6,38.3 34,40 32,35 31.5,29 29.8,25',
    '9c':'43,16 61,16 66,23 64,29 61.2,31 58.1,32 56.5,33 55.5,34.4 53,35.2 50.1,35.1 48.9,34.4 47.8,33 47.7,31.7 45.9,31.3 44.6,30.1 44.4,27.4',
    tc:'27,4 52,0 68,0 69,10 65,16 66,21 62.2,24.8 58.7,28 55,27.4 52.6,30.6 49.7,30 46.3,32.7 43,30.2 38.9,31 37,27.8 36.8,22 39.7,18.2 28,18',
    jc:'47,4 68,2 80,6 83,16 80,23 75.6,25.1 72.6,26.5 69.5,24.5 67.7,22.6 65.4,25.3 59.6,27.2 57.5,24.8 56.1,21.6 50.3,20.5',
    qc:'48,1 69,1 75,7 70,15 71.6,21.6 66.9,24.2 64.8,27.5 61.3,27.6 57.9,24.5 55.9,22.5 54.3,25.2 49.4,25.6 47,22 48,15',
    kc:'43,15 67,13 72,19 67,27 65.4,30.4 60.9,32.7 59.8,35.2 56.8,33.9 53.3,36.7 50.6,35.2 47.5,36.2 47.4,32.9 45.6,31.7',
    ac:'45,13 49,9 58,8 62,15 60.5,22 58,25.3 55,24.8 52.4,27 49.6,28.3 46.9,25.2',
    '2s':'20,3 33,-1 52,-1 54,11 47.7,22.6 45.3,27 41.6,27 37.8,25.8 36,22.5 33.7,24.5 28.6,25.6 24.8,21.5 22.4,16',
    '3s':'30,6 38,0 55,0 59,7 59,18 53.2,21.8 49.5,24 45.8,24.5 43.7,23.4 40.3,25.4 36,24.6 33.7,21.6 32,16',
    '4s':'46,6 52,0 68,0 74,6 73.2,15 70,19.6 66.5,20.6 63.4,20.8 61.6,19.7 59.2,19.2 55.6,18.4 53.5,17.5 52.2,16.7 46.4,15',
    '5s':'44,10 49,4 61,4 68,9 69,17 65.5,21.6 62.1,23.7 56.8,24 51.9,26.3 47,25.2 45.8,21.3',
    '6s':'34,9 49,4 66,3 67,12 60.8,18.7 63,22.1 56.7,22.6 52,21.2 48.9,22.8 43.7,23.6 39.3,23.1 37,21.1 35,16',
    '7s':'46,16 57,10 70,9 74,14 73,22 67.3,24.5 66,27.7 63.8,26.6 61.2,29 56.4,30.6 53,29.4 53.6,25.3 47,24.8',
    '8s':'29,9 34,2 47,1 53,8 55,17 53,22 47.7,26.1 44.9,25.4 41.5,21.3 38.5,22.8 33.4,24.1 30.5,21.8 29.7,16.8',
    '9s':'44,14 56,8 68,6 70,15 65.7,23.9 62.3,25.2 59.4,24.9 57.4,25.6 55.6,26.2 53.3,26.5 51.8,26.1 50.4,25.2 48.1,22.7',
    ts:'42,7 46,1 59,-1 64,5 65.5,13 67.3,17.6 65,20.4 59.8,23.4 55.2,24.7 51.8,23.3 47.5,19.6 44.6,14.4',
    js:'29,9 42,4 60,5 60,14 59.4,19.4 56,23.1 51.9,24.7 48.5,23 44.5,25.4 38.3,25.9 35.9,23.3 34.9,19.1 29.4,17.7',
    qs:'37.6,13.7 44.5,8.7 52.5,8.4 57.5,14 58.6,21.7 55.2,24.7 51.6,26.7 48.5,24.8 46.7,23.6 42.9,25 39.5,23 39.2,19.2',
    ks:'42,7 43.4,1 61,0 62,7 60.2,15.5 58,20.3 53.9,22.8 49.8,22.4 47.3,24.3 42.4,23.5 40.4,21.4 42,16.4',
    as:'36,9 40,3 51,3 56,9 55.5,17 53,19.3 48.3,22 43.1,24.8 39.4,20.9 37.4,16',
    jk1:'42,18 51,14 60,17 61.8,24 62.3,29 59.2,31 54.8,31.7 53.1,30.4 50.6,32.1 46.2,32.8 43.4,30.5 41.8,26.4',
    jk2:'37,16 40,12 49,11 55,12.8 57,18 56.5,24.5 53.7,27.4 49.5,29.2 45.2,28.5 42.4,30.2 38,30 36.5,27.5'
  };

  // Negative space exposed by a fully raised limb, outside the remaining coat or armour.
  const clearSaluteInk = {
    jk1:'67.5,40.2 73.7,39.5 75,40.5 100,40.5 100,67 79.6,67 79.6,60 74.2,58.4 67.3,55.7 64.8,54.4 66.6,50.4 68.1,46.1',
    '3c':'59.7,11 85,11 85,34 78.5,31.2 73.1,29.9 68.4,28.4 65.5,27.2 62.2,27.6 59.8,28.6 60.6,24.6',
    '2c':'0,39 17,40 28,44 32,50 32,59 24,67 0,67',
    '4c':'0,28 39,28 43,34 41,39 40,50 0,50',
    '5c':'0,0 27,0 29,16 25,22 28,26 23,33 27,42 34,47 33,52 0,52',
    '6c':'0,24 35,24 38,38 41,42 40,55 30,59 0,57 | 84,40 93,32 100,32 100,69 77,66 76,55',
    kc:'0,14 41,14 45,26 40,34 33,41 8,40 0,45',
    '2s':'0,34 33,34 37,41 32,48 14,57 0,63',
    '3s':'0,25 31,25 32,33 27,42 31,48 24,56 17,61 0,60',
    '4s':'0,10 44,10 45,19 48,24 41,27 37,34 0,33',
    '5s':'0,9 35,9 39,23 34,33 39,40 40,47 0,48',
    '6s':'0,1 25,1 30,21 30,31 29,41 34,45 29,50 0,52',
    ts:'0,2 33,2 39,19 35,32 36,40 43,44 40,50 0,51',
    as:'0,10 34,10 37,23 33,34 33,45 38,50 34,54 0,52',
    '9s':'0,25 42,25 46,31 44,42 41,48 0,48',
    jk2:'0,12 35,12 36,26 36,34 41,40 45,49 40,56 32,63 12,65 0,61'
  };

  // Under an overlapping weapon, a sleeve or cloak still has a continuous
  // outline. Keep that piece with the body in every pose, including the fall.
  // Offsets select an adjacent, exposed part of the same engraved material.
  const exposedCloth = {
    ts: {
      area:'M35.5 35L41 34.6L76 56.7L92.6 66L93 71.8L78.2 64.7L66.1 56.7L34 37.6Z',
      edge:'M34 33L47 28H67L77 42L74.5 48.6Q79.4 51.3 81.7 55.4L84.2 61L86 65.4L83.4 65.2L87.9 73H39Z',
      donors:[['M36 35L41 35L70.5 51L70 55L61 51Z',49,36,10,6],
        ['M66 51.8L89.1 65.1L92 70.4L67 57Z',71,57.2,7,6]]
    },
    tc: {
      area:'M73 26H100V72H76L74 61Z',
      edge:'M74 28Q87 30 90 37Q93 39 93.5 43.5L91 42Q95 46.5 92.2 45.9L97.9 54.9L93.6 53.9L95.7 59.7L94.6 59.1L98.6 68L100 75H73Z',
      donors:[['M76 33Q84 32 88 35Q92 37 92.5 41L89.4 49.8L90 55.2L100 58.6V62.8L79.2 59.9Q75 54.8 79.8 49.2Z',46,58,22,13]]
    },
    '6c': {
      area:'M72 29H100V72H72Z',
      edge:'M71 27Q80 29.3 86.2 34.8L81.3 34L82.7 37.8L78.4 35.5L80.6 42.4L77.6 39.9L79.1 44.5L76.4 41.8L77.8 48.4L76 48L75.4 49.8Q75.8 53.7 80.3 56.4L84.2 61.2L89.9 69.8L84.1 65.3L88.7 73L83.1 68.2L83.6 73H70Z',
      donors:[['M73 35H83V51.2L78.8 52.2L82.6 57L88.6 65.1L83.2 64.7L74 58Z',56,58,14,13]]
    },
    '9c': {
      area:'M0 29H41L49 35L52 43L47 65H0Z',
      edge:'M52 31L47 34.2L44.1 36.3Q39.5 39 36.7 43.9Q32.7 48.8 27 54L25 67H54Z',
      donors:[['M33.4 35H49.1Q48 40 45.5 44.8L42.8 45.9L37 45.5L34.4 44.7Z',33,47,9,9]]
    },
    as: {
      area:'M0 8H34L36 24L43 32L47 35L56 40L66 25L78 24L83 44L84 60L71 62L53 51L40 44L32 49H0Z',
      edge:'M39.4 22Q37.5 25.4 36.1 28.6L35.5 32Q37.3 33.1 39.4 32.7Q43.1 31.7 45 30.4Q46.7 34.7 46.7 39.4L44.6 44Q40 45.3 35.2 48.2L31.4 52L29 68H100V20Z',
      donors:[['M32.7 30L46 32L49 40L75 49L83 54.5L83 60.4L71.4 58.7L43 45.8L33 45Z',46,49,13,14],
        ['M70.7 38.8Q75 35 78.8 39L76.3 49.5L72.4 54.4L67.6 55.4L66.6 50.5Z',77,43,7,13]]
    }
  };
  const looseInk = {
    '2c':'M0 25L8 32L15 42L19 47.5L24.1 48.1L31.1 46.3L31.4 50.3L27.6 53.8L32 56.3L31.9 59L26.2 64.4L0 67Z',
    '3c':'M34 0H100V26L78 28L76.1 27L74.2 26L73.8 23.4L71 22L68 21.4L63.8 20.5L60.6 17.2L53 14.4L50 8L34 9Z',
    '6c':'M0 21H24L32.4 35.7L34 39L30 43L32.8 46.2L36.4 49.7L36.3 53.8L31.7 54H0Z',
    kc:'M0 0H39L36.5 16.4L33.4 24.7L31.4 29L27.7 28.5L25.5 32.4L26.8 35.6L24.8 38.9L19 43H0Z',
    '2s':'M0 38H30L35 38L33 41L37 41Q36 44 32.8 46.5L31 47.5L34 48.2L31 49.7Q26.5 51.3 23 54L19.2 58.1L15 60.9L0 66Z',
    '5s':'M0 0H41V19L36.2 24L31 27L29 29.9L26.5 31L28.2 34.2L29 38.2Q30 40.9 34.1 41.1L34.2 44L25 48H0Z',
    '5c':'M0 0H28.8L29 16.9L26.4 21.5L25 26.7L23.1 28.2L24.1 30.6L22.8 33.1L24.8 36L27.5 38.5L24.8 40.3L23.4 43.6L24.8 46.1L27 47.9L23.9 50H0Z',
    '4s':'M0 2H44V13.6L48 15.1L46.9 17.4L50.4 20L49.1 22.9L43.6 25.9Q39.7 27.8 38.4 31.4L39.8 34.7L36.6 36.6H0Z',
    ts:'M0 0H33L38 21L39.2 26.5L37 30.2L35.1 33.7L36 39.5L34.2 42Q33.4 45 31 47H0Z M75 34L78 31.6L79.5 29.6L85 28L100 29V56L84 54Q80 49 75.2 47.5L73.9 44L75.2 40Z',
    jk1:'M0 33.4H33.6L35.4 39.7L38.3 39.4L40.4 38.3L42.5 38.2L44.7 40.1L46.9 42Q45.2 44 45.9 46.7L47.7 50.7L49.2 54.4Q43 56.6 37.6 57.4H0Z M78.8 21H100V57L91.8 58L85.2 55.8L80.4 54.8L78 53.4L79.5 50.9L77 49.2Z',
    jk2:'M0 0H33L31.5 26.8L25.8 34.8L26.6 42L30.7 45.7L30.8 49.2Q32.4 52.3 35.4 53L33.2 56L28 56.7L27 61.6L24 64.2L0 65Z'
  };

  function garmentPatch(source,id) {
    const cloth=exposedCloth[id],clear=looseInk[id];
    if (!cloth && !clear) return null;
    const w=source.width,h=source.height,ink=canvas(w,h),mask=canvas(w,h);
    const m=mask.getContext('2d');m.scale(w/100,h/100);
    if (clear) m.fill(new Path2D(clear));
    if (cloth) {
      const region=new Path2D(cloth.area);
      m.fill(region);
      const c=ink.getContext('2d');c.scale(w/100,h/100);
      c.clip(region);c.clip(new Path2D(cloth.edge));c.drawImage(source,0,0,100,100);
      for (const [shape,x,y,width,height] of cloth.donors) {
        // Reflect a swatch at its edges so the replacement keeps the scale
        // of the artist's hatching and the alpha of the original silhouette.
        const swatch=canvas(Math.ceil(w*width/100),Math.ceil(h*height/100));
        swatch.getContext('2d').drawImage(source,w*x/100,h*y/100,w*width/100,h*height/100,0,0,swatch.width,swatch.height);
        const tile=canvas(swatch.width*2,swatch.height*2),tileBrush=tile.getContext('2d');
        for(const sx of [1,-1]) for(const sy of [1,-1]) {
          tileBrush.setTransform(sx,0,0,sy,sx<0 ? tile.width : 0,sy<0 ? tile.height : 0);
          tileBrush.drawImage(swatch,0,0);
        }
        const pattern=c.createPattern(tile,'repeat');
        pattern.setTransform(new DOMMatrix().scale(width/swatch.width,height/swatch.height));
        const fragment=canvas(w,h),f=fragment.getContext('2d');f.scale(w/100,h/100);
        f.fillStyle=pattern;f.fillRect(0,0,100,100);
        f.globalCompositeOperation='destination-in';
        const outline=canvas(w,h),o=outline.getContext('2d');o.scale(w/100,h/100);o.fill(new Path2D(shape));
        f.filter='blur('+h*.008+'px)';f.drawImage(outline,0,0,100,100);
        c.save();c.globalCompositeOperation='source-atop';c.drawImage(fragment,0,0,100,100);c.restore();
      }
    }
    return function apply(body) {
      const ctx=body.getContext('2d');ctx.save();ctx.globalCompositeOperation='destination-out';
      ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';ctx.drawImage(ink,0,0);ctx.restore();
    };
  }

  function canvas(width,height) {
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    return result;
  }
  function points(outline) {
    return outline.trim().split(/\s+/).map(pair => pair.split(',').map(Number));
  }
  function path(context, outline) {
    for (const [i,[x,y]] of points(outline).entries()) {
      if (i === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    }
  }
  function matte(width,height,outline) {
    const result = canvas(width,height);
    const c = result.getContext('2d',{willReadFrequently:true});
    c.scale(width/100,height/100);
    for (const polygon of outline.split('|')) {
      c.beginPath();
      path(c,polygon);
      c.closePath();
      c.fill();
    }
    return result;
  }
  function layer(source,mask,exclude) {
    const result = canvas(source.width, source.height);
    const c = result.getContext('2d');
    c.drawImage(source,0,0);
    c.globalCompositeOperation='destination-in';
    c.drawImage(mask,0,0);
    if (exclude) {
      c.globalCompositeOperation='destination-out';
      c.drawImage(exclude,0,0);
    }
    return result;
  }

  // Follow disconnected engraved edges to their owning limb. This keeps
  // detached curls, blade tips and thin ink highlights attached to the weapon.
  function finishOutlines(src, bitmaps) {
    const w=src.width, h=src.height, n=w*h;
    const source=src.getContext('2d').getImageData(0,0,w,h).data;
    const masks=bitmaps.map(m=>m.getContext('2d').getImageData(0,0,w,h));
    const owner=new Uint8Array(n), open=new Uint8Array(n), visited=new Uint8Array(n);
    for (let i=0;i<n;i++) {
      const a=i*4+3;
      if (source[a]<=12) continue;
      for (let j=0;j<masks.length;j++) {
        if (masks[j].data[a]>70) { owner[i]=j+1; break; }
      }
      if (!owner[i]) open[i]=1;
    }
    const queue=new Int32Array(n), dirs=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
    let largest=null;
    const fragments=[];
    for (let i=0;i<n;i++) {
      if (!open[i] || visited[i]) continue;
      visited[i]=1;
      queue[0]=i;
      let tail=1;
      const edges=new Uint32Array(masks.length+1);
      for (let k=0;k<tail;k++) {
        for (const d of dirs) {
          const near=queue[k]+d;
          if (owner[near]) edges[owner[near]]++;
          if (!open[near] || visited[near]) continue;
          visited[near]=1;
          queue[tail++]=near;
        }
      }
      const piece={pixels:queue.slice(0,tail),edges};
      if (!largest || tail>largest.pixels.length) {
        if (largest) fragments.push(largest);
        largest=piece;
      } else fragments.push(piece);
    }
    for (const {pixels,edges} of fragments) {
      // A long pole can cut the silhouette in two. A helmet, coat or boot
      // stays on the body even if the shaft completely crosses its outline.
      if (pixels.length>n*.009) continue;
      let best=0;
      for (let j=1;j<edges.length;j++) if (edges[j]>edges[best]) best=j;
      if (!best) continue;
      const dest=masks[best-1].data;
      for (const p of pixels) dest[p*4+3]=255;
    }
    bitmaps.forEach((m,i)=>m.getContext('2d').putImageData(masks[i],0,0));
  }

  // Restore the coat or breastplate underneath an exposed grip using the
  // neighbouring engraving. A traced torso boundary preserves the silhouette.
  function underneath(source,mask,hull,insideHull=false) {
    const w=source.width, h=source.height;
    const result=canvas(w,h), c=result.getContext('2d',{willReadFrequently:true});
    c.drawImage(source,0,0);
    const pixels=c.getImageData(0,0,w,h), rgba=pixels.data;
    const ink=rgba.slice();
    const cut=mask.getContext('2d').getImageData(0,0,w,h).data;
    const torso=hull.getContext('2d').getImageData(0,0,w,h).data;
    const radius=Math.ceil(Math.min(w,h)*.17);
    // Stop sampling at the contour. Thus a drawn weapon cannot leave an
    // afterimage in the negative space between the arm and the torso.
    const rays=Array.from({length:12},(_,i)=>{
      const rad=i*Math.PI/6, offsets=[];
      for (let d=1;d<=radius;d+=2) offsets.push(Math.round(Math.sin(rad)*d)*w+Math.round(Math.cos(rad)*d));
      return offsets;
    });
    for (let p=0;p<w*h;p++) {
      const at=4*p, alpha=at+3;
      if (!cut[alpha]) continue;
      rgba[alpha]=ink[alpha]*(1-cut[alpha]/255);
      if (insideHull && torso[alpha]<80) continue;
      if (ink[alpha]<90) continue;
      let r=0,g=0,b=0,sum=0,seen=0,hits=0;
      for (let dir=0;dir<rays.length;dir++) {
        const ray=rays[dir];
        for (let k=0;k<ray.length;k++) {
          const q=4*(p+ray[k]);
          if (!(ink[q+3]>65)) break;
          if (cut[q+3]>32 || ink[q+3]<145) continue;
          const weight=1/(2+k);
          r+=ink[q]*weight;g+=ink[q+1]*weight;b+=ink[q+2]*weight;
          sum+=weight;
          seen|=1<<dir;
          hits++;
          break;
        }
      }
      if (!(seen & (seen>>6)) && !(torso[alpha]>112 && hits>=5)) continue;
      const strength=cut[alpha]/255;
      const x=p%w, y=Math.floor(p/w);
      const etch=(Math.sin((x+y*.48)*1.7)+Math.sin((x*.41-y)*1.2))*2;
      rgba[at]=ink[at]*(1-strength)+(r/sum+etch)*strength;
      rgba[at+1]=ink[at+1]*(1-strength)+(g/sum+etch)*strength;
      rgba[at+2]=ink[at+2]*(1-strength)+(b/sum+etch)*strength;
      rgba[alpha]=ink[alpha];
    }
    c.putImageData(pixels,0,0);
    return result;
  }

  const cache = new Map();
  function prepare(img,id) {
    const key=id+'@'+img.naturalWidth;
    if (cache.has(key)) return cache.get(key);
    const rig=rigs[id];
    const scale=Math.min(1,380/Math.max(img.naturalWidth,img.naturalHeight));
    const w=Math.max(1,Math.round(img.naturalWidth*scale));
    const h=Math.max(1,Math.round(img.naturalHeight*scale));
    let src=canvas(w,h);
    src.getContext('2d').drawImage(img,0,0,w,h);
    function remember(parts) {
      cache.set(key,parts);
      if (cache.size>8) cache.delete(cache.keys().next().value);
      return parts;
    }
    if (id==='qc' || id==='qs') return remember({id,rig,w,h,...QueenPrints.prepare(id,src,canvas)});
    const portrait=src;
    const body=matte(w,h,rig.body);
    if (rig.oldInk) {
      // Remove the original static string and shaft. The new bowstring is
      // drawn between three moving anchors after the limbs have been posed.
      const [x,y]=rig.point;
      const crossbow=id==='4s';
      const erased=crossbow ? canvas(w,h) : matte(w,h,`${x-1},${y} ${x+8},${y-3} ${x+9},${y+2.6}`);
      const ec=erased.getContext('2d');
      // matte() leaves its coordinate transform in place.
      if (crossbow) ec.scale(w/100,h/100);
      ec.lineJoin='round';
      ec.lineCap='round';
      rig.oldInk.forEach((line,i)=>{
        if (crossbow && i===1) return;
        ec.lineWidth=crossbow ? .94 : i===0 ? 3.3 : 2.6;
        ec.beginPath();
        path(ec,line);
        ec.stroke();
      });
      const limbs=matte(w,h,rig.rear.outline+' | '+rig.main.outline+' | '+rig.body);
      if (crossbow) {
        // The stock stays solid underneath the bolt. Only clear the string
        // between the limbs and the rail where it runs across open air.
        ec.save();ec.globalCompositeOperation='destination-out';
        ec.fill(new Path2D('M0 19.2L47.6 16.6L54 18.6L54 23.2L32 23.7L6 23.1Z'));ec.restore();
      }
      src=underneath(src,erased,limbs);
      if (id!=='4s') {
        // The loose arrow is drawn from the moving nock. Clear the whole
        // printed arrowhead in the open air in front of the stave.
        const clean=src.getContext('2d');
        clean.clearRect(0,h*(y-3.3)/100,w*.089,h*.064);
      }
    }
    const masks=canvas(w,h), mc=masks.getContext('2d');
    const parts={id,rig,w,h};
    if (rig.rear || rig.other) parts.portrait=portrait;
    const names=['main','second','other','rear'].filter(name=>rig[name]);
    const bits=names.map(name=>matte(w,h,rig[name].outline || rig[name]));
    // The Chain Keeper holds one continuous chain in two hands. Separate its
    // free weight and erase both printed spans before posing the gripping arm.
    let clearOutside;
    if (id==='8s') {
      clearOutside=matte(w,h,'0,39 23.4,39 24.4,42.4 24.4,45 23.5,48 24.1,50.3 22,54 17,61 17,65.3 20.2,66.3 22.6,69.4 24,73 25.6,74.2 25.7,76.8 23.2,78 21.3,84 21,87 0,88');
      const weight=matte(w,h,'0,66 9.8,66 10.6,64.6 13.7,64.5 14.7,66 21.9,66 22,71.5 25.3,73.7 25.3,76.3 21.6,78.4 22.3,85 15.4,84.8 13.9,88 10.7,87.6 9.8,84.4 2.4,85 2.2,79.2 0,78');
      parts.weight=layer(src,weight);
      const belt=matte(w,h,'34.1,47.1 38,47.2 42,48.8 47,48.6 51,49.5 55.5,49.2 61,49 67.7,47.8 68.9,48.6 67.1,52.7 61,54.6 53.4,55.5 47.4,55.2 40,54.4 34.2,51.4');
      mc.drawImage(clearOutside,0,0);
      mc.drawImage(belt,0,0);
    }
    finishOutlines(src,bits);
    for (const [i,name] of names.entries()) {
      const bit=bits[i];
      parts[name]=layer(src,bit,masks);
      mc.drawImage(bit,0,0);
    }
    if (id==='js') {
      // The two curved blades occlude each other and the doublet in the
      // print. Redraw the hidden steel all the way to each moving hilt.
      const sabres=[
        [parts.main,'M50.6 42.7L54.9 40.5L60 40.5L68 36.4L76 37.5V48H62L70.8 54.3V59L52 50Z',
          'M4.6 10.7Q18.5 26 53.4 42.3L51.3 44.9Q12 23.1 4.6 10.7Z','M5.9 12.6Q21.2 28.2 51.8 43.7'],
        [parts.second,'M18.9 38.4L25 34.4L36 39L42 40.3L46.4 42.6L44 48.6L36.5 50.5L32 54.6L28.1 54.1L34 48.2L22.1 46.4Z',
          'M98.7 8.8Q87.6 25.4 42.4 46.2L40.9 44Q77.7 26.7 98.7 8.8Z','M97.2 10.9Q81.3 28.5 42.1 45.2']
      ];
      for (const [cut,hand,edge,ridge] of sabres) {
        const c=cut.getContext('2d');c.save();c.scale(w/100,h/100);
        c.globalCompositeOperation='destination-in';c.fill(new Path2D(hand));
        c.globalCompositeOperation='destination-over';c.fillStyle='#d9cbb2';c.strokeStyle='#302721';c.lineWidth=.35;
        const steel=new Path2D(edge);c.stroke(steel);c.fill(steel);
        c.globalCompositeOperation='source-over';c.strokeStyle='#756a59';c.lineWidth=.22;c.stroke(new Path2D(ridge));c.restore();
      }
    }
    if (id==='jk1') parts.throwing=BellJester.prepare(parts.main,portrait,canvas);
    parts.body=underneath(src,masks,body,true);
    parts.restoreCloth=garmentPatch(portrait,id);
    parts.restoreCloth?.(parts.body);
    // Keep the underpainting inside the stationary silhouette. The pale print
    // edge around a chain or maul must travel with it, too.
    const exposed = id==='8s' ? '0,32 28,32 30,34 30.6,36 33.6,38.2 36.6,39.1 39.7,37.8 41.1,37 43.5,40.3 45.1,43.5 44.3,48.2 42.5,51.8 38,54.8 34.1,58 31.3,62.1 29.3,67 27.6,72.5 25.8,77 24.8,81.5 23.5,85.4 22,88 0,88' :
      id==='8c' ? '0,18 29,18 30.5,32 33,37.8 36.4,40 41,41.4 42.8,43.4 45,47 44.7,51.4 42.4,53.3 38.5,54 34.5,56 31.5,58.3 0,58.3' : null;
    if (exposed) {
      const clean=parts.body.getContext('2d');
      clean.globalCompositeOperation='destination-out';
      clean.drawImage(matte(w,h,exposed),0,0);
      clean.globalCompositeOperation='source-over';
    }
    return remember(parts);
  }
  const inRange=(x,min,max)=>Math.max(min,Math.min(x,max));
  function blend(t) {
    const x=inRange(t,0,1);
    return x*x*(3-2*x);
  }
  const amount=(t,keys)=>StagePhysics.curve(keys,t);
  const windKeys=[[0,0],[.13,.22],[.41,1],[.48,1],[.64,0],[1,0]];
  const strikeKeys=[[0,0],[.48,0],[.645,1],[.70,.96],[.84,.23],[.95,0],[1,0]];
  const secondKeys=[[0,0],[.44,0],[.54,.65],[.63,0],[.72,1],[.87,.18],[1,0]];
  // A chain transmits tension, but the hand cannot instantly reverse its
  // weight. Sample the driven swing once so playback is frame-rate independent.
  const flailSwing=(()=>{
    const intent=[[0,0],[.38,-.47],[.46,-.49],[.60,1.23],[.68,.99],[.87,0],[1.55,0]];
    const angles=[0];
    let a=0,v=0;
    for(let i=1;i<=372;i++) {
      v+=((amount(i/240,intent)-a)*388-18*v)/240;
      a+=v/240;angles.push(a);
    }
    return t=>{
      const n=Math.min(angles.length-1,t*240),i=Math.floor(n);
      return angles[i]+((angles[i+1]??angles[i])-angles[i])*(n-i);
    };
  })();
  function rotate(point,pivot,angle) {
    const dx=point[0]-pivot[0], dy=point[1]-pivot[1];
    return [pivot[0]+Math.cos(angle)*dx-Math.sin(angle)*dy,
      pivot[1]+Math.sin(angle)*dx+Math.cos(angle)*dy];
  }
  function chainSpan(c,w,from,control,to,count) {
    function point(t) {
      const u=1-t;
      return [u*u*from[0]+2*t*u*control[0]+t*t*to[0],
        u*u*from[1]+2*t*u*control[1]+t*t*to[1]];
    }
    for (let i=0;i<count;i++) {
      const a=point(i/count),b=point((i+1)/count);
      const radius=Math.hypot(b[0]-a[0],b[1]-a[1])*.62;
      const depth=w*(i%2 ? .008 : .018);
      c.save();
      c.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
      c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
      c.beginPath(); c.ellipse(0,0,radius,depth,0,0,Math.PI*2);
      c.strokeStyle='#282423'; c.lineWidth=w*.014; c.stroke();
      c.beginPath(); c.ellipse(0,-w*.002,radius,depth,0,Math.PI,Math.PI*1.86);
      c.strokeStyle='#c1b69d'; c.lineWidth=w*.0048; c.stroke();
      c.restore();
    }
  }
  // When a fighter loses their grip or guard, gravity lowers the weapon
  // around its arm joint until the shaft or blade would meet the floor.
  function limbOutline(parts,id) {
    parts.limbEdges??={};
    return parts.limbEdges[id]??=StagePhysics.outline(parts[id]).map(([x,y])=>[x*parts.w,y*parts.h]);
  }
  // An elbow can unfold to a straight arm, but cannot bend backwards around
  // its hinge. Shoulder-driven bows and the throwing arm use a wider arc.
  function jointRange(parts,part) {
    const joints=part==='main' ? salutes[parts.id]?.arm : part==='second' && parts.id==='jk1' ? salutes.jk1.arm : null;
    if (!joints || parts.rig.rear || (parts.id==='jk1' && part==='main')) return [-85,85];
    const {shoulder,elbow,wrist}=joints;
    const bearing=(a,b)=>Math.atan2((b[1]-a[1])*parts.h,(b[0]-a[0])*parts.w);
    const diff=bearing(elbow,wrist)-bearing(shoulder,elbow);
    const rest=Math.atan2(Math.sin(diff),Math.cos(diff))*180/Math.PI;
    return rest>0 ? [Math.max(-95,-rest-5),Math.max(0,Math.min(95,158-rest))] :
      [Math.min(0,Math.max(-95,-158-rest)),Math.min(95,-rest+5)];
  }
  function restingArm(parts,id,pivot,ground) {
    parts.restAngles??={};
    if(id in parts.restAngles) return parts.restAngles[id];
    const {w,h}=parts,[px,py]=pivot,turn=ground.endTurn;
    const depth=ground.endDepth-(px-w/2)*Math.sin(turn)-(py-h/2)*Math.cos(turn);
    const points=limbOutline(parts,id).map(([x,y])=>[x-px,y-py]);
    let best=Infinity,angle=0;
    const [min,max]=jointRange(parts,id);
    for(let deg=min;deg<=max;deg+=2) {
      const a=deg*Math.PI/180,s=Math.sin(turn+a),c=Math.cos(turn+a);
      let energy=0,weight=0,penetration=0;
      for(const [x,y] of points) {
        const load=Math.max(1,Math.hypot(x,y)),dy=x*s+y*c,dx=x*c-y*s;
        energy+=load*((depth-dy)**2+Math.max(0,dx)*h*.36);
        weight+=load;penetration=Math.max(penetration,dy-depth);
      }
      const cost=energy/Math.max(1,weight)+penetration**2*55+(a*h*.035)**2;
      if(cost<best) {best=cost;angle=a;}
    }
    return parts.restAngles[id]=angle;
  }
  function lowerArm(parts,id,pivot,ground,from) {
    const target=from+(restingArm(parts,id,pivot,ground)-from)*ground.limp;
    const [px,py]=pivot,points=limbOutline(parts,id),sn=Math.sin(ground.rotation),cs=Math.cos(ground.rotation);
    const jointX=(px-parts.w/2)*cs-(py-parts.h/2)*sn;
    const jointY=(px-parts.w/2)*sn+(py-parts.h/2)*cs;
    function penetration(a) {
      const c=Math.cos(ground.rotation+a),s=Math.sin(ground.rotation+a);
      let error=0;
      for(const [x,y] of points) {
        const wx=jointX+(x-px)*c-(y-py)*s,wy=jointY+(x-px)*s+(y-py)*c;
        error=Math.max(error,wy-ground.depth,wx-ground.right,ground.left-wx);
      }
      return error;
    }
    const [min,max]=jointRange(parts,id).map(v=>v*Math.PI/180);
    const last=ground.angles[id]??from;
    let best=target,cost=8*penetration(target)+Math.abs(last-target);
    // The butt of a pike can hit first. Let it pivot in the hands as the
    // knees fold, keeping the shaft on the same side of its contact point.
    if(penetration(target)>.3) for(const sign of [-1,1]) {
      let previous=target;
      for(let i=1;i<=60;i++) {
        let a=target+sign*i*Math.PI/60;
        if (a<Math.min(min,from) || a>Math.max(max,from)) break;
        const excess=penetration(a);
        if(excess<.3) {
          for(let j=0;j<5;j++) {
            const mid=(a+previous)/2;
            if(penetration(mid)<.3) a=mid;else previous=mid;
          }
        }
        const score=8*excess+Math.abs(a-target)+.8*Math.abs(a-last);
        if(score<cost) {best=a;cost=score;}
        if(excess<.3) break;
        previous=a;
      }
    }
    ground.angles[id]=best;
    return best;
  }
  function paint(parts,c,t,idle,reaction,elapsed=t,ground=null,armsOnly=false) {
    const {rig,w,h}=parts;
    const pos=([x,y])=>[x*w/100,y*h/100];
    const wind=idle ? .31*Math.sin(Math.PI*t)**2 : amount(t,windKeys) + reaction;
    const hit=idle ? 0 : amount(t,strikeKeys);
    function turn(part,tuning,angle) {
      const p=pos(tuning.pivot);
      c.save();
      c.translate(...p);
      c.rotate(angle);
      c.drawImage(part,-p[0],-p[1]);
      c.restore();
    }
    // Keep the elbow attached and aim the wrist at its grip on the moving shaft.
    function reach(part,tuning,from,to) {
      const p=pos(tuning.pivot);
      const oldAngle=Math.atan2(from[1]-p[1],from[0]-p[0]);
      const newAngle=Math.atan2(to[1]-p[1],to[0]-p[0]);
      const ratio=Math.hypot(to[0]-p[0],to[1]-p[1])/Math.max(1,Math.hypot(from[0]-p[0],from[1]-p[1]));
      c.save();
      c.translate(...p);
      c.rotate(newAngle);
      c.scale(inRange(ratio,.48,1.55),1);
      c.rotate(-oldAngle);
      c.drawImage(part,-p[0],-p[1]);
      c.restore();
    }
    if (parts.other && !idle) {
      const angle=(rig.main.wind*wind+rig.main.strike*hit)*Math.PI/180;
      pairedFigure(parts,c,ground,angle,armsOnly);
      return;
    }
    if(!armsOnly) c.drawImage(parts.body,0,0);
    if (rig.rear) {
      const crossbow=rig===rigs['4s'];
      const draw=idle ? wind : amount(t,[[0,0],[.11,-.55],[.40,1],[.47,1],[.52,.1],[.63,0],[1,0]]);
      const release=idle ? 0 : amount(t,[[0,0],[.47,0],[.515,1],[.54,.91],[.58,.99],[.68,1],[1,1]]);
      const recoil=idle ? 0 : amount(t,[[0,0],[.46,0],[.53,1],[.64,.64],[.82,0],[1,0]]);
      const front=pos(rig.main.pivot), top=pos(rig.top), bottom=pos(rig.bottom);
      const notch=pos(rig.notch);
      const drawLength=(crossbow?.067:.125)*w;
      const handOffset=draw*drawLength+recoil*drawLength*.9;
      const extension=(crossbow?.007:.025)*w*draw;
      const tipFlex=(crossbow?.013:.044)*w*draw;
      const rearGrip=pos(rig.rear.grip);
      const shoulder=[Math.max(w*.43,front[0]),front[1]];
      const lower=ground ? lowerArm(parts,'main',shoulder,ground,0) : 0;
      c.save();
      c.translate(...shoulder);c.rotate(lower);c.translate(-shoulder[0],-shoulder[1]);
      c.translate(...front);
      c.rotate(reaction*.28*(ground ? 1-ground.limp : 1));
      c.translate(-front[0],-front[1]);
      // A bending stave is a continuous engraving. Each horizontal strip
      // bends by its distance from the bow hand, leaving the grip rigid.
      const strip=3;
      for (let y=0;y<h;y+=strip) {
        const half=y<front[1] ? front[1]-top[1] : bottom[1]-front[1];
        const bend=Math.min(1,Math.abs(y-front[1])/Math.max(1,half));
        const length=Math.min(strip,h-y);
        c.drawImage(parts.main,0,y,w,length,tipFlex*bend*bend-extension,y,w,length);
      }
      top[0]+=tipFlex-extension;
      bottom[0]+=tipFlex-extension;
      const taut=top[0]+(bottom[0]-top[0])*(notch[1]-top[1])/(bottom[1]-top[1]);
      const nock=[(notch[0]+handOffset)*(1-release)+taut*release,notch[1]];
      c.beginPath();
      c.moveTo(...top);
      c.lineTo(...nock);
      c.lineTo(...bottom);
      c.strokeStyle='#5c4a37';
      c.lineWidth=Math.max(.86,w*.0029);
      c.stroke();
      if (idle || t<.496) {
        const point=pos(rig.point);
        point[0]+=nock[0]-notch[0];
        c.save();
        c.translate(...point);
        c.rotate(Math.atan2(nock[1]-point[1],nock[0]-point[0]));
        const length=Math.hypot(nock[0]-point[0],nock[1]-point[1]);
        c.fillStyle='#705334';
        c.fillRect(w*.028,-h*.0035,length-w*.028,h*.007);
        c.strokeStyle='#332d27';
        c.lineWidth=Math.max(1,w*.003);
        c.fillStyle='#aaa18a';
        c.beginPath();
        c.moveTo(0,0); c.lineTo(w*.058,-h*.014); c.lineTo(w*.052,h*.013); c.closePath();
        c.fill(); c.stroke();
        c.fillStyle='#c2b18e';
        c.beginPath();
        c.moveTo(length,-h*.012); c.lineTo(length-w*.048,-h*.012);
        c.lineTo(length-w*.056,0); c.lineTo(length-w*.035,h*.009); c.lineTo(length,0);
        c.closePath(); c.fill();
        c.restore();
      }
      c.restore();
      const hand=[rearGrip[0]+handOffset,rearGrip[1]-(draw*.012+reaction*.065)*h];
      if(ground) {
        const pivot=pos(rig.rear.pivot);
        const relaxed=rotate(rearGrip,pivot,lowerArm(parts,'rear',pivot,ground,0));
        for(let i=0;i<2;i++) hand[i]+=(relaxed[i]-hand[i])*ground.limp;
      }
      reach(parts.rear,rig.rear,rearGrip,hand);
      return;
    }
    const rad=Math.PI/180;
    const strikeAngle=(rig.main.wind*wind+rig.main.strike*hit)*rad;
    const angle=ground ? lowerArm(parts,'main',pos(rig.main.pivot),ground,strikeAngle) : strikeAngle;
    if (parts.drape) {
      const pivot=pos(rig.main.pivot);
      QueenPrints.sleeve(c,parts,rotate(pos([28.95,33.66]),pivot,angle),
        rotate(pos([51.6,33.32]),pivot,angle),Math.sin(angle));
    }
    if (parts.weight) {
      const pivot=pos(rig.main.pivot);
      const grip=rotate(pos([25.2,45.2]),pivot,angle);
      const inner=rotate(pos([34.6,49.4]),pivot,angle);
      const fixed=pos([68.7,50.3]);
      chainSpan(c,w,inner,[(inner[0]+fixed[0])/2,Math.max(inner[1],fixed[1])+h*.048],fixed,8);
      const swing=idle ? -.40*wind : flailSwing(elapsed)-reaction*.15;
      const rotation=ground?.rotation || 0;
      const length=Math.hypot(w*.12,h*.296), bearing=Math.atan2(-w*.12,h*.296)-swing+rotation*.84;
      const delta=[Math.sin(bearing)*length,Math.cos(bearing)*length];
      const ball=[grip[0]+delta[0],grip[1]+delta[1]];
      if(ground) {
        const distance=(ball[0]-w/2)*Math.sin(rotation)+(ball[1]-h/2)*Math.cos(rotation);
        const sink=Math.max(0,distance+w*.105-ground.depth);
        ball[0]-=sink*Math.sin(rotation);ball[1]-=sink*Math.cos(rotation);
      }
      const weightAngle=swing*.82-rotation*.84;
      const neck=rotate([ball[0]-w*.003,ball[1]-h*.087],ball,weightAngle);
      const sag=idle ? .058 : .058*(1-Math.min(1,Math.abs(swing)));
      chainSpan(c,w,grip,[(grip[0]+neck[0])/2-w*sag,(grip[1]+neck[1])/2-h*.037],neck,6);
      c.save();c.translate(...ball);c.rotate(weightAngle);
      c.translate(-w*.132,-h*.748);c.drawImage(parts.weight,0,0);c.restore();
    }
    if (parts.other) {
      const grip=pos(rig.other.grip);
      const target=rotate(grip,pos(rig.main.pivot),angle);
      reach(parts.other,rig.other,grip,target);
    }
    if (parts.second) {
      const backhand=idle?0:amount(t,secondKeys);
      const balance=parts.throwing && !idle ? BellJester.releases.reduce((sum,r)=>sum+
        amount(t-r,[[-.1,0],[-.035,-5],[.018,6],[.103,0]]),0) : 0;
      const turnAngle=parts.throwing && !idle ? balance*rad : (rig.second.wind*wind+rig.second.strike*backhand)*rad;
      const lowered=ground ? lowerArm(parts,'second',pos(rig.second.pivot),ground,turnAngle) : turnAngle;
      turn(parts.second,rig.second,lowered);
    }
    if (parts.throwing && !idle && !ground && !reaction) BellJester.arm(c,parts,t);
    else turn(parts.main,rig.main,angle);
  }

  function prepareSalute(parts,id) {
    if (parts.salute) return parts.salute;
    const {w,h,rig}=parts,pose=salutes[id];
    const pos=([x,y])=>[x*w/100,y*h/100];
    // The Bell Jester still has the spare knife in the other hand after his throw.
    const handPart=id==='jk1' ? 'second' : 'main';
    const base=parts[handPart];
    const weapon=parts.staff || layer(base,matte(w,h,pose.held));
    weapon.getContext('2d').globalCompositeOperation='source-over';
    const bodyMask=canvas(w,h);
    const sleeves=canvas(w,h), sleeveBrush=sleeves.getContext('2d');
    sleeveBrush.drawImage(parts.body,0,0);
    if (parts.drape) sleeveBrush.drawImage(parts.drape,0,0);
    sleeveBrush.drawImage(base,0,0);
    if (parts.other) sleeveBrush.drawImage(parts.other,0,0);
    if (pose.other) {
      // Some prints have the far knuckles on the shaft; others have them on
      // the second sleeve. Put both painted hands on the same rigid layer.
      const wrist=pos(pose.other.wrist),grip=pos(rig.other.grip);
      const mask=canvas(w,h),m=mask.getContext('2d');
      m.translate(...wrist);m.rotate(Math.atan2(grip[1]-wrist[1],grip[0]-wrist[0]));
      m.fillRect(0,-h*.043,Math.hypot(grip[0]-wrist[0],grip[1]-wrist[1])+h*.04,h*.086);
      weapon.getContext('2d').drawImage(layer(parts.other,mask),0,0);
    }
    sleeveBrush.globalCompositeOperation='destination-out';
    sleeveBrush.drawImage(weapon,0,0);
    function bindSleeve(joints,outside) {
      const arm=SalutePose.bind(pos(joints.shoulder),pos(joints.elbow),pos(joints.wrist),h,outside);
      arm.upper=skinBone(arm.shoulder,arm.elbow,arm.a,.048,.036);
      arm.lower=skinBone(arm.elbow,arm.wrist,arm.b,.036,.025);
      return arm;
    }
    function skinBone(start,end,length,top,cuff) {
      const dx=end[0]-start[0],dy=end[1]-start[1],axis=Math.atan2(dy,dx),rest=Math.hypot(dx,dy);
      const radius=h*top,tip=h*cuff,pad=Math.ceil(radius+2);
      const mask=bodyMask.getContext('2d');
      mask.save();mask.translate(...start);mask.rotate(axis);
      mask.beginPath();mask.moveTo(0,-radius);mask.lineTo(rest,-tip);
      mask.arc(rest,0,tip,-Math.PI/2,Math.PI/2);mask.lineTo(0,radius);
      mask.arc(0,0,radius,Math.PI/2,3*Math.PI/2);mask.fill();mask.restore();
      // Keep a full-length skin for a sleeve whose elbow points out of the
      // page. The lining fills the underside concealed in its foreshortened print.
      const skin=canvas(Math.ceil(length)+2*pad,2*pad);
      const c=skin.getContext('2d',{willReadFrequently:true});
      c.translate(pad,pad);
      c.beginPath();c.moveTo(0,-radius);c.quadraticCurveTo(length*.48,-radius*1.06,length,-tip);
      c.arc(length,0,tip,-Math.PI/2,Math.PI/2);c.quadraticCurveTo(length*.44,radius,0,radius);
      c.arc(0,0,radius,Math.PI/2,3*Math.PI/2);c.clip();
      c.save();c.scale(length/rest,1);c.rotate(-axis);c.drawImage(sleeves,-start[0],-start[1]);c.restore();
      const pixels=c.getImageData(0,0,skin.width,skin.height).data;
      let rgb=[0,0,0],count=0;
      for (let i=0;i<pixels.length;i+=16) if (pixels[i+3]>160) {
        for (let k=0;k<3;k++) rgb[k]+=pixels[i+k];
        count++;
      }
      rgb=rgb.map(v=>count ? v/count : 78);
      c.globalCompositeOperation='destination-over';
      const shade=c.createLinearGradient(0,-radius,0,radius);
      for (const [stop,light] of [[0,.55],[.28,1.20],[.63,.96],[1,.5]]) {
        shade.addColorStop(stop,'rgb('+rgb.map(v=>Math.round(v*light)).join(',')+')');
      }
      c.fillStyle=shade;c.fillRect(-pad,-pad,skin.width,skin.height);
      return {skin,pad,length};
    }
    const arm=bindSleeve(pose.arm,id==='jk1' || id==='js' || id==='3c' ? 1 : -1);
    const supportArm=pose.other && bindSleeve(pose.other,1);
    const body=parts.staff ? parts.body : underneath(parts.body,bodyMask,matte(w,h,rig.body),true);
    const brush=body.getContext('2d');
    let foreground,gloves;
    if (id==='8c') {
      // The far arm passes behind Oakbreaker's hood. Keep the face on that
      // depth plane, and extend the bark tunic behind the original maul.
      foreground=layer(parts.portrait,matte(w,h,'30,14 34,9 41,6 50,8 52,15 50,26 46,34 41,40 36,40 31,35 29,25'));
      function mend(outline,dx,dy) {
        const patch=canvas(w,h),ctx=patch.getContext('2d');
        ctx.drawImage(parts.portrait,dx*w/100,dy*h/100);
        ctx.globalCompositeOperation='destination-in';ctx.filter='blur('+h*.005+'px)';
        ctx.drawImage(matte(w,h,outline),0,0);brush.drawImage(patch,0,0);
      }
      mend('65,33 76,29 82,33 81,41 75,50 68,55 62,50',-10,-17);
      mend('42,42 53,45 63,44 73,49 70,57 58,60 48,56 43,52',-1,-18);
      mend('55,53 67,53 81,60 81,67 73,66 62,61 55,61',0,-9);
      // The combat rig places both original fists over a continuous shaft.
      const palms=['31,44 33,40 37,40 40,42 41,46 44,47 41,52 37,53 32,51',
        '53.8,56 57,52 61,50 65,51 68.3,54 66.6,59 63.4,62.1 58.1,61.7 54.4,60.1'];
      gloves=palms.map(outline=>layer(parts.portrait,matte(w,h,outline)));
      arm.palm=pos(pose.hand);
      supportArm.palm=pos([61.5,56.4]);
      const ink=weapon.getContext('2d');
      ink.globalCompositeOperation='destination-out';
      ink.drawImage(matte(w,h,'30,38 43,38 45,46 42,54 30,53 | 53,47 68,44 73,49 68,64 53,63 | 22,10 31,10 31,26 25,26'),0,0);
      ink.globalCompositeOperation='source-over';
      const bearing=Math.atan2(supportArm.palm[1]-arm.palm[1],supportArm.palm[0]-arm.palm[0]);
      const width=h*.042;
      ink.save();ink.translate(...arm.palm);ink.rotate(bearing);
      const wood=ink.createLinearGradient(0,-width/2,0,width/2);
      for(const [stop,color] of [[0,'#382719'],[.2,'#9b794b'],[.44,'#cba677'],[.76,'#a77d4d'],[1,'#453220']]) wood.addColorStop(stop,color);
      ink.fillStyle=wood;ink.fillRect(-w*.11,-width/2,w*.535,width);
      ink.strokeStyle='#715232';ink.lineWidth=h*.002;
      for (const y of [-.23,.08,.29]) {
        ink.beginPath();ink.moveTo(-w*.11,width*y);
        ink.quadraticCurveTo(w*.18,width*(y-.16),w*.425,width*y);ink.stroke();
      }
      ink.restore();
      ink.globalCompositeOperation='source-over';
    }
    if (clearSaluteInk[id]) {
      brush.globalCompositeOperation='destination-out';
      brush.drawImage(matte(w,h,clearSaluteInk[id]),0,0);
      brush.globalCompositeOperation='source-over';
    }
    parts.restoreCloth?.(body);
    if (rig.rear) {
      const c=weapon.getContext('2d');
      c.save();c.globalCompositeOperation='destination-over';
      c.strokeStyle='#5c4a37';c.lineWidth=Math.max(.86,w*.0029);
      c.beginPath();c.moveTo(...pos(rig.top));c.lineTo(...pos(rig.bottom));c.stroke();c.restore();
    }
    const hand=pos(pose.hand),goal=pos(pose.raised),angle=pose.turn*Math.PI/180;
    const cuff=rotate(arm.wrist,hand,angle);
    const raised=[goal[0]+cuff[0]-hand[0],goal[1]+cuff[1]-hand[1]];
    const faceMask=matte(w,h,saluteHeads[id]);
    const headSource=rig.rear ? parts.portrait : id==='5c' ? parts.body : body;
    const head=layer(headSource,faceMask);
    if (rig.rear && id!=='4s') restoreArcherFace(head,id);
    // Oakbreaker's hood and the Raven Queen's profile have separate ink
    // above the reconstructed torso. Include that ink in the head silhouette.
    if (foreground || parts.face) {
      const brush=head.getContext('2d');brush.globalCompositeOperation='source-over';
      brush.drawImage(layer(foreground || parts.face,faceMask),0,0);
    }
    return parts.salute={hand,raised,mouth:pos(mouths[id]),angle,arm,body,head,supportArm,weapon,foreground,gloves,
      spare:id==='jk1' ? parts.main : parts.second};
  }

  function restoreArcherFace(head,id) {
    // Rejoin the original engraving across the narrow printed bowstring.
    // Two of the arrows also run between the lip and the tip of the chin.
    const traces={
      '4c':{string:[44.52,22,55.17,33.7],arrow:[34.65,35.0]},
      '9c':{string:[41.83,20.98,51.13,33.2],arrow:[33.08,33.2]},
      '9s':{string:[47.5,18,60.24,27.0]}
    };
    const {string,arrow}=traces[id],w=head.width,h=head.height;
    const brush=head.getContext('2d'),image=brush.getImageData(0,0,w,h);
    function mend(vertical,start,end,halfWidth) {
      const ink=image.data.slice(),lines=vertical ? h : w,span=vertical ? w : h;
      const offset=(line,p)=>4*(vertical ? line*w+p : p*w+line);
      for (let line=0;line<lines;line++) {
        const center=start+(end-start)*(line+.5)/lines;
        const lo=Math.floor(center-halfWidth),hi=Math.ceil(center+halfWidth);
        if (lo<0 || hi>=span) continue;
        const l=offset(line,lo),r=offset(line,hi);
        for (let p=lo+1;p<hi;p++) {
          const at=offset(line,p);
          if (!ink[at+3]) continue;
          const t=(p-lo)/(hi-lo),a=(1-t)*ink[l+3],b=t*ink[r+3];
          image.data[at+3]=Math.min(ink[at+3],a+b);
          for (let k=0;k<3;k++) image.data[at+k]=(a*ink[l+k]+b*ink[r+k])/(a+b || 1);
        }
      }
    }
    const [x1,y1,x2,y2]=string,slope=(x2-x1)/(y2-y1),intercept=x1-y1*slope;
    mend(true,w*intercept/100,w*(intercept/100+slope),Math.max(1.5,h*.0046));
    if (arrow) mend(false,h*arrow[0]/100,h*arrow[1]/100,h*.0065);
    brush.putImageData(image,0,0);
  }

  function drawArm(c,arm,pose) {
    function segment(bone,from,to) {
      const dx=to[0]-from[0],dy=to[1]-from[1];
      c.save();c.translate(from[0],from[1]);c.rotate(Math.atan2(dy,dx));
      c.scale(Math.hypot(dx,dy)/bone.length,1);
      c.drawImage(bone.skin,-bone.pad,-bone.pad);c.restore();
    }
    segment(arm.upper,pose.root,pose.elbow);
    segment(arm.lower,pose.elbow,pose.wrist);
  }

  function paintSalute(parts,c,id,after) {
    const {w,h}=parts;
    const figure=prepareSalute(parts,id);
    const {body,arm,hand,angle,raised,supportArm,spare,mouth,foreground}=figure;
    const solo=supportArm && (figure.solo??=VictoryGrip.prepare(parts,figure));
    const lift=solo ? blend((after-295)/605) : blend((after-120)/760);
    const accent=chantBeats.reduce((sum,beat)=>sum+amount(after-beat,
      [[-85,0],[-30,-.24],[72,1],[185,.5],[368,0]]),0);
    const pose=SalutePose.pose(arm,raised,angle,lift,accent,h);
    function freeArm() {
      const relaxed=SalutePose.release(supportArm,solo.hip,blend((after-140)/485),h);
      drawArm(c,solo.rearSleeve,relaxed);
      VictoryGrip.hand(c,solo,relaxed,blend((after-120)/185));
    }
    const {wrist,turn}=pose;
    function onWeapon(point) {
      const q=rotate(point,arm.wrist,turn);
      return [q[0]+wrist[0]-arm.wrist[0],q[1]+wrist[1]-arm.wrist[1]];
    }
    c.save();
    c.drawImage(solo?.body || body,0,0);
    // Two woodcut breath marks open from the mouth on each voiced syllable.
    if (accent>.04) {
      c.save();c.translate(...mouth);c.globalAlpha=.78*accent;
      c.fillStyle='#70513e';
      for (const rise of [-.039,.006]) {
        const len=w*(.041+.082*accent);
        c.beginPath();c.moveTo(-w*.035,h*rise*.28);
        c.quadraticCurveTo(-len*.74,h*rise*.84-h*.014,-len,h*rise);
        c.quadraticCurveTo(-len*.74,h*rise*.84-h*.027,-w*.035,h*rise*.28);
        c.fill();
      }
      c.restore();
    }
    // Once the bow or lead blade goes overhead, the free hand settles
    // beside the ribs. Its elbow stays on the same shoulder throughout.
    if (parts.rear || spare) {
      const tune=parts.rear ? parts.rig.rear : id==='jk1' ? parts.rig.main : parts.rig.second;
      const [x,y]=tune.pivot,px=w*x/100,py=h*y/100;
      const degrees=parts.rear ? -47 : id==='js' ? 49 : id==='jk1' ? -34 : 10;
      c.save();c.translate(px,py);c.rotate(degrees*lift*Math.PI/180);
      c.drawImage(parts.rear || spare,-px,-py);c.restore();
    }
    if (parts.drape) {
      const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      QueenPrints.sleeve(c,parts,between(pose.wrist,pose.elbow,.33),between(pose.root,pose.elbow,.16),Math.sin(turn));
    }
    if (solo && !foreground) freeArm();
    if (parts.throwing) BellJester.raisedSleeve(c,parts,pose);
    else drawArm(c,solo?.leadSleeve || arm,pose);
    if (parts.face) c.drawImage(parts.face,0,0);
    if (foreground) {
      c.drawImage(foreground,0,0);
      freeArm();
    }
    if (parts.weight) {
      const grip=onWeapon(hand);
      const inner=onWeapon([w*.346,h*.494]),fixed=[w*.687,h*.503];
      chainSpan(c,w,inner,[(inner[0]+fixed[0])/2,Math.max(inner[1],fixed[1])+h*.048],fixed,8);
      const length=Math.hypot(w*.12,h*.296);
      const swing=chantBeats.reduce((sum,beat)=>sum+amount(after-beat,
        [[-240,0],[-120,.32],[110,1],[240,.87],[460,0]]),0);
      const bearing=Math.atan2(-w*.12,h*.296)-1.25*Math.sin(Math.PI*lift)-.32*lift-1.04*swing;
      const ball=[grip[0]+Math.sin(bearing)*length,grip[1]+Math.cos(bearing)*length];
      const neck=[ball[0]-Math.sin(bearing)*h*.08,ball[1]-Math.cos(bearing)*h*.08];
      chainSpan(c,w,grip,[(grip[0]+neck[0])/2-w*.042,(grip[1]+neck[1])/2],neck,6);
      c.save();c.translate(...ball);c.rotate(-bearing-.34);c.drawImage(parts.weight,-w*.132,-h*.748);c.restore();
    }
    if (solo) {
      c.save();c.translate(...wrist);c.rotate(turn);
      c.drawImage(solo.weapon,-arm.wrist[0],-arm.wrist[1]);c.restore();
    } else paintGrip(c,figure,pose);
    c.drawImage(figure.head,0,0);
    c.restore();
  }

  function paintGrip(c,figure,pose) {
    const {weapon,hand,arm,supportArm,gloves}=figure,{wrist,turn}=pose;
    c.save();
    if (gloves) {
      c.save();c.translate(...pose.palm);c.rotate(turn);c.drawImage(weapon,-hand[0],-hand[1]);c.restore();
      for (const [index,bone] of [arm,supportArm].entries()) {
        c.save();c.translate(...(index ? pose.other.wrist : wrist));c.rotate(pose.gloveTurn);
        c.drawImage(gloves[index],-bone.wrist[0],-bone.wrist[1]);c.restore();
      }
    } else {
      c.translate(...wrist);c.rotate(turn);c.drawImage(weapon,-arm.wrist[0],-arm.wrist[1]);
    }
    c.restore();
  }

  function pairedFigure(parts,c,ground,angle,armsOnly) {
    const figure=prepareSalute(parts,parts.id),{arm,supportArm,foreground}=figure;
    const pivot=[parts.rig.main.pivot[0]*parts.w/100,parts.rig.main.pivot[1]*parts.h/100];
    let pose;
    if (ground) {
      const origin=arm.palm || arm.wrist;
      figure.edge??=StagePhysics.outline(figure.weapon).map(([x,y])=>[x*parts.w-origin[0],y*parts.h-origin[1]]);
      pose=SalutePose.lower(arm,supportArm,figure.edge,parts.w,parts.h,ground,angle,pivot);
    } else pose=SalutePose.swing(arm,supportArm,pivot,angle);
    if (!armsOnly) c.drawImage(figure.body,0,0);
    if (!foreground) drawArm(c,supportArm,pose.other);
    drawArm(c,arm,pose);
    if (foreground) {c.drawImage(foreground,0,0);drawArm(c,supportArm,pose.other);}
    paintGrip(c,figure,pose);
  }

  const active=new WeakMap();
  function animate(mount,id,mode,duration=900,ending=null,startTime=null) {
    active.get(mount)?.cancel();
    const img=mount?.querySelector('img');
    if (!img || !rigs[id]) return {finished:Promise.resolve(), cancel(){}};
    let frame, surface, observer, stopFall, pendingFall, paintFall, idle, done=false, complete;
    const finished=new Promise(resolve=>{complete=resolve;});
    const animation={finished,cancel,collapse(start,impact) {
      pendingFall={start,impact};
      if(paintFall) paintFall();
    }};
    active.set(mount,animation);
    function cancel() {
      if (done) return;
      done=true;
      cancelAnimationFrame(frame);
      if (idle!==undefined) cancelIdleCallback(idle);
      stopFall?.();
      observer?.disconnect();
      surface?.remove();
      img.classList.remove('rig-underprint');
      active.delete(mount);
      complete();
    }
    function begin() {
      if (done || !mount.isConnected || !img.naturalWidth) { cancel(); return; }
      const parts=prepare(img,id);
      const {w,h}=parts;
      let resting;
      function readySalute() {
        if (resting) return;
        const figure=prepareSalute(parts,id);
        if (figure.supportArm) figure.solo??=VictoryGrip.prepare(parts,figure);
        resting=canvas(w,h);
        const brush=resting.getContext('2d');
        paint(parts,brush,1,false,0,1.1);
        brush.drawImage(figure.head,0,0);
      }
      if (ending==='victory' && typeof requestIdleCallback==='function') {
        idle=requestIdleCallback(readySalute,{timeout:900});
      }
      // Grow the transparent drawing area without changing the printed figure.
      const extraX=Math.ceil(w*(ending==='victory' ? .42 : .27));
      const extraY=Math.ceil(h*(ending==='victory' ? .43 : .27));
      surface=canvas(w+extraX*2,h+extraY*2);
      surface.className='rig-surface';
      surface.dataset.figure=id;
      surface.dataset.gesture=mode;
      surface.setAttribute('aria-hidden','true');
      function fitPrint() {
        const fit=Math.min(mount.clientWidth/w,mount.clientHeight/h);
        surface.style.width=surface.width*fit+'px';
        surface.style.height=surface.height*fit+'px';
        if (mode==='strike') surface.style.top=(mount.clientHeight-h*fit/2)+'px';
      }
      fitPrint();
      observer=new ResizeObserver(fitPrint);
      observer.observe(mount);
      const c=surface.getContext('2d');
      c.translate(extraX,extraY);
      mount.append(surface);
      img.classList.add('rig-underprint');
      const start=startTime ?? performance.now();
      const slot=mount.closest('.guardian-opponent'),stage=slot?.parentElement;
      paintFall=()=>{
        cancelAnimationFrame(frame);
        const {start:hit,impact}=pendingFall;
        const initial=(hit-start-duration-160)/520;
        const arms=(brush,t,ground)=>paint(parts,brush,1,false,-.72*blend(initial+t/.52),
          (hit-start+t*1000)/duration,ground,true);
        stopFall=FallRig.play(stage,slot,fallParts(parts),arms,hit,impact);
      };
      function draw(now) {
        if (done || !mount.isConnected) { cancel(); return; }
        const elapsed=now-start;
        const t=inRange(elapsed/duration,0,1);
        const aftermath=ending ? inRange((elapsed-duration-160)/520,0,1) : 0;
        const reaction=ending==='fallen' ? -.72*blend(aftermath) : 0;
        c.clearRect(-extraX,-extraY,surface.width,surface.height);
        const after=elapsed-duration;
        if (ending==='victory' && after>=120) {
          readySalute();
          paintSalute(parts,c,id,after);
          if (after<225) {
            // Blend the overlapping paper cuts before the hands leave guard.
            // Add premultiplied pixels so the silhouette keeps its density.
            const mix=blend((after-120)/105);
            c.save();c.globalCompositeOperation='destination-in';c.globalAlpha=mix;
            c.fillRect(-extraX,-extraY,surface.width,surface.height);
            c.globalCompositeOperation='lighter';c.globalAlpha=1-mix;c.drawImage(resting,0,0);
            c.restore();
          }
        } else if (ending==='victory' && after>=0) {
          readySalute();c.drawImage(resting,0,0);
        } else paint(parts,c,t,mode==='idle',reaction,elapsed/duration);
        const moving=ending==='victory' ? after<chantBeats.at(-1)+370 : t<1 || (ending && aftermath<1);
        if (moving) frame=requestAnimationFrame(draw);
        else if (ending) complete();
        else cancel();
      }
      if(pendingFall) paintFall(); else draw(performance.now());
    }
    if (img.complete && img.naturalWidth) begin();
    else img.decode().then(begin,cancel);
    return animation;
  }
  function fallParts(parts) {
    if (!parts.other) return parts;
    return parts.lowered??={rig:parts.rig,w:parts.w,h:parts.h,body:prepareSalute(parts,parts.id).body};
  }
  function warmNext(room) {
    for(const img of room.querySelectorAll('.enemy-portrait')) {
      const id=img.closest('[data-card]')?.dataset.card;
      if(!id || !img.naturalWidth || cache.has(id+'@'+img.naturalWidth)) continue;
      FallRig.prepare(fallParts(prepare(img,id)));
      return true;
    }
    return false;
  }
  return {animate,warmNext,chantBeats};
})();
