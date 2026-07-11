export const NU_WATER_20C = 1.0e-6;
export const RHO_WATER = 998;
export const G = 9.81;
export const K_ENT = 0.5;
export const K_EXIT = 1.0;

export const RE_LAMINAR_MAX = 2300;
export const RE_TURBULENT_MIN = 4000;

export function computeArea(D) {
  return (Math.PI * D * D) / 4;
}

export function computeVelocity(Q, A) {
  return A > 0 ? Q / A : 0;
}

export function computeReynolds(v, D, nu = NU_WATER_20C) {
  return (v * D) / nu;
}

export function frictionLaminar(Re) {
  return 64 / Re;
}

export function frictionTurbulentSwameeJain(Re, D, eps) {
  const term = eps / D / 3.7 + 5.74 / Math.pow(Re, 0.9);
  return 0.25 / Math.pow(Math.log10(term), 2);
}

function frictionTransitionalInterp(Re, D, eps) {
  const fLo = frictionLaminar(RE_LAMINAR_MAX);
  const fHi = frictionTurbulentSwameeJain(RE_TURBULENT_MIN, D, eps);
  const t = (Re - RE_LAMINAR_MAX) / (RE_TURBULENT_MIN - RE_LAMINAR_MAX);
  return fLo + t * (fHi - fLo);
}

export function getFrictionFactor(Re, D, eps) {
  if (!(Re > 0)) return { f: 0, regime: "no-flow" };
  if (Re < RE_LAMINAR_MAX) return { f: frictionLaminar(Re), regime: "laminar" };
  if (Re > RE_TURBULENT_MIN) {
    return { f: frictionTurbulentSwameeJain(Re, D, eps), regime: "turbulent" };
  }
  return { f: frictionTransitionalInterp(Re, D, eps), regime: "transitional" };
}

export function bendLossCoefficientRennels(f, Rc, D, alpha = Math.PI) {
  const rOverD = Rc / D;
  const sinHalf = Math.sin(alpha / 2);
  const term1 = f * alpha * rOverD;
  const term2 = (0.10 + 2.4 * f) * sinHalf;
  const term3 =
    (6.6 * f * (Math.sqrt(sinHalf) + sinHalf)) /
    Math.pow(rOverD, (4 * alpha) / Math.PI);
  return term1 + term2 + term3;
}

export function bendLossCoefficientSwamee(D, Rc, theta = Math.PI) {
  return (0.0733 + 0.923 * Math.pow(D / Rc, 3.5)) * Math.pow(theta, 0.5);
}

export function headLossStraight(f, Lstr, D, v, g = G) {
  return f * (Lstr / D) * (v * v) / (2 * g);
}

export function headLossBend(Kb, v, g = G) {
  return Kb * (v * v) / (2 * g);
}

export function headLossMinor(v, Kent = K_ENT, Kexit = K_EXIT, g = G) {
  return {
    hent: Kent * (v * v) / (2 * g),
    hexit: Kexit * (v * v) / (2 * g),
  };
}

export function pressureDrop(hL, rho = RHO_WATER, g = G) {
  return rho * g * hL;
}

export function computeHeadLoss(params, bendModel = "rennels") {
  const {
    D,
    Q,
    eps,
    Rc,
    Lin,
    Lout,
    N,
    nu = NU_WATER_20C,
    rho = RHO_WATER,
    g = G,
    Kent = K_ENT,
    Kexit = K_EXIT,
  } = params;

  const warnings = [];

  const A = computeArea(D);
  const v = computeVelocity(Q, A);
  const Re = computeReynolds(v, D, nu);
  const { f, regime } = getFrictionFactor(Re, D, eps);

  if (regime === "transitional") {
    warnings.push({
      code: "transitional-regime",
      message:
        "Reynolds number is in the transitional band (2300-4000); friction factor is linearly interpolated as an approximation (no validated formula exists here).",
    });
  }

  const rOverD = D > 0 ? Rc / D : 0;
  if (rOverD < 0.5) {
    warnings.push({
      code: "rOverD-below-0.5",
      message: `Rc/D = ${rOverD.toFixed(2)} is below 0.5 — the Rennels bend formula is being extrapolated outside its validated range.`,
    });
  }

  const KbRennels = bendLossCoefficientRennels(f, Rc, D, Math.PI);
  const KbSwamee = bendLossCoefficientSwamee(D, Rc, Math.PI);
  const KbUsed = bendModel === "swamee" ? KbSwamee : KbRennels;

  const Lstr = Lin + Lout;
  const hf = regime === "no-flow" ? 0 : headLossStraight(f, Lstr, D, v, g);
  const hb = headLossBend(KbUsed, v, g);
  const { hent, hexit } = headLossMinor(v, Kent, Kexit, g);
  const hL = hf + hb + hent + hexit;
  const deltaP = pressureDrop(hL, rho, g);
  const Qtotal = N * Q;

  return {
    A,
    v,
    Re,
    regime,
    f,
    Lstr,
    KbRennels,
    KbSwamee,
    KbUsed,
    bendModel,
    hf,
    hb,
    hent,
    hexit,
    hL,
    deltaP,
    Qtotal,
    warnings,
  };
}
