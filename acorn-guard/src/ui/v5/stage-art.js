// The painted strips of the stage cards (src/ui/v5/art/, the art builder's): any picture whose name holds the stage's number. None yet: null, and the card
// draws the stage's own roads instead (roadmap.js).
const files = import.meta.glob('./art/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' });
export const stageArt = n => { const key = Object.keys(files).find(k => k.replace(/^.*\//, '').match(/\d+/)?.[0] === String(n)); return key ? files[key] : null; };
