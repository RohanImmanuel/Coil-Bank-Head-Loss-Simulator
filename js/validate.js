import { computeStraightRunLength } from "./geometry.js";

export function validateAndClamp(raw) {
  const warnings = [];
  let { w, h, d, N, s, Darc, D, Q, eps } = raw;

  N = Math.round(Math.min(Math.max(N, 1), 50));
  Q = Math.max(Q, 0);
  eps = Math.max(eps, 0);
  s = Math.max(s, 0);

  const maxD = 0.4 * Math.min(w, h);
  if (D > maxD) {
    warnings.push({
      code: "D-too-large",
      message: `Pipe diameter clamped to ${(maxD * 1000).toFixed(1)}mm — cannot exceed 40% of the block's width/height.`,
    });
    D = maxD;
  }
  D = Math.max(D, 0.0001);

  let Rc = Darc / 2;

  const minRc = 1.1 * D;
  if (Rc < minRc) {
    warnings.push({
      code: "Darc-too-small",
      message: `Bend diameter increased to ${(2 * minRc * 1000).toFixed(1)}mm — cannot be tighter than the pipe's own diameter.`,
    });
    Rc = minRc;
  }

  const minLin = Math.max(0.02 * d, 0.0005);
  const maxRc = Math.max(d - D / 2 - minLin, minRc);
  if (Rc > maxRc) {
    warnings.push({
      code: "Darc-too-large",
      message: `Bend diameter clamped to ${(2 * maxRc * 1000).toFixed(1)}mm — the U-turn arc (including pipe wall) cannot extend past the block's depth.`,
    });
    Rc = maxRc;
  }

  Darc = 2 * Rc;
  const Lin = computeStraightRunLength(d, Rc, D);
  const Lout = Lin;

  return {
    params: { w, h, d, N, s, Darc, Rc, Lin, Lout, D, Q, eps },
    warnings,
  };
}
