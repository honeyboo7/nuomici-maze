// Nuomici Maze — the three stars of a level. Collect all three and the exit
// unlocks (and the exit-passage wall comes down). One job: star state.
export function createStars(cells) {
  const list = cells.map((c) => ({ x: c.x, y: c.y, taken: false }));
  return {
    list,
    collected() {
      return list.filter((s) => s.taken).length;
    },
    total() {
      return list.length;
    },
    allCollected() {
      return list.length > 0 && list.every((s) => s.taken);
    },
    starAt(x, y) {
      return list.find((s) => s.x === x && s.y === y && !s.taken) ?? null;
    },
    /** Take the star on (x, y) if there is one; true when one was taken. */
    takeAt(x, y) {
      const star = this.starAt(x, y);
      if (!star) return false;
      star.taken = true;
      return true;
    },
  };
}
