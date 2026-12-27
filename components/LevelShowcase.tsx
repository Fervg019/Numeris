"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  MotionConfig,
  motion,
  useInView,
  useScroll,
  useTransform,
  type Variants,
} from "motion/react";
import { SmoothScroll } from "./SmoothScroll";
import { jumpPageTo, scrollPageTo } from "@/lib/smooth-scroll";

type LevelKey = "o" | "add" | "a" | "f";
type Mode = "light" | "dark";
type ColorVar =
  | "--bg"
  | "--bg-deep"
  | "--sheet"
  | "--ink"
  | "--muted"
  | "--faint"
  | "--line"
  | "--line-soft"
  | "--accent"
  | "--accent-ink"
  | "--accent-soft"
  | "--second"
  | "--second-soft";

type Level = {
  key: LevelKey;
  index: string;
  code: string;
  stage: string;
  title: string;
  kicker: string;
  blurb: string;
  topics: string[];
  open: boolean;
  facts: string[];
  cta: string;
  waitValue?: string;
  emblem: "parabola" | "wave" | "curve" | "boss";
};

const LEVEL_KEYS: LevelKey[] = ["o", "add", "a", "f"];

/* The four palettes for light and dark mode, kept in step with the
   html[data-theme] blocks in globals.css and levels.css. */
const COLOR_VARS: ColorVar[] = [
  "--bg",
  "--bg-deep",
  "--sheet",
  "--ink",
  "--muted",
  "--faint",
  "--line",
  "--line-soft",
  "--accent",
  "--accent-ink",
  "--accent-soft",
  "--second",
  "--second-soft",
];

const THEME_HEX: Record<Mode, Record<LevelKey, Record<ColorVar, string>>> = {
  light: {
    o: {
      "--bg": "#f4efe4",
      "--bg-deep": "#ece5d6",
      "--sheet": "#fffdf7",
      "--ink": "#1a1813",
      "--muted": "#6e6756",
      "--faint": "#6f6857",
      "--line": "#d9cfba",
      "--line-soft": "#e9e1d1",
      "--accent": "#1d4b39",
      "--accent-ink": "#fffdf7",
      "--accent-soft": "#e3ece5",
      "--second": "#a8492a",
      "--second-soft": "#f6e7dd",
    },
    add: {
      "--bg": "#eef0f7",
      "--bg-deep": "#e5e8f2",
      "--sheet": "#fbfbff",
      "--ink": "#14162e",
      "--muted": "#5a5e7c",
      "--faint": "#636788",
      "--line": "#cbd0e2",
      "--line-soft": "#dfe3ef",
      "--accent": "#33307a",
      "--accent-ink": "#fbfbff",
      "--accent-soft": "#e4e3f4",
      "--second": "#96690f",
      "--second-soft": "#f5ecd8",
    },
    a: {
      "--bg": "#e9e9e7",
      "--bg-deep": "#dedfdd",
      "--sheet": "#ffffff",
      "--ink": "#121418",
      "--muted": "#545960",
      "--faint": "#60656d",
      "--line": "#c3c5c7",
      "--line-soft": "#dadcdd",
      "--accent": "#8a3c1c",
      "--accent-ink": "#ffffff",
      "--accent-soft": "#f0e1d7",
      "--second": "#27465a",
      "--second-soft": "#dde7eb",
    },
    f: {
      "--bg": "#0b0c0b",
      "--bg-deep": "#101210",
      "--sheet": "#141614",
      "--ink": "#ecebe3",
      "--muted": "#9a9d92",
      "--faint": "#95988d",
      "--line": "#2b2f29",
      "--line-soft": "#21241f",
      "--accent": "#c9f04a",
      "--accent-ink": "#101208",
      "--accent-soft": "#232a15",
      "--second": "#e7e3d3",
      "--second-soft": "#242520",
    },
  },
  dark: {
    o: {
      "--bg": "#0f1411",
      "--bg-deep": "#0a0e0c",
      "--sheet": "#151b17",
      "--ink": "#e8efe8",
      "--muted": "#9aab9e",
      "--faint": "#84968a",
      "--line": "#27342c",
      "--line-soft": "#1c2720",
      "--accent": "#7fcfa4",
      "--accent-ink": "#07130d",
      "--accent-soft": "#16261d",
      "--second": "#e3916c",
      "--second-soft": "#2e2118",
    },
    add: {
      "--bg": "#0d0e1c",
      "--bg-deep": "#090a14",
      "--sheet": "#141629",
      "--ink": "#e8e9f8",
      "--muted": "#9a9dbd",
      "--faint": "#8588a8",
      "--line": "#272b4c",
      "--line-soft": "#1a1d36",
      "--accent": "#9aa0ff",
      "--accent-ink": "#0a0b20",
      "--accent-soft": "#1c1f3e",
      "--second": "#e0b25a",
      "--second-soft": "#2c2415",
    },
    a: {
      "--bg": "#131211",
      "--bg-deep": "#0c0b0a",
      "--sheet": "#1a1817",
      "--ink": "#f0ece6",
      "--muted": "#b0a69c",
      "--faint": "#948a80",
      "--line": "#332d29",
      "--line-soft": "#241f1c",
      "--accent": "#e88a5a",
      "--accent-ink": "#1a0d06",
      "--accent-soft": "#2c1c13",
      "--second": "#7aa4bd",
      "--second-soft": "#16232c",
    },
    f: {
      "--bg": "#0b0c0b",
      "--bg-deep": "#101210",
      "--sheet": "#141614",
      "--ink": "#ecebe3",
      "--muted": "#9a9d92",
      "--faint": "#95988d",
      "--line": "#2b2f29",
      "--line-soft": "#21241f",
      "--accent": "#c9f04a",
      "--accent-ink": "#101208",
      "--accent-soft": "#232a15",
      "--second": "#e7e3d3",
      "--second-soft": "#242520",
    },
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildRgb(mode: Mode): Record<LevelKey, Record<ColorVar, [number, number, number]>> {
  const out = {} as Record<LevelKey, Record<ColorVar, [number, number, number]>>;
  for (const key of LEVEL_KEYS) {
    const palette = {} as Record<ColorVar, [number, number, number]>;
    for (const name of COLOR_VARS) palette[name] = hexToRgb(THEME_HEX[mode][key][name]);
    out[key] = palette;
  }
  return out;
}

const THEME_RGB: Record<Mode, Record<LevelKey, Record<ColorVar, [number, number, number]>>> = {
  light: buildRgb("light"),
  dark: buildRgb("dark"),
};

const LEVELS: Level[] = [
  {
    key: "o",
    index: "01",
    code: "4024",
    stage: "O Level Math",
    title: "O Level Math",
    kicker: "The starting line · Paper 4024",
    blurb:
      "Everything you need for Papers 1 and 2, in one calm place. Every topic comes as short, sharp questions with a hint, full working, and marking that shows where each mark comes from.",
    topics: [
      "Algebra",
      "Number",
      "Geometry",
      "Mensuration",
      "Trigonometry",
      "Statistics",
      "Probability",
      "Kinematics",
      "Sets",
    ],
    open: true,
    facts: [],
    cta: "Start practising",
    emblem: "parabola",
  },
  {
    key: "add",
    index: "02",
    code: "4037",
    stage: "Add Math",
    title: "Add Math",
    kicker: "The bridge · Paper 4037",
    blurb:
      "The step between O Level and A Level. Harder algebra, new functions, vectors and a first taste of calculus, with every question broken into marks you can follow.",
    topics: [
      "Quadratics",
      "Functions",
      "Indices & surds",
      "Logarithms",
      "Binomial theorem",
      "Vectors",
      "Trigonometry",
      "Calculus",
    ],
    open: false,
    facts: ["15 topics planned", "Papers 1 & 2", "4037"],
    cta: "Join the waitlist",
    waitValue: "Add Maths (4037)",
    emblem: "wave",
  },
  {
    key: "a",
    index: "03",
    code: "9709",
    stage: "A Level Math",
    title: "A Level Math",
    kicker: "The long climb · Paper 9709",
    blurb:
      "Pure maths, mechanics and probability in one place. Questions get longer, ideas get deeper, and every single step still earns its own mark.",
    topics: [
      "Pure 1",
      "Pure 2",
      "Pure 3",
      "Mechanics",
      "Probability & statistics",
      "Differentiation",
      "Integration",
      "Vectors",
    ],
    open: false,
    facts: ["3 papers", "Pure · Mechanics", "Probability & statistics"],
    cta: "Join the waitlist",
    waitValue: "A Level Mathematics (9709)",
    emblem: "curve",
  },
  {
    key: "f",
    index: "04",
    code: "9231",
    stage: "Further Math",
    title: "Further Math",
    kicker: "The final level · Paper 9231",
    blurb:
      "The last door. Further pure, further mechanics and harder probability: matrices, complex numbers, proof and differential equations. Heavy ideas. Deep questions. No shortcuts.",
    topics: [
      "Further pure",
      "Matrices",
      "Complex numbers",
      "Proof",
      "Polar coordinates",
      "Differential equations",
      "Further mechanics",
      "Further probability",
    ],
    open: false,
    facts: ["4 papers", "Further pure", "Mechanics & probability"],
    cta: "Join the waitlist",
    waitValue: "A Level Further Maths (9231)",
    emblem: "boss",
  },
];

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* "Calm" = the device asks for less motion. The page turns and entrances
   still play; only the endless decorative loops rest. */
function useCalmMotion(): boolean {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCalm(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return calm;
}

function prefersDark(): boolean {
  return document.documentElement.dataset.mode === "dark";
}

function setMetaThemeColor(color: string) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
}

function clearTheme() {
  const root = document.documentElement;
  for (const name of COLOR_VARS) root.style.removeProperty(name);
  root.style.removeProperty("--boss");
  root.dataset.theme = "o";
  setMetaThemeColor(prefersDark() ? "#0f1411" : "#f4efe4");
}

/* ------------------------------------------------------------------ hero */

const HERO_STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.11, delayChildren: 0.08 } },
};

const HERO_WORD: Variants = {
  hidden: { y: "118%", rotate: 3 },
  show: { y: "0%", rotate: 0, transition: { duration: 1, ease: EASE } },
};

const GLYPHS: { t: string; left: string; top: string; size: string; drift: number }[] = [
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
];

function Hero({
  totalQuestions,
  totalChapters,
  calm,
}: {
  totalQuestions: number;
  totalChapters: number;
  calm: boolean;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.05]);
  const glyphY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const orbitRotate = useTransform(scrollYProgress, [0, 1], [0, 34]);

  return (
    <section className="hero" ref={heroRef} aria-label="Welcome to Numeris">
      <motion.div className="hero-orbit" style={{ rotate: orbitRotate }} aria-hidden="true">
        <svg viewBox="0 0 720 720" fill="none">
          <circle className="o-ring" cx="360" cy="360" r="352" />
          <circle className="o-ring" cx="360" cy="360" r="286" />
          <circle className="o-dash" cx="360" cy="360" r="230" />
          <circle className="o-ring" cx="360" cy="360" r="120" opacity="0.6" />
        </svg>
      </motion.div>

      <motion.div className="hero-glyphs" style={{ y: glyphY }} aria-hidden="true">
        {GLYPHS.map((glyph, i) => (
          <motion.span
            key={glyph.t}
            className="hero-glyph"
            style={{ left: glyph.left, top: glyph.top, fontSize: glyph.size }}
            initial={calm ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={
              calm
                ? { opacity: 0.42 }
                : {
                    opacity: 0.42,
                    y: [14, glyph.drift * 0.4, 0],
                    rotate: [glyph.drift * 0.5, 0, glyph.drift],
                  }
            }
            transition={
              calm
                ? { duration: 0.9, delay: 0.4 + i * 0.05, ease: "easeOut" }
                : {
                    opacity: { duration: 1.2, delay: 0.5 + i * 0.07, ease: "easeOut" },
                    y: {
                      duration: 8 + (i % 4) * 1.3,
                      repeat: Infinity,
                      repeatType: "mirror",
                      ease: "easeInOut",
                      delay: 0.5 + i * 0.07,
                    },
                    rotate: {
                      duration: 9 + (i % 3) * 1.5,
                      repeat: Infinity,
                      repeatType: "mirror",
                      ease: "easeInOut",
                      delay: 0.5 + i * 0.07,
                    },
                  }
            }
          >
            {glyph.t}
          </motion.span>
        ))}
      </motion.div>

      <motion.div className="hero-copy" style={{ y: copyY, opacity: copyOpacity }}>
        <motion.h1
          className="hero-title"
          aria-label="Welcome to Numeris"
          variants={HERO_STAGGER}
          initial="hidden"
          animate="show"
        >
          <span className="ht-line ht-line-small">
            <span className="ht-mask">
              <motion.span className="ht-word" variants={HERO_WORD}>
                Welcome
              </motion.span>
            </span>{" "}
            <span className="ht-mask">
              <motion.span className="ht-word" variants={HERO_WORD}>
                to
              </motion.span>
            </span>
          </span>
          <span className="ht-line ht-line-big">
            <span className="ht-mask">
              <motion.span className="ht-word ht-brand" variants={HERO_WORD}>
                Numeris
              </motion.span>
            </span>
            <svg
              className="ht-swoosh"
              viewBox="0 0 520 30"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <motion.path
                d="M6 22 C 120 6, 300 4, 514 16"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, delay: 0.85, ease: EASE }}
              />
            </svg>
          </span>
        </motion.h1>

        <motion.p
          className="hero-desc"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.55, ease: EASE }}
        >
          From O Level to Further Maths, your search for the right place ends here.
          Topical questions, clear lessons and marking that shows where every mark
          comes from.
        </motion.p>

        <motion.div
          className="hero-actions"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
        >
          <Link className="btn hero-btn" href="/bank" data-sfx="tap">
            Start practising
          </Link>
        </motion.div>

        <motion.p
          className="hero-facts"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
        >
          <span>
            <b>{totalQuestions.toLocaleString("en-GB")}</b> questions
          </span>
          <span>
            <b>{totalChapters}</b> chapters
          </span>
        </motion.p>
      </motion.div>
    </section>
  );
}

/* --------------------------------------------- floating symbols, by level */

type SymbolSpec = {
  t: string;
  left: number;
  top: number;
  size: string;
  drift: number;
  rot: number;
  dur: number;
  tint?: "accent";
};

/* The symbols grow denser and more advanced at every level. */
const SYMBOLS: Record<LevelKey, SymbolSpec[]> = {
  o: [
    { t: "π", left: 5, top: 14, size: "clamp(28px, 3.4vw, 54px)", drift: 18, rot: 10, dur: 9 },
    { t: "x²", left: 89, top: 20, size: "clamp(22px, 2.6vw, 40px)", drift: 15, rot: -8, dur: 10 },
    { t: "+", left: 88, top: 66, size: "clamp(26px, 3vw, 46px)", drift: 14, rot: 12, dur: 8.5 },
    { t: "√x", left: 6, top: 72, size: "clamp(24px, 2.8vw, 44px)", drift: 16, rot: -9, dur: 11 },
    { t: "a² + b² = c²", left: 9, top: 89, size: "clamp(13px, 1.2vw, 17px)", drift: 10, rot: 3, dur: 12 },
    { t: "θ", left: 70, top: 7, size: "clamp(18px, 2vw, 30px)", drift: 12, rot: 8, dur: 9.5 },
    { t: "÷", left: 42, top: 92, size: "clamp(20px, 2.2vw, 34px)", drift: 12, rot: -6, dur: 10.5 },
    { t: "%", left: 27, top: 9, size: "clamp(16px, 1.8vw, 26px)", drift: 10, rot: 9, dur: 9 },
    { t: "3.14", left: 93, top: 42, size: "clamp(13px, 1.3vw, 19px)", drift: 12, rot: -4, dur: 11 },
  ],
  add: [
    { t: "log₂ x", left: 4, top: 12, size: "clamp(16px, 1.8vw, 28px)", drift: 16, rot: -6, dur: 10 },
    { t: "sin θ", left: 84, top: 9, size: "clamp(18px, 2vw, 32px)", drift: 16, rot: 8, dur: 9.5, tint: "accent" },
    { t: "aⁿ", left: 11, top: 66, size: "clamp(22px, 2.4vw, 38px)", drift: 14, rot: 9, dur: 11 },
    { t: "√(b² − 4ac)", left: 60, top: 91, size: "clamp(13px, 1.3vw, 19px)", drift: 12, rot: -3, dur: 12 },
    { t: "tan⁻¹ x", left: 81, top: 80, size: "clamp(15px, 1.6vw, 24px)", drift: 14, rot: 5, dur: 10.5 },
    { t: "Σ", left: 90, top: 40, size: "clamp(26px, 3vw, 46px)", drift: 18, rot: -8, dur: 9, tint: "accent" },
    { t: "ln x", left: 22, top: 92, size: "clamp(16px, 1.7vw, 26px)", drift: 12, rot: 4, dur: 11.5 },
    { t: "|v|", left: 47, top: 8, size: "clamp(16px, 1.8vw, 26px)", drift: 12, rot: -7, dur: 9 },
    { t: "cos θ", left: 5, top: 40, size: "clamp(15px, 1.6vw, 24px)", drift: 14, rot: 6, dur: 10 },
    { t: "2ˣ", left: 70, top: 16, size: "clamp(16px, 1.8vw, 28px)", drift: 14, rot: -5, dur: 10.5 },
    { t: "°", left: 34, top: 86, size: "clamp(18px, 2vw, 30px)", drift: 12, rot: 10, dur: 9.5 },
  ],
  a: [
    { t: "dy/dx", left: 4, top: 11, size: "clamp(20px, 2.4vw, 38px)", drift: 16, rot: -6, dur: 10, tint: "accent" },
    { t: "∫ x² dx", left: 76, top: 8, size: "clamp(18px, 2vw, 32px)", drift: 16, rot: 7, dur: 9.5 },
    { t: "lim(x→0) sin x / x", left: 44, top: 92, size: "clamp(12px, 1.2vw, 17px)", drift: 12, rot: -3, dur: 12 },
    { t: "Σ n²", left: 88, top: 34, size: "clamp(18px, 2vw, 32px)", drift: 16, rot: -8, dur: 10 },
    { t: "eˣ", left: 4, top: 56, size: "clamp(22px, 2.4vw, 38px)", drift: 14, rot: 8, dur: 11 },
    { t: "∫₀¹ x dx", left: 82, top: 84, size: "clamp(14px, 1.5vw, 22px)", drift: 14, rot: 4, dur: 10.5 },
    { t: "d²y/dx²", left: 28, top: 7, size: "clamp(15px, 1.6vw, 24px)", drift: 12, rot: 6, dur: 10 },
    { t: "Δx → 0", left: 68, top: 66, size: "clamp(14px, 1.4vw, 21px)", drift: 14, rot: -5, dur: 11.5 },
    { t: "n! / (r!(n−r)!)", left: 7, top: 86, size: "clamp(12px, 1.2vw, 17px)", drift: 12, rot: 3, dur: 12 },
    { t: "√(1 − x²)", left: 90, top: 58, size: "clamp(15px, 1.5vw, 22px)", drift: 14, rot: -6, dur: 10 },
    { t: "logₐ x", left: 24, top: 74, size: "clamp(15px, 1.5vw, 23px)", drift: 14, rot: 5, dur: 9.5 },
    { t: "∑ 1/r!", left: 52, top: 8, size: "clamp(15px, 1.6vw, 24px)", drift: 12, rot: -7, dur: 9, tint: "accent" },
  ],
  f: [
    { t: "det(A − λI) = 0", left: 4, top: 10, size: "clamp(13px, 1.4vw, 21px)", drift: 16, rot: -5, dur: 10, tint: "accent" },
    { t: "e^(iπ) + 1 = 0", left: 71, top: 7, size: "clamp(14px, 1.5vw, 23px)", drift: 16, rot: 6, dur: 9.5 },
    { t: "∂²u/∂t² = c²∇²u", left: 39, top: 92, size: "clamp(12px, 1.2vw, 18px)", drift: 12, rot: -3, dur: 12 },
    { t: "∮ F · dr", left: 86, top: 37, size: "clamp(18px, 2vw, 32px)", drift: 16, rot: 8, dur: 10 },
    { t: "z = re^(iθ)", left: 4, top: 47, size: "clamp(14px, 1.5vw, 23px)", drift: 14, rot: -6, dur: 10.5 },
    { t: "lim(n→∞) (1 + 1/n)ⁿ = e", left: 47, top: 82, size: "clamp(12px, 1.15vw, 17px)", drift: 12, rot: 4, dur: 12 },
    { t: "∑ₙ₌₁^∞ 1/n² = π²/6", left: 5, top: 80, size: "clamp(13px, 1.3vw, 20px)", drift: 14, rot: 5, dur: 11.5 },
    { t: "∫₀^∞ e^(−x²) dx = √π/2", left: 61, top: 68, size: "clamp(12px, 1.2vw, 18px)", drift: 14, rot: -4, dur: 11 },
    { t: "∇ × F", left: 90, top: 60, size: "clamp(16px, 1.8vw, 27px)", drift: 14, rot: -7, dur: 10, tint: "accent" },
    { t: "A v = λ v", left: 24, top: 6, size: "clamp(14px, 1.5vw, 23px)", drift: 12, rot: 6, dur: 9.5 },
    { t: "Γ(z) = ∫₀^∞ t^(z−1)e^(−t) dt", left: 17, top: 66, size: "clamp(12px, 1.15vw, 17px)", drift: 14, rot: -3, dur: 12 },
    { t: "ε–δ", left: 70, top: 20, size: "clamp(16px, 1.8vw, 27px)", drift: 14, rot: 8, dur: 10 },
    { t: "iħ ∂ψ/∂t", left: 91, top: 20, size: "clamp(13px, 1.4vw, 21px)", drift: 12, rot: -5, dur: 10.5 },
    { t: "arg(z) = θ", left: 80, top: 90, size: "clamp(13px, 1.4vw, 21px)", drift: 14, rot: 4, dur: 11 },
    { t: "M = [a b; c d]", left: 38, top: 6, size: "clamp(12px, 1.2vw, 18px)", drift: 12, rot: -4, dur: 9.5 },
  ],
};

function Symbols({ level }: { level: LevelKey }) {
  return (
    <div className="lv-symbols" aria-hidden="true">
      {SYMBOLS[level].map((symbol, i) => (
        <span
          key={`${level}-${i}`}
          className={`lv-symbol${symbol.tint === "accent" ? " is-accent" : ""}`}
          style={
            {
              left: `${symbol.left}%`,
              top: `${symbol.top}%`,
              fontSize: symbol.size,
              "--dx": `${symbol.drift * 0.35}px`,
              "--dy": `${symbol.drift}px`,
              "--rot": `${symbol.rot}deg`,
              "--dur": `${symbol.dur}s`,
              "--delay": `${(i % 5) * 0.35}s`,
            } as CSSProperties
          }
        >
          {symbol.t}
        </span>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- emblems */

function BossEmblem() {
  return (
    <svg viewBox="0 0 240 150" fill="none">
      <circle cx="120" cy="75" r="64" stroke="var(--lv-line)" strokeWidth="1" />
      <g className="boss-orbit">
        <circle
          cx="120"
          cy="75"
          r="52"
          stroke="var(--lv-accent)"
          strokeWidth="1.4"
          strokeDasharray="4 9"
          opacity="0.85"
        />
        <polygon
          points="120,23 164,75 120,127 76,75"
          stroke="var(--lv-accent)"
          strokeWidth="1.1"
          opacity="0.55"
        />
        <circle cx="120" cy="23" r="3.4" fill="var(--lv-accent)" />
      </g>
      <g className="boss-core">
        <polygon
          points="120,46 144,75 120,104 96,75"
          fill="var(--lv-accent)"
          fillOpacity="0.14"
          stroke="var(--lv-accent)"
          strokeWidth="1.6"
        />
      </g>
      <circle cx="120" cy="75" r="20" stroke="var(--lv-accent)" strokeWidth="1" opacity="0.55" />
      <circle cx="120" cy="75" r="7.5" fill="var(--lv-accent)" />
    </svg>
  );
}

function Emblem({ kind }: { kind: Level["emblem"] }) {
  if (kind === "boss") return <BossEmblem />;
  if (kind === "parabola") {
    return (
      <svg viewBox="0 0 240 150" fill="none">
        <line className="em-axis" x1="14" y1="122" x2="226" y2="122" />
        <line className="em-axis" x1="120" y1="12" x2="120" y2="136" />
        <path className="em-fill" d="M36 122 Q120 -60 204 122 Z" />
        <path className="em-line" d="M36 122 Q120 -60 204 122" />
        <line className="em-soft" x1="78" y1="54" x2="78" y2="122" />
        <circle className="em-dot" cx="78" cy="54" r="4.5" />
        <circle className="em-dot" cx="120" cy="31" r="4.5" />
        <circle className="em-dot" cx="156" cy="77" r="4.5" />
      </svg>
    );
  }
  if (kind === "wave") {
    return (
      <svg viewBox="0 0 240 150" fill="none">
        <line className="em-axis" x1="10" y1="75" x2="230" y2="75" />
        <line className="em-axis" x1="24" y1="16" x2="24" y2="134" />
        <path
          className="em-line"
          d="M26 75 C 40 22, 54 22, 68 75 S 96 128, 110 75 S 138 22, 152 75 S 180 128, 194 75 S 218 30, 228 52"
        />
        <line className="em-soft" x1="68" y1="32" x2="68" y2="75" />
        <line className="em-soft" x1="152" y1="32" x2="152" y2="75" />
        <circle className="em-dot" cx="47" cy="47" r="4.5" />
        <circle className="em-dot" cx="131" cy="103" r="4.5" />
        <circle className="em-dot" cx="194" cy="75" r="4.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 150" fill="none">
      <line className="em-axis" x1="14" y1="132" x2="228" y2="132" />
      <line className="em-axis" x1="22" y1="12" x2="22" y2="132" />
      <path className="em-fill" d="M20 120 C 70 120, 92 22, 220 22 L220 132 L20 132 Z" />
      <path className="em-line" d="M20 120 C 70 120, 92 22, 220 22" />
      <line className="em-line" x1="40" y1="116" x2="150" y2="19" opacity="0.75" />
      <line className="em-soft" x1="91" y1="71" x2="91" y2="132" />
      <line className="em-soft" x1="22" y1="71" x2="91" y2="71" />
      <circle className="em-dot" cx="91" cy="71" r="4.5" />
    </svg>
  );
}

/* ----------------------------------------------------------------- panels */

const PANEL_STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const PANEL_RISE: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

const POSTER_IN: Variants = {
  hidden: { opacity: 0, y: 40, scale: 0.965, rotate: 1.4 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: { duration: 0.8, ease: EASE },
  },
};

function Panel({
  level,
  onWaitlist,
}: {
  level: Level;
  onWaitlist: (value: string) => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  /* Viewport detection with Motion's useInView: the copy animates in as the
     panel slides into view and rests when it is off screen. */
  const inView = useInView(panelRef, { amount: 0.5 });
  const on = inView;
  const isBoss = level.key === "f";

  /* Split the title into characters and lift them in with GSAP SplitText. */
  useEffect(() => {
    if (!on || !titleRef.current) return;
    let cancelled = false;
    let split: { chars: Element[]; revert: () => void } | null = null;
    let anim: { kill: () => void } | null = null;

    (async () => {
      const [{ gsap }, { SplitText }] = await Promise.all([
        import("gsap"),
        import("gsap/SplitText"),
      ]);
      if (cancelled || !titleRef.current) return;
      gsap.registerPlugin(SplitText);
      const made = SplitText.create(titleRef.current, {
        type: "chars,words",
        mask: "chars",
        aria: "auto",
      });
      split = made;
      anim = gsap.fromTo(
        made.chars,
        { yPercent: 116 },
        {
          yPercent: 0,
          duration: 0.9,
          ease: "power4.out",
          stagger: 0.028,
          overwrite: true,
        }
      );
    })();

    return () => {
      cancelled = true;
      anim?.kill();
      split?.revert();
    };
  }, [on]);

  return (
    <article
      ref={panelRef}
      className={`lv-panel${on ? " on" : ""}`}
      data-level={level.key}
      aria-label={`Level ${level.index}: ${level.title}`}
    >
      <span className="lv-mark" aria-hidden="true">
        {level.index}
      </span>

      <Symbols level={level.key} />

      {isBoss ? (
        <>
          <div className="lv-boss-aura" aria-hidden="true" />
          <div className="lv-vignette" aria-hidden="true" />
        </>
      ) : null}

      <div className="lv-inner shell">
        <motion.div
          className="lv-copy"
          variants={PANEL_STAGGER}
          initial="hidden"
          animate={on ? "show" : "hidden"}
        >
          <motion.p className="lv-kicker" variants={PANEL_RISE}>
            {level.kicker}
          </motion.p>

          <h2 className="lv-title" ref={titleRef}>
            {level.title}
          </h2>

          <motion.p className="lv-desc" variants={PANEL_RISE}>
            {level.blurb}
          </motion.p>

          <motion.ul className="lv-topics" variants={PANEL_RISE}>
            {level.topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </motion.ul>

          <motion.div className="lv-actions" variants={PANEL_RISE}>
            {level.open ? (
              <Link className="btn" href="/bank" data-sfx="tap">
                {level.cta}
              </Link>
            ) : (
              <button
                type="button"
                className="btn"
                data-sfx="tap"
                onClick={() => onWaitlist(level.waitValue ?? "")}
              >
                {level.cta}
              </button>
            )}
          </motion.div>
        </motion.div>

        <div className="lv-poster-wrap" aria-hidden="true">
          <motion.div
            className="lv-poster"
            variants={POSTER_IN}
            initial="hidden"
            animate={on ? "show" : "hidden"}
          >
            <div className="lv-poster-top">
              <span>numeris</span>
              <span>Level {level.index}</span>
            </div>
            <p className="lv-poster-code">{level.code}</p>
            <p className="lv-poster-label">{level.stage} · Cambridge</p>
            <div className="lv-emblem">
              <Emblem kind={level.emblem} />
            </div>
            <ul className="lv-poster-facts">
              {level.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------- showcase */

export function LevelShowcase({
  totalQuestions,
  totalChapters,
}: {
  totalQuestions: number;
  totalChapters: number;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  const lastProgressRef = useRef(0);
  const liveRef = useRef(false);
  const settledRef = useRef(0);
  const [active, setActive] = useState(0);
  const calm = useCalmMotion();

  const levels = useMemo<Level[]>(
    () =>
      LEVELS.map((level) =>
        level.key === "o"
          ? {
              ...level,
              facts: [
                `${totalChapters} chapters`,
                `${totalQuestions.toLocaleString("en-GB")} questions`,
                "Papers 1 & 2",
              ],
            }
          : level
      ),
    [totalQuestions, totalChapters]
  );

  /* 0 = O Level Math, 3 = Further Math. The page palette blends between them,
     using the light or the dark set of palettes for the reader's mode. */
  const applyProgress = useCallback((progress: number) => {
    const root = document.documentElement;
    const mode: Mode = root.dataset.mode === "dark" ? "dark" : "light";
    const palette = THEME_RGB[mode];
    const max = LEVELS.length - 1;
    const t = Math.max(0, Math.min(1, progress)) * max;
    const clamped = Math.min(max - 0.0001, t);
    const i = Math.floor(clamped);
    const f = clamped - i;
    const from = palette[LEVEL_KEYS[i]];
    const to = palette[LEVEL_KEYS[i + 1]];

    for (const name of COLOR_VARS) {
      const a = from[name];
      const b = to[name];
      root.style.setProperty(
        name,
        `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)} ${Math.round(
          a[1] + (b[1] - a[1]) * f
        )} ${Math.round(a[2] + (b[2] - a[2]) * f)})`
      );
    }

    const boss = Math.max(0, Math.min(1, (t - 2.2) / 0.8));
    root.style.setProperty("--boss", String(boss));

    const nearest = Math.min(max, Math.round(t));
    if (root.dataset.theme !== LEVEL_KEYS[nearest]) {
      root.dataset.theme = LEVEL_KEYS[nearest];
    }
    setMetaThemeColor(THEME_HEX[mode][LEVEL_KEYS[nearest]]["--bg"]);
    setActive((prev) => (prev === nearest ? prev : nearest));
  }, []);

  useEffect(() => {
    let cancelled = false;
    let revert: (() => void) | null = null;
    const sectionEl = sectionRef.current;

    const onMode = () => {
      if (liveRef.current) applyProgress(lastProgressRef.current);
      else clearTheme();
    };
    window.addEventListener("numeris-mode", onMode);

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const section = sectionRef.current;
      const sticky = stickyRef.current;
      const track = trackRef.current;
      if (!section || !sticky || !track) return;

      const mm = gsap.matchMedia();
      revert = () => mm.revert();

      const paintFill = (progress: number) => {
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
        }
      };

      /* Desktop: CSS sticky holds the stage on screen while vertical scroll
         turns the track horizontally. Arrows jump straight to a level. */
      mm.add("(min-width: 900px)", () => {
        const panels = gsap.utils.toArray<HTMLElement>(".lv-panel", track);
        const MAX = panels.length - 1;
        const getDist = () => Math.max(0, track.scrollWidth - sticky.clientWidth);
        const size = () => {
          section.style.height = `${sticky.clientHeight + getDist()}px`;
        };
        size();

        const setters = panels.map((panel) => {
          const mark = panel.querySelector<HTMLElement>(".lv-mark");
          const poster = panel.querySelector<HTMLElement>(".lv-poster-wrap");
          const symbols = panel.querySelector<HTMLElement>(".lv-symbols");
          return {
            mark: mark ? gsap.quickSetter(mark, "xPercent") : null,
            poster: poster ? gsap.quickSetter(poster, "yPercent") : null,
            symbols: symbols ? gsap.quickSetter(symbols, "xPercent") : null,
          };
        });

        /* Gentle parallax for the watermark, poster and symbols, eased by the
           scrub below so the layers trail the track. */
        const drift = (progress: number) => {
          const pos = Math.max(0, Math.min(MAX, progress * MAX));
          panels.forEach((_, i) => {
            const local = Math.max(-1.4, Math.min(1.4, pos - i));
            setters[i].mark?.(local * 7);
            setters[i].poster?.(local * 5);
            setters[i].symbols?.(local * -4);
          });
        };

        const paint = (progress: number) => {
          const p = Math.max(0, Math.min(1, progress));
          lastProgressRef.current = p;
          liveRef.current = true;
          applyProgress(p);
          paintFill(p);
          drift(p);
        };

        const tween = gsap.to(track, {
          x: () => -getDist(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => "+=" + getDist(),
            scrub: 0.5,
            invalidateOnRefresh: true,
            onUpdate: (self) => paint(self.progress),
            onRefresh: (self) => paint(self.progress),
            onLeaveBack: () => {
              liveRef.current = false;
              settledRef.current = 0;
              clearTheme();
            },
            /* When a scroll gesture ends, rest on a whole level. A short
               nudge snaps back; a clear move turns to the next level in that
               direction, so one solid wheel step changes the page. */
            onScrubComplete: (self) => {
              if (!self.isActive) return;
              const q = Math.max(0, Math.min(1, self.progress));
              const pos = q * MAX;
              const settled = settledRef.current;
              const TURN = 0.12;
              let target = settled;
              if (pos > settled + TURN) {
                target = Math.min(MAX, Math.max(settled + 1, Math.round(pos)));
              } else if (pos < settled - TURN) {
                target = Math.max(0, Math.min(settled - 1, Math.round(pos)));
              }
              const exact = target / MAX;
              if (Math.abs(q - exact) < 0.004) {
                settledRef.current = target;
                return;
              }
              const top = section.getBoundingClientRect().top + window.scrollY;
              settledRef.current = target;
              scrollPageTo(top + exact * getDist(), { duration: 0.75 });
            },
          },
        });

        /* The theme holds on Further Math while the stage scrolls away, then
           returns to the site palette once the waitlist arrives. */
        ScrollTrigger.create({
          trigger: document.getElementById("waitlist") ?? section,
          start: "top 82%",
          onEnter: () => {
            liveRef.current = false;
            settledRef.current = 0;
            clearTheme();
          },
          onLeaveBack: () => {
            liveRef.current = true;
            settledRef.current = MAX;
            paint(1);
          },
        });

        /* Re-measure whenever the viewport or the track changes size, and keep
           the reader on the same level through the resize. */
        let raf = 0;
        const onResize = () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            size();
            if (liveRef.current) {
              const top = section.getBoundingClientRect().top + window.scrollY;
              const index = Math.max(0, Math.min(MAX, settledRef.current));
              jumpPageTo(top + (index / MAX) * getDist());
            }
            ScrollTrigger.refresh();
          });
        };
        const ro = new ResizeObserver(onResize);
        ro.observe(sticky);
        ro.observe(track);
        window.addEventListener("resize", onResize);

        document.fonts?.ready
          .then(() => {
            if (!cancelled) {
              size();
              ScrollTrigger.refresh();
            }
          })
          .catch(() => {});

        return () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          window.removeEventListener("resize", onResize);
          tween.kill();
          section.style.height = "";
          liveRef.current = false;
          clearTheme();
        };
      });

      /* Small screens: a native horizontal swipe with scroll-snap and the
         same gradual palette change. */
      mm.add("(max-width: 899px)", () => {
        const onScroll = () => {
          const max = sticky.scrollWidth - sticky.clientWidth;
          const p = max > 0 ? sticky.scrollLeft / max : 0;
          lastProgressRef.current = p;
          liveRef.current = true;
          applyProgress(p);
          paintFill(p);
        };
        sticky.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        onScroll();
        return () => {
          sticky.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onScroll);
          liveRef.current = false;
        };
      });
    })();

    return () => {
      cancelled = true;
      window.removeEventListener("numeris-mode", onMode);
      revert?.();
      if (sectionEl) sectionEl.style.height = "";
      liveRef.current = false;
      clearTheme();
    };
  }, [applyProgress]);

  const goTo = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!section || !sticky || !track) return;
    const pages = LEVELS.length - 1;

    /* Narrow screens scroll the stage itself. */
    if (window.matchMedia("(max-width: 899px)").matches) {
      const max = sticky.scrollWidth - sticky.clientWidth;
      sticky.scrollTo({
        left: (max * clamped) / pages,
        behavior: "smooth",
      });
      return;
    }

    const dist = Math.max(0, track.scrollWidth - sticky.clientWidth);
    const top = section.getBoundingClientRect().top + window.scrollY;
    settledRef.current = clamped;
    scrollPageTo(top + (clamped / pages) * dist, { duration: 0.95 });
  }, []);

  const goWaitlist = useCallback((value: string) => {
    if (!value) return;
    window.dispatchEvent(new CustomEvent("numeris:waitlist", { detail: value }));
    const target = document.getElementById("waitlist");
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY;
    scrollPageTo(top, { duration: 1.2 });
  }, []);

  const prev = levels[active - 1];
  const next = levels[active + 1];

  return (
    <MotionConfig reducedMotion="never">
      <SmoothScroll />
      <Hero totalQuestions={totalQuestions} totalChapters={totalChapters} calm={calm} />

      <section
        className={`levels${calm ? " is-calm" : ""}`}
        id="levels"
        ref={sectionRef}
        aria-label="The four Numeris levels"
      >
        <div className="lv-sticky" ref={stickyRef}>
          <div className="lv-track" ref={trackRef}>
            {levels.map((level) => (
              <Panel key={level.key} level={level} onWaitlist={goWaitlist} />
            ))}
          </div>

          <button
            type="button"
            className="lv-arrow prev"
            aria-label={prev ? `Previous level: ${prev.title}` : "Previous level"}
            disabled={!prev}
            data-sfx="turn"
            onClick={() => goTo(active - 1)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14.5 5 7.5 12l7 7" />
            </svg>
          </button>
          <button
            type="button"
            className="lv-arrow next"
            aria-label={next ? `Next level: ${next.title}` : "Next level"}
            disabled={!next}
            data-sfx="turn"
            onClick={() => goTo(active + 1)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9.5 5l7 7-7 7" />
            </svg>
          </button>

          <div className="lv-progress" aria-hidden="true">
            <span className="lv-progress-count">
              {String(active + 1).padStart(2, "0")} / 0{levels.length}
            </span>
            <span className="lv-progress-line">
              <i ref={fillRef} />
            </span>
          </div>
          <p className="sr-only" aria-live="polite">
            {`Level ${active + 1} of ${levels.length}: ${levels[active].title}`}
          </p>
        </div>
      </section>
    </MotionConfig>
  );
}
