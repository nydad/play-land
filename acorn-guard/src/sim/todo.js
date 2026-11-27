import { WAVE } from '../data/constants.js';

export function todo(c) {
  const s=c.s, lines=[];
  if (s.phase==='lost') return ['괜찮아요, 다시 지켜 봐요'];
  if (s.phase==='victory') return ['숲 친구들과 도토리 축제를 열어요!'];
  if (s.barn.hp<WAVE.barnLow) lines.push('곳간이 위험해요!');
  if (s.towers.some(t=>t.disabled) && s.bosses.some(b=>b.type==='moleking'))
    lines.push('두더지 왕이 초소를 들쑤셔요! 가서 쫓아요');
  else if (s.towers.some(t=>t.stunned||t.disabled)) lines.push('초소가 기절했어요! 곁에 가서 깨워요');
  if (s.bosses.length && !lines.length) lines.push('보스가 곳간에 닿으면 져요!');
  if (!s.towers.length) lines.push('빈 터에 서서 초소를 세워요');
  const has=trait=>s.wave.preview.some(row=>row.traits.includes(trait));
  if (has('hidden')) lines.push('두더지가 와요 — 반딧불 등을 세워요');
  else if (has('flying')) lines.push('하늘로 와요 — 새총·벌집을 세워요');
  else if (has('armored')) lines.push('단단한 적 — 대포·번개·햇살이 잘 들어요');
  if (s.coins.length && !s.stats.collected) lines.push('도토리를 주워요');
  if (s.towers.length && !c.everUpgrade) lines.push('초소 패드에 서 있으면 강화돼요');
  if (!lines.length && s.coins.length) lines.push('도토리를 주워요');
  return lines.slice(0,2);
}
