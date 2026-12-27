export const HERO_GLYPHS: { t: string; left: string; top: string; size: string; drift: number }[] = [
  { t: "∑", left: "5%", top: "20%", size: "clamp(28px, 3vw, 46px)", drift: 9 },
  { t: "π", left: "10%", top: "58%", size: "clamp(20px, 2vw, 30px)", drift: -11 },
  { t: "∫", left: "6%", top: "76%", size: "clamp(26px, 3vw, 44px)", drift: 7 },
  { t: "√x", left: "87%", top: "19%", size: "clamp(20px, 2.2vw, 32px)", drift: -8 },
  { t: "∞", left: "90%", top: "45%", size: "clamp(22px, 2.4vw, 36px)", drift: 10 },
  { t: "θ", left: "85%", top: "71%", size: "clamp(20px, 2.2vw, 34px)", drift: -7 },
  { t: "x²", left: "23%", top: "7%", size: "clamp(16px, 1.6vw, 24px)", drift: 8 },
  { t: "Δ", left: "73%", top: "8%", size: "clamp(16px, 1.6vw, 24px)", drift: -9 },
  { t: "a² + b² = c²", left: "11%", top: "90%", size: "clamp(13px, 1.1vw, 16px)", drift: 6 },
  { t: "dy/dx", left: "80%", top: "90%", size: "clamp(13px, 1.1vw, 16px)", drift: -6 },
  { t: "λ", left: "48%", top: "12%", size: "clamp(18px, 1.8vw, 28px)", drift: 5 },
  { t: "eˣ", left: "52%", top: "86%", size: "clamp(18px, 1.8vw, 28px)", drift: -5 },
];

/* Extra equations that sit behind the waitlist card at the page bottom. */
export const BOTTOM_EQUATIONS: {
  t: string;
  left: string;
  top: string;
  size: string;
  drift: number;
}[] = [
  { t: "x = (−b ± √(b² − 4ac)) / 2a", left: "4%", top: "34%", size: "clamp(11px, 1.05vw, 16px)", drift: 4 },
  { t: "sin²θ + cos²θ = 1", left: "62%", top: "36%", size: "clamp(11px, 1.05vw, 16px)", drift: -4 },
  { t: "y = mx + c", left: "30%", top: "64%", size: "clamp(11px, 1.05vw, 16px)", drift: 3 },
  { t: "A = πr²", left: "72%", top: "62%", size: "clamp(11px, 1.05vw, 16px)", drift: -3 },
  { t: "∫ xⁿ dx = xⁿ⁺¹ / (n + 1)", left: "16%", top: "48%", size: "clamp(11px, 1.05vw, 16px)", drift: 4 },
  { t: "V = ⅓πr²h", left: "54%", top: "52%", size: "clamp(11px, 1.05vw, 16px)", drift: -4 },
  { t: "S = 2πrh + 2πr²", left: "8%", top: "70%", size: "clamp(11px, 1.05vw, 16px)", drift: 3 },
  { t: "aⁿ × aᵐ = aⁿ⁺ᵐ", left: "76%", top: "78%", size: "clamp(11px, 1.05vw, 16px)", drift: -3 },
];

export const BOTTOM_GLYPHS = [...HERO_GLYPHS, ...BOTTOM_EQUATIONS];
