// Piece vertices face right from a left entrance. Mirror x for a right entrance.
// All z offsets are relative to the old entrance. Plot x stays in board coordinates.
export const PATH = {
  tileU: 12000,
  initial: { vertices: [[0, 0], [8, 0], [8, -2], [0, -2]], plots: [[2, -1], [4, 1], [6, -3], [2, -3]] },
  pieces: {
    inner: { vertices: [[0, -2], [8, -2]], plots: [[2, -3], [6, -3]] },
    outer: { vertices: [[0, -6], [8, -6]], plots: [[2, -7], [6, -7], [3, -5], [5, -5]] },
  },
};
export function pathPiece(shape, entrance, pathDef = PATH) {
  const piece = pathDef.pieces[shape];
  return {
    vertices: piece.vertices.map(([x, z]) => [Math.abs(entrance.x - x), entrance.z + z]),
    plots: piece.plots.map(([x, z]) => [x, entrance.z + z]),
  };
}
