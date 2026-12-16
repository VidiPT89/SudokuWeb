/* Brute-force check, independent of the techniques, that a puzzle has exactly one solution.
   Loaded by game.test.js into the same context as the app. */
/* Counts solutions up to `cap`, stopping early once reached. Used to verify a puzzle has
   exactly one solution (cap = 2). Row/column/box digits are tracked as bitmasks (bit d = digit d)
   and the search always branches on the empty cell with the fewest candidates (MRV heuristic).
   The input grid is never mutated. */
function countSolutions(grid, cap = 2) {
  if (!Array.isArray(grid) || grid.length !== 81 || !grid.every(v => Number.isInteger(v) && v >= 0 && v <= 9)
      || !Number.isInteger(cap) || cap <= 0 || findConflictIndices(grid).size) return 0;

  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  const empties = [];
  for (let idx = 0; idx < 81; idx++) {
    const r = Math.floor(idx / 9), c = idx % 9, b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    if (grid[idx] === 0) { empties.push({ r, c, b }); continue; }
    const bit = 1 << grid[idx];
    rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
  }

  function search(remaining) {
    if (remaining === 0) return 1;
    let best = -1, bestMask = 0, bestCount = 10;
    for (let k = 0; k < remaining; k++) {
      const { r, c, b } = empties[k];
      const mask = ~(rows[r] | cols[c] | boxes[b]) & 0x3fe;
      const n = bitCount(mask);
      if (n === 0) return 0;
      if (n < bestCount) { best = k; bestMask = mask; bestCount = n; if (n === 1) break; }
    }
    // Move the chosen cell to the end of the active range so the recursion sees the rest.
    const cell = empties[best];
    empties[best] = empties[remaining - 1];
    empties[remaining - 1] = cell;
    let found = 0;
    for (let mask = bestMask; mask && found < cap; mask &= mask - 1) {
      const bit = mask & -mask;
      rows[cell.r] |= bit; cols[cell.c] |= bit; boxes[cell.b] |= bit;
      found += search(remaining - 1);
      rows[cell.r] &= ~bit; cols[cell.c] &= ~bit; boxes[cell.b] &= ~bit;
    }
    empties[remaining - 1] = empties[best];
    empties[best] = cell;
    return found;
  }

  return Math.min(cap, search(empties.length));
}
