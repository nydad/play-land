// The enemy slot's head shots (view/hud.js). One window per grunt body, picked by eye on its idle
// frame: [x, y] is the window's top-left inside the frame, in sheet pixels, drawn 1:1 so the
// pixels stay as they were painted. Colour variants, the bounty lieutenants and the three
// mid-bosses wear the same bodies, so they share these and differ by their look alone.
// A boss's painted face (def.face) is 96px art: shrunk to 24 it turns to mud beside these, so the
// slot cuts the bosses from their sprites the same way.
export const PORTRAIT_S = 24
export const PORTRAITS = {
  'hawkers:0': [50, 9],
  'hawkers:4': [39, 12],
  'hawkers:8': [32, 13],
  'hawkers:12': [43, 10],
  'locals:0': [33, 15],
  'locals:4': [56, 8],
  'locals:8': [44, 5],
  'locals:12': [46, 20],
  'nightwatch:0': [50, 20],
  'nightwatch:4': [50, 12],
  'nightwatch:8': [42, 9],
  'nightwatch:12': [67, 20],
  'vanguard:0': [55, 17],
  'vanguard:4': [58, 11],
  'vanguard:8': [49, 10],
  'vanguard:12': [51, 15],
  'legion:0': [52, 10],
  'legion:4': [68, 13],
  'legion:8': [52, 11],
  'legion:12': [45, 39],
  'foes:0': [34, 4], // MASK: the horned mask inside the hood
  'foes:4': [34, 11], // REAPER: the brim and the blue face under it
  'foes:8': [58, 13], // CHAIN: the tiger mask, the topknot's root
  'foes:12': [42, 6], // GUMIHO: the fox mask and the fringe
  'visitors:0': [51, 13], // CROW: the cap's peak, the eye, the beak
  'visitors:4': [33, 16], // BLOSSOM: the face under the flower
  'visitors:8': [49, 16], // GOLD GUARD: the visor
  'visitors:12': [53, 8], // WHITE WOLF: ears, eye and muzzle
  'wardens:0': [54, 30], // JANGSEUNG: the eye and the teeth
  'wardens:4': [48, 18], // GANGNIM: the pale face between the tassels
  'wardens:8': [77, 23], // BULGASARI: the eye, the horn's root, a tusk
  'lords:0': [70, 22], // DUEOKSINI: the brow, the fangs
  'lords:4': [64, 24], // WOLHA: the face under the crown
  'lords:8': [90, 24], // HEUKBEOM: the eye and the snarl
}
// The player block's face, cut the same way from the slugger's own idle frame (26px window): the
// painted face shrunk to 26 lost its eyes, and this one wears the 2P colour she fights in.
export const SLUGGER_S = 26
export const SLUGGERS = {
  danbi: [33, 4],
  taejin: [31, 6],
}
