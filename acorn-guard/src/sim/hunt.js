// 3.6.0 대장 사냥 표식 · 숲의 선물 (data/endless-pay.js mark, milestone, keystoneFrom): the endless forest's own answers to its late leaders. A
// measurement of the real forest (it replays the authored stages 1-8) found the run past wave 120 losing to its leaders, not its animals: a ladybug's
// 치유 후광 mends a leader by a share of the leader's own health, which cancels most of what a late board deals it, a leaking bear ends the run, and
// the cards dry up after wave 50 (a level about every ten waves; the keystone cards never come, the forest being stage 8's). So from wave 25 every
// leader felled leaves a mark that makes every later leader take more (and starts a fever, and fills the hero's gauge: sim/economy.js markLeader),
// and every 25th wave hands out a free card with a keystone in it (sim/perks.js grantGift). Nothing here runs before endless wave 25, so the
// recorded waves 1-24 (tests/endless-forest.test.mjs) play as they did. Pure functions of the state: the HUD may call them as well.
import { ENDLESS } from '../data/constants.js';
import { ENDLESS_PAY } from '../data/endless-pay.js';

const { mark: MARK, milestone: MILESTONE } = ENDLESS_PAY;
// The marks the run holds (s.endless.marks is made at the first one: a run, and a save, from before it has none).
export const markCount = s => s.endless?.marks ?? 0;
// What the marks add to the damage a leader takes, from every source (sim/combat.js hit, beside the 보스 사냥꾼 card's term): "+N%" is 100 times
// this. 0 off the endless forest.
export const markBonus = s => s.mode==='endless' ? markCount(s)*MARK.boss : 0;
// Does a leader of global wave `wave` leave a mark when it falls? Its own wave decides (a leader of wave 24 felled while 25 runs leaves none).
export const marking = (s,wave) => s.mode==='endless' && wave-ENDLESS.offset>=MARK.from;
// Is endless wave k a milestone (25, 50, 75 ...)?
export const milestoneAt = k => Number.isSafeInteger(k) && k>=MILESTONE.every && k%MILESTONE.every===0;
// The milestone whose free pick still waits (s.perks.gift, made at the grant and gone with its pick), or 0.
export const giftWaiting = s => s.mode==='endless' && s.perks.gift>0 ? s.perks.gift : 0;
// May a keystone card be drawn in the endless forest? From ENDLESS_PAY.keystoneFrom on (the wave the run stands at: s.endless.current), and for
// the gift's offer whenever it is dealt (a retry to wave 1 keeps the gift that waits, rememberCards, and its keystone with it).
export const forestKeystones = s => s.mode==='endless' && ((s.endless?.current ?? 0)>=ENDLESS_PAY.keystoneFrom || giftWaiting(s)>0);
