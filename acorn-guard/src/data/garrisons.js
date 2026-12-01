// Planned tower purchases by stage, shared by practice boards and bots.
export const garrisons = [
  {orders: [['N3','sling','B'], ['F1','cannon','A']]},
  {orders: [['A1','trap','B'], ['H1','sling','A']]},
  {orders: [['B1','hive','B'], ['W3','sling','A']]},
  {orders: [['C1','shroom','A'], ['C2','fountain','A']]},
  {orders: [['F3','mirror','B'], ['W2','mirror','A']]},
  {orders: [['W5','shroom','A'], ['A2','cannon','A']]},
  {orders: [['N2','mirror','B'], ['W1','hive','A']]},
  {orders: [['N6','sling','A'], ['S2','shroom','A']]},
  // Stages 9-13 (3.0.9) fill the five forest sites no earlier stage planned, one a stage, so a late board uses 21 of the 23.
  // The fountain and the thunder mushroom share the east road for the wet-shock synergy.
  {orders: [['E1','fountain','A']]},
  {orders: [['E2','shroom','A']]},
  {orders: [['N1','hive','A']]},
  {orders: [['H3','sling','A']]},
  {orders: [['H4','cannon','A']]},
  // Stages 14 and 15 (3.1.4) add the two middle sites: F4 inside the trunk loop (every road walks it, so a crowd burster) and C3 at
  // the east+south merge (a queen bee's poison for the packs of both roads). 'W' is kept out of their names (bot.js keys on it).
  {orders: [['F4','cannon','B']]},
  {orders: [['C3','hive','A']]},
];
