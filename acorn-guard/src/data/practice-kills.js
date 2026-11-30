// Base receipts of the jackpot-free good run (a continuous campaign, seeds 1 and 2, per wave and species the smaller of the two),
// clipped to the current schedule when a practice board is built. Each row is one wave; * marks a crowned animal. Summons,
// transformations, event animals and bonus drops do not fund the opening. Never extrapolate missing kills.
// Recorded by `node tools/practice-receipts.mjs --write` (3.0.12: all twenty stages). Stage checks verify both seeds earn the next
// opening income.
export const practiceKills = [
  [ // Stage 1
    {"mouse":192},
    {"ant":109,"mouse":91},
    {"ant":108,"mouse":65,"weasel":36},
    {"ant":173,"weasel":39,"weasel*":4},
    {"ant":165,"mouse":17,"weasel":40},
    {"ant":163,"mouse":30,"weasel":40},
  ],
  [ // Stage 2
    {"mole":49,"mouse":153},
    {"ant":161,"snail":8,"weasel":42},
    {"ant":167,"raccoon":26,"weasel":27},
    {"ant":104,"mole":23,"mouse":69,"raccoon":31},
    {"ant":101,"mole":12,"mouse":75,"snail":17,"weasel":27},
    {"mole":16,"mouse":179,"raccoon":16,"snail":59},
  ],
  [ // Stage 3
    {"ant":140,"crow":15,"mole":20,"raccoon":15,"snail":20},
    {"ant":143,"caterpillar":11,"crow":26,"mole":37},
    {"ant":150,"crow":40,"snail":17,"weasel":20},
    {"ant":155,"caterpillar":42,"snail":90},
    {"ant":159,"caterpillar":27,"crow":24,"raccoon":7,"snail":24},
    {"caterpillar":29,"crow":27,"mouse":166,"snail":62},
  ],
  [ // Stage 4
    {"ant":145,"beetle":8,"crow":38,"snail":25},
    {"ant":155,"beetle":20,"crow":41,"hedgehog":12},
    {"ant":161,"beetle":27,"ladybug":14,"snail":34},
    {"ant":166,"caterpillar":41,"snail":37},
    {"ant":170,"beetle":18,"crow":25,"ladybug":18,"ladybug*":1,"snail":19},
    {"ant":175,"beetle":20,"caterpillar":21,"crow":14,"hedgehog":13,"kingbeetle":1,"snail":8},
  ],
  [ // Stage 5
    {"ant":154,"beetle":28,"beetle*":2,"crow":22,"crow*":10,"glider":2,"snail":17},
    {"ant":86,"beetle":15,"crow":35,"glider":2,"hedgehog":21,"mouse":74,"weasel":10},
    {"ant":90,"beetle":19,"crow":22,"glider":2,"hedgehog":15,"mole":25,"mouse":75,"snail*":2},
    {"ant":120,"beetle":15,"beetle*":3,"caterpillar":23,"crow":17,"crow*":1,"glider":2,"ladybug":17,"mouse":48,"weasel":10},
    {"ant":114,"beetle":21,"crow":8,"glider":2,"hedgehog":19,"mouse":61,"snail":24,"weasel":17},
    {"ant":2,"beetle":16,"beetle*":4,"crow":19,"crow*":11,"glider":2,"hedgehog":13,"mouse":177,"snail":22,"weasel":8},
  ],
  [ // Stage 6
    {"ant":4,"beetle":15,"beetle*":4,"crow":14,"crow*":11,"glider":3,"hedgehog":9,"mouse":154,"snail":28,"weasel":7},
    {"ant":117,"beetle":15,"beetle*":3,"caterpillar":25,"crow":13,"crow*":1,"glider":3,"ladybug":18,"mouse":47,"snail":5,"weasel":10},
    {"ant":4,"beetle":15,"beetle*":3,"crow":14,"crow*":12,"glider":3,"mouse":152,"raccoon":18,"snail":28,"weasel":5},
    {"ant":173,"caterpillar":50,"crow":2,"glider":3,"snail":45},
    {"ant":121,"beetle":17,"beetle*":3,"caterpillar":18,"crow":12,"glider":3,"hedgehog":16,"mole":21,"mouse":57,"snail":11},
    {"ant":123,"beetle":18,"beetle*":3,"caterpillar":19,"crow":13,"crowking":1,"glider":3,"hedgehog":16,"kingbeetle":1,"mole":22,"mouse":60,"snail":12},
  ],
  [ // Stage 7
    {"ant":163,"crow":22,"glider":4,"mole":30,"raccoon":25,"snail":18},
    {"ant":168,"beetle":24,"crow":3,"crowking":1,"glider":4,"ladybug":32,"snail":41},
    {"ant":173,"beetle":10,"beetle*":2,"crow":12,"crow*":2,"glider":4,"hedgehog":7,"ladybug":14,"raccoon":10,"snail":34,"snail*":2,"weasel":7},
    {"ant":105,"beetle":22,"beetle*":2,"crow":9,"crow*":2,"glider":4,"hedgehog":13,"mole":16,"mouse":72,"snail":39,"snail*":2},
    {"ant":181,"beetle":24,"crow":20,"glider":4,"ladybug":25,"snail":40},
    {"ant":111,"beetle":86,"beetle*":2,"boar":1,"crow":10,"crow*":3,"crowking":1,"glider":4,"hedgehog":14,"mole":17,"mouse":77,"snail":41,"snail*":2},
  ],
  [ // Stage 8
    {"ant":12,"beetle":12,"beetle*":3,"crow":14,"crow*":5,"glider":5,"mouse":186,"mouse*":1,"raccoon":15,"snail":25,"snail*":5,"weasel":4},
    {"ant":141,"beetle":14,"beetle*":2,"caterpillar":15,"crow":14,"glider":5,"hedgehog":8,"mole":16,"mouse":64,"snail":15},
    {"ant":171,"beetle":55,"caterpillar":15,"crow":12,"glider":5,"hedgehog":10,"ladybug":15,"mouse":40,"snail":14,"weasel":7},
    {"ant":129,"beetle":17,"beetle*":2,"crow":13,"glider":5,"hedgehog":10,"mole":13,"mouse":87,"mouse*":1,"snail":31,"snail*":1},
    {"ant":132,"beetle":18,"beetle*":2,"crow":12,"crow*":2,"glider":5,"hedgehog":9,"hedgehog*":2,"mole":9,"mole*":4,"mouse":89,"snail":28,"snail*":5},
    {"ant":189,"bear":1,"beetle":19,"caterpillar":10,"crow":15,"crow*":3,"glider":5,"hedgehog":6,"hedgehog*":2,"ladybug":11,"mouse":37,"snail":16,"snail*":11,"weasel":5},
  ],
  [ // Stage 9
    {"ant":165,"beetle":28,"beetle*":2,"crow":19,"crow*":6,"glider":6,"snail":28,"snail*":5},
    {"ant":96,"beetle":16,"crow":26,"glider":6,"hedgehog":11,"mouse":74,"snail":28,"weasel":10},
    {"ant":100,"beetle":19,"crow":20,"glider":6,"hedgehog":8,"mole":25,"mouse":76,"snail":17,"snail*":3},
    {"ant":132,"beetle":15,"beetle*":3,"caterpillar":24,"crow":16,"crow*":1,"glider":6,"ladybug":17,"mouse":50,"snail":8,"weasel":9},
    {"ant":126,"beetle":21,"crow":11,"glider":6,"hedgehog":8,"hedgehog*":2,"mouse":62,"snail":33,"snail*":3,"weasel":16},
    {"ant":12,"beetle":16,"beetle*":4,"crow":17,"crow*":3,"glider":6,"hedgehog":5,"hedgehog*":2,"mouse":180,"snail":29,"snail*":14,"weasel":8},
  ],
  [ // Stage 10
    {"ant":12,"beetle":14,"beetle*":4,"crow":17,"crow*":6,"glider":5,"hedgehog":6,"mouse":157,"mouse*":1,"snail":35,"snail*":5,"weasel":8},
    {"ant":126,"beetle":16,"beetle*":3,"caterpillar":25,"crow":17,"crow*":1,"glider":6,"ladybug":18,"mouse":48,"snail":8,"weasel":11},
    {"ant":12,"beetle":15,"beetle*":3,"crow":17,"crow*":6,"glider":6,"mouse":165,"mouse*":2,"raccoon":19,"snail":32,"snail*":6,"weasel":5},
    {"ant":185,"caterpillar":51,"crow":8,"glider":6,"snail":46},
    {"ant":130,"beetle":18,"beetle*":3,"caterpillar":19,"crow":16,"glider":5,"hedgehog":10,"hedgehog*":2,"mole":17,"mole*":4,"mouse":59,"snail":16,"snail*":3},
    {"ant":135,"beetle":18,"beetle*":3,"caterpillar":19,"crow":16,"crowking":1,"glider":6,"hedgehog":10,"hedgehog*":2,"kingbeetle":1,"mole":18,"mole*":4,"mouse":61,"snail":12,"snail*":8},
  ],
  [ // Stage 11
    {"ant":171,"crow":30,"glider":7,"mole":31,"raccoon":25,"snail":18},
    {"ant":176,"beetle":25,"crow":8,"crowking":1,"glider":7,"ladybug":34,"snail":42},
    {"ant":179,"beetle":10,"beetle*":2,"crow":17,"crow*":2,"glider":7,"hedgehog":8,"ladybug":14,"raccoon":12,"snail":37,"snail*":2,"weasel":7},
    {"ant":112,"beetle":21,"beetle*":2,"crow":15,"crow*":2,"glider":7,"hedgehog":14,"mole":16,"mouse":74,"mouse*":1,"snail":40,"snail*":2},
    {"ant":192,"beetle":24,"crow":18,"glider":6,"ladybug":25,"snail":38,"snail*":3},
    {"ant":117,"beetle":54,"beetle*":2,"boar":1,"crow":15,"crowking":1,"glider":7,"hedgehog":12,"hedgehog*":1,"mole":13,"mole*":4,"mouse":79,"snail":35,"snail*":10},
  ],
  [ // Stage 12
    {"ant":172,"beetle":29,"beetle*":2,"crow":19,"crow*":6,"glider":7,"snail":29,"snail*":5},
    {"ant":100,"beetle":16,"crow":26,"glider":7,"hedgehog":12,"mouse":77,"snail":29,"weasel":10},
    {"ant":103,"beetle":20,"crow":19,"glider":7,"hedgehog":8,"mole":25,"mole*":1,"mouse":77,"snail":20,"snail*":3},
    {"ant":136,"beetle":16,"beetle*":3,"caterpillar":25,"crow":17,"crow*":1,"glider":7,"ladybug":19,"mouse":50,"mouse*":1,"snail":7,"weasel":10},
    {"ant":128,"beetle":23,"crow":11,"glider":7,"hedgehog":8,"hedgehog*":2,"mouse":63,"snail":36,"snail*":3,"weasel":17},
    {"ant":12,"beetle":16,"beetle*":4,"crow":18,"crow*":6,"glider":7,"hedgehog":5,"hedgehog*":2,"mouse":187,"snail":30,"snail*":14,"weasel":8},
  ],
  [ // Stage 13
    {"ant":12,"beetle":16,"beetle*":4,"crow":15,"crow*":6,"glider":8,"hedgehog":7,"mouse":160,"snail":37,"snail*":6,"weasel":8},
    {"ant":131,"beetle":16,"beetle*":3,"caterpillar":25,"crow":17,"crow*":1,"glider":8,"ladybug":19,"mouse":50,"snail":8,"weasel":11},
    {"ant":12,"beetle":15,"beetle*":3,"crow":17,"crow*":6,"glider":8,"mouse":172,"raccoon":20,"snail":33,"snail*":6,"weasel":5},
    {"ant":191,"caterpillar":53,"crow":8,"glider":8,"snail":47},
    {"ant":135,"beetle":17,"beetle*":4,"caterpillar":19,"crow":16,"glider":8,"hedgehog":10,"hedgehog*":2,"mole":18,"mole*":4,"mouse":61,"snail":16,"snail*":3},
    {"ant":138,"beetle":19,"beetle*":3,"caterpillar":20,"crow":16,"crowking":1,"glider":8,"hedgehog":11,"hedgehog*":2,"kingbeetle":1,"mole":19,"mole*":4,"mouse":63,"snail":12,"snail*":8},
  ],
  [ // Stage 14
    {"ant":153,"crow":28,"glider":8,"mole":32,"raccoon":26,"snail":20},
    {"ant":182,"beetle":26,"crow":8,"crowking":1,"glider":8,"ladybug":35,"snail":43},
    {"ant":186,"beetle":10,"beetle*":3,"crow":18,"crow*":2,"glider":8,"hedgehog":8,"ladybug":14,"raccoon":12,"snail":36,"snail*":2,"weasel":8},
    {"ant":114,"beetle":23,"beetle*":2,"crow":15,"crow*":1,"glider":8,"hedgehog":14,"mole":17,"mouse":76,"mouse*":1,"snail":42,"snail*":2},
    {"ant":197,"beetle":25,"beetle*":1,"crow":23,"crow*":1,"glider":8,"ladybug":26,"snail":40,"snail*":3},
    {"ant":121,"beetle":53,"beetle*":2,"boar":1,"crow":15,"crowking":1,"glider":8,"hedgehog":13,"mole":14,"mole*":4,"mouse":81,"snail":36,"snail*":10},
  ],
  [ // Stage 15
    {"ant":307,"beetle":30,"beetle*":2,"crow":20,"crow*":6,"glider":9,"snail":30,"snail*":5},
    {"ant":103,"beetle":17,"crow":28,"glider":9,"hedgehog":12,"mouse":80,"snail":29,"weasel":10},
    {"ant":107,"beetle":20,"crow":20,"glider":9,"hedgehog":8,"mole":27,"mouse":81,"mouse*":1,"snail":19,"snail*":4},
    {"ant":140,"beetle":16,"beetle*":3,"caterpillar":25,"crow":17,"crow*":1,"glider":8,"ladybug":19,"mouse":53,"snail":8,"weasel":11},
    {"ant":133,"beetle":23,"crow":12,"glider":9,"hedgehog":9,"hedgehog*":2,"mouse":66,"snail":37,"snail*":3,"weasel":16},
    {"ant":12,"beetle":17,"beetle*":4,"boar":1,"crow":18,"crow*":7,"glider":9,"hedgehog":5,"hedgehog*":2,"mouse":192,"snail":31,"snail*":14,"weasel":9},
  ],
  [ // Stage 16
    {"ant":12,"beetle":15,"beetle*":4,"crow":16,"crow*":6,"glider":9,"hedgehog":7,"mouse":167,"snail":37,"snail*":6,"weasel":8},
    {"ant":135,"beetle":17,"beetle*":3,"caterpillar":26,"crow":17,"crow*":1,"glider":9,"ladybug":20,"mouse":51,"snail":9,"weasel":11},
    {"ant":12,"beetle":16,"beetle*":3,"crow":17,"crow*":7,"glider":9,"mouse":178,"mouse*":2,"raccoon":20,"snail":34,"snail*":6,"weasel":5},
    {"ant":196,"caterpillar":55,"crow":8,"glider":9,"snail":49},
    {"ant":138,"beetle":19,"beetle*":3,"caterpillar":20,"crow":17,"glider":9,"hedgehog":11,"hedgehog*":2,"mole":19,"mole*":4,"mouse":63,"snail":17,"snail*":3},
    {"ant":142,"beetle":20,"beetle*":3,"caterpillar":20,"crow":17,"crowking":1,"glider":9,"hedgehog":11,"hedgehog*":2,"kingbeetle":1,"mole":20,"mole*":4,"mouse":65,"snail":12,"snail*":8},
  ],
  [ // Stage 17
    {"ant":181,"crow":31,"glider":10,"mole":33,"raccoon":27,"snail":21},
    {"ant":187,"beetle":27,"crow":8,"crowking":1,"glider":10,"ladybug":36,"snail":45},
    {"ant":191,"beetle":11,"beetle*":3,"crow":19,"crow*":2,"glider":10,"hedgehog":8,"ladybug":16,"raccoon":12,"snail":37,"snail*":2,"weasel":8},
    {"ant":118,"beetle":24,"beetle*":2,"crow":15,"crow*":3,"glider":10,"hedgehog":14,"mole":17,"mouse":79,"snail":41,"snail*":2},
    {"ant":202,"beetle":27,"crow":25,"glider":10,"ladybug":27,"snail":41,"snail*":3},
    {"ant":124,"beetle":52,"beetle*":2,"boar":1,"crow":16,"crow*":2,"crowking":1,"glider":10,"hedgehog":13,"hedgehog*":2,"mole":14,"mole*":4,"mouse":84,"snail":38,"snail*":10},
  ],
  [ // Stage 18
    {"ant":181,"beetle":31,"beetle*":2,"crow":20,"crow*":6,"glider":10,"snail":32,"snail*":6},
    {"ant":107,"beetle":17,"crow":28,"glider":10,"hedgehog":12,"mouse":83,"snail":30,"weasel":11},
    {"ant":110,"beetle":21,"crow":21,"glider":10,"hedgehog":9,"mole":28,"mouse":82,"snail":20,"snail*":3},
    {"ant":144,"beetle":16,"beetle*":3,"caterpillar":27,"crow":17,"crow*":1,"glider":10,"ladybug":19,"mouse":55,"snail":9,"weasel":11},
    {"ant":137,"beetle":24,"crow":12,"glider":10,"hedgehog":8,"hedgehog*":2,"mouse":67,"snail":38,"snail*":3,"weasel":19},
    {"ant":12,"beetle":18,"beetle*":4,"crow":18,"crow*":7,"glider":10,"hedgehog":5,"hedgehog*":2,"mouse":198,"snail":33,"snail*":14,"weasel":9},
  ],
  [ // Stage 19
    {"ant":12,"beetle":17,"beetle*":4,"crow":18,"crow*":7,"glider":11,"hedgehog":7,"mouse":173,"mouse*":1,"snail":38,"snail*":6,"weasel":8},
    {"ant":139,"beetle":16,"beetle*":3,"caterpillar":28,"crow":18,"crow*":1,"glider":10,"ladybug":20,"mouse":52,"snail":9,"weasel":12},
    {"ant":12,"beetle":16,"beetle*":3,"crow":18,"crow*":7,"glider":11,"mouse":184,"mouse*":1,"raccoon":20,"snail":35,"snail*":6,"weasel":5},
    {"ant":202,"caterpillar":57,"crow":8,"glider":11,"snail":50},
    {"ant":142,"beetle":20,"beetle*":3,"caterpillar":20,"crow":17,"glider":11,"hedgehog":11,"hedgehog*":2,"mole":19,"mole*":4,"mouse":64,"snail":18,"snail*":3},
    {"ant":147,"beetle":20,"beetle*":3,"caterpillar":21,"crow":17,"crowking":1,"glider":11,"hedgehog":11,"hedgehog*":2,"kingbeetle":1,"mole":20,"mole*":4,"mouse":67,"snail":13,"snail*":8},
  ],
  [ // Stage 20
    {"ant":12,"beetle":14,"beetle*":3,"crow":15,"crow*":6,"glider":11,"mouse":211,"raccoon":16,"snail":30,"snail*":5,"weasel":3},
    {"ant":157,"beetle":16,"beetle*":3,"caterpillar":17,"crow":15,"glider":11,"hedgehog":11,"mole":18,"mouse":71,"mouse*":1,"snail":16},
    {"ant":191,"beetle":52,"caterpillar":17,"crow":13,"glider":11,"hedgehog":12,"ladybug":17,"mouse":45,"snail":15,"weasel":8},
    {"ant":144,"beetle":20,"beetle*":2,"crow":13,"crow*":2,"glider":11,"hedgehog":12,"mole":14,"mouse":99,"snail":33,"snail*":2},
    {"ant":146,"beetle":20,"beetle*":2,"crow":14,"crow*":1,"glider":11,"hedgehog":10,"hedgehog*":2,"mole":10,"mole*":4,"mouse":99,"snail":33,"snail*":5},
    {"ant":212,"bear":1,"beetle":20,"caterpillar":11,"crow":10,"crow*":3,"glider":11,"hedgehog":7,"hedgehog*":2,"ladybug":12,"mouse":42,"snail":19,"snail*":11,"weasel":5},
  ],
];

// Stage income allowances: 75% of the mean jackpot-free run's income in the stage, rounded down to 50. Rehearsal stops adding
// kill proceeds once drops and wave income fill the allowance (jackpot-free boards only).
export const noJackpotIncome = [2400,3850,5500,5400,6900,11350,14500,14500,16550,17450,22000,19550,24500,21900,27950,32500,26800,25650,37100,32650];

// Receipts hold base bounty only; a run also earns call bonuses, loot recoveries and crate acorns. Rehearsal credits the receipts' bounty
// times this (the allowance above still caps a jackpot-free board). Measured: boards then hold 90-95% of the good run's acorns.
export const practiceLift = 1.15;

// The run-wide supply buffs (SLOT) the same runs carried when each stage was cleared, the smaller of the two seeds. A board for stage N
// starts with the ones of stage N-1 (the discount charges are not carried): without them a board is a no-crate player's and reads
// harder than the run it stands for (3.0.12).
export const practiceBuffs = [
  {"dmg":0,"rate":0.05,"range":0},
  {"dmg":0,"rate":0.05,"range":0.5},
  {"dmg":0,"rate":0.05,"range":0.5},
  {"dmg":0,"rate":0.1,"range":0.5},
  {"dmg":0,"rate":0.1,"range":0.5},
  {"dmg":0.05,"rate":0.15,"range":0.5},
  {"dmg":0.05,"rate":0.15,"range":0.5},
  {"dmg":0.05,"rate":0.15,"range":0.5},
  {"dmg":0.05,"rate":0.15,"range":0.5},
  {"dmg":0.05,"rate":0.15,"range":0.5},
  {"dmg":0.1,"rate":0.15,"range":1},
  {"dmg":0.1,"rate":0.15,"range":1},
  {"dmg":0.1,"rate":0.15,"range":1},
  {"dmg":0.1,"rate":0.15,"range":1},
  {"dmg":0.15,"rate":0.15,"range":1.5},
  {"dmg":0.2,"rate":0.15,"range":1.5},
  {"dmg":0.2,"rate":0.15,"range":1.5},
  {"dmg":0.2,"rate":0.15,"range":1.5},
  {"dmg":0.2,"rate":0.15,"range":1.5},
  {"dmg":0.2,"rate":0.15,"range":1.5}
];
