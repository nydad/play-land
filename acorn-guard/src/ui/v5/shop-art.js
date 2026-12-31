// 5.2.0 the pictures of the workshop: three sheets drawn from models by tools/v5-shop-sheet.js (./shop/). A name in, trusted markup out (dom.js pic).
import { SHOP_ITEMS, WEARS } from '../../data/v5/shop.js';

const ORDER = [...Object.keys(SHOP_ITEMS), 'cone'], at = (i, across, rows) => `${100 * (i % across) / (across - 1)}% ${100 * Math.floor(i / across) / (rows - 1)}%`;
export const hasItemArt = id => ORDER.includes(id);
export const itemArt = id => `<i class="v-item" style="background-position:${at(Math.max(0, ORDER.indexOf(id)), 6, 3)}"></i>`;
export const coneArt = itemArt('cone');
// The leader in what he wears: nothing, one thing, or two of the five, in the order the sheet was drawn (tools DRESS).
const DRESS = ['', ...WEARS, ...WEARS.flatMap((a, i) => WEARS.slice(i + 1).map(b => a + b))];
export const wornArt = (worn = []) => `<i class="v-dressed" style="background-position:${at(Math.max(0, DRESS.indexOf(WEARS.filter(id => worn.includes(id)).slice(0, 2).join(''))), 4, 4)}"></i>`;
export const barnArt = (step = 0) => `<i class="v-homestead" style="background-position:${at(Math.max(0, Math.min(5, step)), 3, 2)}"></i>`;
