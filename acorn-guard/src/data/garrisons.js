// [plot, family, practice branch] in purchase order. Bots fill extra plots once the core has grown.
export const garrisons = [
  {
    orders: [['N3','sling','B'], ['N2','cannon','A'], ['T1','tree','A'], ['N5','sling','B'], ['N7','cannon','A']],
    extras: [['N6','sling','B']],
  },
  {
    orders: [['E3','trap','B'], ['H1','sling','A'], ['E5','cannon','A'], ['E2','fountain','A'], ['N1','trap','A']],
    extras: [['E4','sling','B'], ['E1','cannon','A']],
  },
  {
    orders: [['W3','trap','B'], ['W1','hive','B'], ['H2','sling','A'], ['W2','sling','A']],
    extras: [['W4','hive','A']],
  },
  {
    orders: [['S2','shroom','A'], ['H3','cannon','A'], ['S3','fountain','A'], ['H4','sling','A']],
    rebuilds: [['W2','shroom','A']],
  },
  {
    orders: [['F1','mirror','B'], ['F2','mirror','A'], ['N4','mirror','A']],
  },
];
