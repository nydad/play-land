// One tap, one spend. Every purchase goes through here: the first tap on a card only picks it, a confirm that lands within GUARD of the pick is the
// second half of a double tap and does nothing, and after a purchase was sent nothing more is sent until the site has changed or HOLD has passed.
export const GUARD = 260, HOLD = 700;
export function makeSpend({ now = () => performance.now(), send, key }) {
  let picked = null, pickedAt = -1e9, sentAt = -1e9, sentKey = null;
  const locked = () => sentKey !== null && now() - sentAt < HOLD && key() === sentKey;
  return {
    get picked() { return picked; },
    pick(id) { if (picked !== id) { picked = id; pickedAt = now(); } return picked; },
    clear() { picked = null; },
    // Returns null when the tap was swallowed, else the sim's answer.
    confirm(command) {
      if (now() - pickedAt < GUARD || now() - sentAt < GUARD || locked()) return null;
      sentAt = now(); sentKey = key();
      const answer = send(command);
      if (answer && answer.ok === false) sentKey = null;
      return answer ?? null;
    },
  };
}
