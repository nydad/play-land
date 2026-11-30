import { AUTHORED_STAGES, STORY_STAGES, setOf } from './late.js';
// Base receipts from the previous jackpot-disabled clears (seeds 1/2), clipped to
// the current schedule. Stage checks verify both seeds earn the next opening income.
// Each row is one wave; * marks a crowned animal. Summons, transformations, event
// animals and bonus drops do not fund the opening. Never extrapolate missing kills.
export const practiceKills = [
  [ // Stage 1
    {"mouse":191},
    {"ant":108,"mouse":90},
    {"ant":107,"mouse":64,"weasel":36},
    {"ant":172,"weasel":39,"weasel*":4},
    {"ant":165,"mouse":18,"weasel":40},
    {"ant":161,"mouse":29,"weasel":40},
  ],
  [ // Stage 2
    {"mole":40,"mouse":154},
    {"ant":160,"snail":8,"weasel":42},
    {"ant":162,"raccoon":26,"weasel":26},
    {"ant":99,"mole":23,"mouse":64,"raccoon":31},
    {"ant":143,"mole":18,"mouse":117,"snail":26,"weasel":43},
    {"mole":16,"moleking":1,"mouse":176,"raccoon":16,"snail":27},
  ],
  [ // Stage 3
    {"ant":125,"crow":15,"mole":18,"raccoon":15,"snail":20},
    {"ant":134,"caterpillar":11,"crow":25,"mole":33},
    {"ant":148,"crow":38,"snail":16,"weasel":20},
    {"ant":137,"caterpillar":41,"moleking":1,"snail":37},
    {"ant":149,"caterpillar":25,"crow":23,"raccoon":7,"snail":23},
    {"caterpillar":29,"crow":26,"crowking":1,"mouse":153,"snail":29},
  ],
  [ // Stage 4
    {"ant":147,"beetle":7,"crow":37,"snail":25},
    {"ant":130,"beetle":20,"crow":38,"hedgehog":11},
    {"ant":158,"beetle":27,"ladybug":13,"snail":34},
    {"ant":139,"beetle":20,"crow":19,"hedgehog":34},
    {"ant":159,"beetle":17,"crow":23,"ladybug":18,"snail":17},
    {"ant":175,"beetle":19,"caterpillar":20,"crow":15,"hedgehog":19,"snail":8},
  ],
  [ // Stage 5
    {"ant":148,"beetle":27,"beetle*":2,"crow":20,"crow*":10,"snail":17},
    {"ant":61,"beetle":15,"crow":34,"hedgehog":21,"mouse":53,"weasel":9},
    {"ant":86,"beetle":16,"crow":22,"hedgehog":15,"mole":24,"mouse":72,"snail*":2},
    {"ant":115,"beetle":15,"beetle*":3,"caterpillar":23,"crow":16,"crow*":1,"ladybug":17,"mouse":48,"weasel":10},
    {"ant":109,"beetle":21,"crow":6,"hedgehog":19,"mouse":59,"snail":24,"weasel":15},
    {"beetle":15,"beetle*":4,"boar":1,"crow":17,"crow*":12,"hedgehog":13,"mouse":171,"snail":21,"weasel":8},
  ],
  [ // Stage 6
    {"beetle":14,"beetle*":4,"crow":16,"crow*":11,"hedgehog":12,"mouse":147,"snail":20,"weasel":7},
    {"ant":123,"beetle":17,"caterpillar":16,"crow":9,"hedgehog":22,"kingbeetle":1,"ladybug":16,"mouse":31,"weasel":8},
    {"beetle":14,"beetle*":3,"crow":17,"crow*":11,"mouse":158,"raccoon":18,"snail":23,"weasel":5},
    {"ant":166,"beetle":24,"hedgehog":31,"mole":33},
    {"ant":113,"beetle":17,"beetle*":3,"caterpillar":16,"caterpillar*":1,"crow":14,"hedgehog":22,"mole":21,"mouse":57},
    {"ant":116,"beetle":18,"beetle*":3,"caterpillar":18,"crow":15,"crowking":1,"hedgehog":23,"kingbeetle":1,"mole":21,"mouse":57},
  ],
  [ // Stage 7
    {"ant":150,"crow":37,"mole":28,"raccoon":24},
    {"ant":147,"beetle":24,"ladybug":32,"snail":40},
    {"ant":161,"beetle":9,"beetle*":2,"crow":18,"crow*":3,"hedgehog":14,"ladybug":14,"raccoon":11,"snail":17,"weasel":7},
    {"ant":95,"beetle":21,"beetle*":2,"crow":13,"crow*":3,"hedgehog":24,"mole":14,"mouse":69,"snail":19},
    {"ant":170,"beetle":24,"crow":30,"ladybug":23,"snail":22},
    {"ant":101,"beetle":22,"beetle*":2,"boar":1,"crow":10,"crow*":1,"hedgehog":27,"mole":16,"mouse":74,"snail":21},
  ],
  [ // Stage 8 (3.0.8: measured with `stage-check --snap --chapters=8 --profiles=normal`, seeds 1/2 agree)
    {"ant":12,"beetle":12,"beetle*":3,"crow":15,"crow*":5,"glider":5,"mouse":185,"mouse*":1,"raccoon":15,"snail":25,"snail*":6,"weasel":4},
    {"ant":141,"beetle":14,"beetle*":2,"caterpillar":15,"crow":14,"glider":5,"hedgehog":9,"mole":17,"mouse":65,"snail":15},
    {"ant":171,"beetle":16,"caterpillar":15,"crow":12,"glider":5,"hedgehog":10,"ladybug":15,"mouse":40,"snail":14,"weasel":7},
    {"ant":129,"beetle":17,"beetle*":2,"crow":13,"crow*":2,"glider":5,"hedgehog":11,"mole":13,"mouse":86,"mouse*":1,"snail":31,"snail*":1},
    {"ant":132,"beetle":18,"beetle*":2,"crow":14,"crow*":2,"glider":5,"hedgehog":9,"hedgehog*":2,"mole":9,"mole*":4,"mouse":88,"snail":29,"snail*":5},
    {"ant":189,"bear":1,"beetle":19,"caterpillar":10,"crow":15,"crow*":3,"glider":5,"hedgehog":6,"hedgehog*":2,"ladybug":11,"mouse":37,"snail":16,"snail*":11,"weasel":5},
  ],
];
// Stages 9-20 play the waves of an authored stage (late.js setOf), so they fund the next opening with that stage's
// receipts; the clip to the current schedule keeps a late stage's larger counts from being credited beyond what was seen.
for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) practiceKills.push(practiceKills[setOf(stage) - 1]);

// Conservative stage income allowances below the two observed jackpot-free clears.
// Rehearsal stops adding kill proceeds once drops and wave income fill the allowance.
export const noJackpotIncome = [3250,6000,4500,6100,9500,15000,9800];
