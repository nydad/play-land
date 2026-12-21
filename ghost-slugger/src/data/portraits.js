// The enemy slot's head shots (view/hud.js). One window per grunt body, picked by eye on its idle
// frame: [x, y] is the window's top-left inside the frame, in sheet pixels, drawn 1:1 so the
// pixels stay as they were painted. Characters with a separate face token
// can use the hand-framed 24px portrait in place of a sprite crop.
export const PORTRAIT_S = 24
export const PORTRAITS = {
  'sunra:0': [55, 14],
  'sunra:4': [44, 18],
  'sunra:8': [58, 7],
  'sunra:12': [48, 9],
  'baekrang:0': [53, 5],
  'byeolsin:0': [48, 12],
  'byeolsin:4': [39, 14],
  'byeolsin:8': [48, 13],
  'byeolsin:12': [39, 14],
  'gut:0': [45, 19],
  'gut:4': [43, 14],
  'gut:8': [39, 17],
  'gut:12': [43, 10],
  'nongak:0': [40, 19],
  'nongak:4': [48, 21],
  'nongak:8': [49, 13],
  'nongak:12': [66, 19],
  'nori:0': [44, 13],
  'nori:4': [47, 12],
  'nori:8': [54, 14],
  'nori:12': [56, 12],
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
  'daljip:0': [21, 25], // TOP
  'daljip:4': [27, 8], // KITE: the eyes over the hole
  'daljip:8': [49, 27], // MOON RABBIT
  'daljip:12': [47, 16], // BUTCHER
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
  'lords:8': [90, 24], // HEUKBEOM: the eye and the snarl
}
// The player block's face, cut the same way from the slugger's own idle frame (26px window): the
// painted face shrunk to 26 lost its eyes, and this one wears the 2P colour she fights in.
export const SLUGGER_S = 26
export const SLUGGERS = {
  danbi: [33, 4],
  taejin: [31, 6],
  sori: [35, 8],
  gangsoe: [41, 5],
}
