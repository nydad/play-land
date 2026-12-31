// 5.0.0 which form belongs to which family, stage and branch (docs/V5.md §2). Plain data without three.js, so the HUD's icons can read it too.
export const EVOLVED_FAMILIES = Object.freeze(['sling', 'cannon', 'trap', 'fountain', 'hive', 'shroom', 'mirror', 'dandelion', 'scarecrow']);
// form id -> { family, level, branch: 0|1, other }. `other` is the same branch at the other stage (longbow <-> lance).
export const EVOLVED_FORMS = {};
for (const [family, branches] of Object.entries({
  sling: [['longbow', 'lance'], ['repeater', 'gale']], cannon: [['mortar', 'siege'], ['scatter', 'shrapnel']],
  trap: [['flip', 'upend'], ['carpet', 'mineline']], fountain: [['frost', 'glacier'], ['torrent', 'surge']],
  hive: [['queen', 'legion'], ['hornet', 'venom']], shroom: [['storm', 'skybolt'], ['coil', 'overload']],
  mirror: [['lens', 'sunlance'], ['prism', 'spectrum']], dandelion: [['skyburst', 'petalfall'], ['net', 'dragnet']],
  scarecrow: [['sentinel', 'twin'], ['chime', 'belfry']],
})) branches.forEach(([two, three], branch) => {
  EVOLVED_FORMS[two] = Object.freeze({ family, level: 2, branch, other: three });
  EVOLVED_FORMS[three] = Object.freeze({ family, level: 3, branch, other: two });
});
Object.freeze(EVOLVED_FORMS);
