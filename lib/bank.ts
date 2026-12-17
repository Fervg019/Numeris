import fs from "node:fs";
import path from "node:path";

export type SchemeRow = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
  image?: string;
};

export type Question = {
  n: string;
  marks: number;
  svg: string[];
  text: string;
  answers: SchemeRow[];
};

export type Paper = 1 | 2;

export type Chapter = {
  slug: string;
  folder: string;
  title: string;
  index: number;
  blurb: string;
  paper: Paper;
  questions: Question[];
};

const DIRS: Record<Paper, string> = {
  1: path.join(process.cwd(), "data", "bank"),
  2: path.join(process.cwd(), "data", "bank-p2"),
};

const BLURBS: Record<string, string> = {
  "arithmatics": "Fractions, decimals, order of operations, estimation and the arithmetic Paper 1 expects you to do without a calculator.",
  "circule": "Angle at the centre, angles in the same segment, cyclic quadrilaterals, tangents and the alternate segment theorem.",
  "congruent": "The four congruence tests and the formal language of a proof.",
  "coordinate-geometry": "Gradients, midpoints, lengths and the equation of a straight line.",
  "factorisation": "Common factors, quadratics, the difference of two squares and algebraic fractions.",
  "function": "Function notation, composite and inverse functions, and the graphs that go with them.",
  "graphical-solution": "Solving equations by drawing a line on a grid and reading off the intersection.",
  "graphs-of-functions": "Plotting and recognising quadratic, cubic and reciprocal curves.",
  "hcf-lcm": "Prime factorisation, highest common factor, lowest common multiple and word problems built on them.",
  "indices": "The laws of indices, negative and fractional powers, and numbers written as powers.",
  "kinematics": "Distance–time and speed–time graphs, acceleration, and travel problems.",
  "limits-of-accuracy": "Upper and lower bounds, rounding error, and the effect of rounding on a calculation.",
  "locus": "Constructions and loci: perpendicular bisectors, angle bisectors, circles and shaded regions.",
  "matrices": "Matrix arithmetic, determinants, inverses and matrix transformations.",
  "mensuration": "Perimeter, area, surface area and volume of plane and solid figures.",
  "number-sequences": "Patterns, nth terms, and sequences built from tables or equations.",
  "percentages": "Percentage change, reverse percentages, profit, loss, interest and compound growth.",
  "polygons": "Angle sums, regular polygons, interior and exterior angles.",
  "probablity": "Tree diagrams, mutually exclusive events and probability without replacement.",
  "proportional": "Direct and inverse proportion, rates, best buys and currency.",
  "quadratic-equation": "Factorising, completing the square, the formula and the discriminant.",
  "ratios": "Sharing in a ratio, combining ratios, and map scales.",
  "sets": "Set notation, Venn diagrams, shading regions and counting elements.",
  "shading-inequalities": "Regions defined by linear inequalities, and identifying a region from its inequalities.",
  "significant-figures": "Rounding, estimating with one-significant-figure values, and checking an answer is sensible.",
  "similarity": "Similar triangles, scale factors, and the effect on areas and volumes.",
  "simultaneous-equation": "Elimination, substitution and solving a pair of equations by graph.",
  "standard-form": "A × 10ⁿ notation, calculations in standard form, and normal decimal answers.",
  "statistics": "Mean, median, mode, range, frequency tables, histograms and cumulative frequency.",
  "symmetry": "Lines of symmetry, rotational symmetry and the quadrilateral hierarchy.",
  "time": "Timetables, time differences, and the 12- and 24-hour clock.",
  "transformation": "Translation, reflection, rotation, enlargement and combined transformations.",
  "trigonometry": "Right-angled triangles, bearings, and the sine and cosine rules.",
  "vectors": "Vector notation, addition, scalar multiples and position vectors.",
};

const cache: Partial<Record<Paper, Chapter[]>> = {};
const useCache = process.env.NODE_ENV === "production";

export function chaptersOf(paper: Paper): Chapter[] {
  if (useCache && cache[paper]) return cache[paper]!;
  const dir = DIRS[paper];
  if (!fs.existsSync(dir)) return [];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const chapters = files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
      slug: string;
      folder: string;
      title: string;
      blurb?: string;
      questions: Question[];
    };
    return {
      slug: raw.slug,
      folder: raw.folder,
      title: raw.title,
      index: 0,
      blurb: raw.blurb || BLURBS[raw.slug] || "",
      paper,
      questions: raw.questions,
    } as Chapter;
  });

  chapters
    .sort((a, b) => a.folder.localeCompare(b.folder, "en", { numeric: true }))
    .forEach((c, i) => {
      c.index = i + 1;
    });

  cache[paper] = chapters;
  return chapters;
}

/** Every chapter of every paper, Paper 1 first: for static params. */
export function allChapters(): Chapter[] {
  return [...chaptersOf(1), ...chaptersOf(2)];
}

export function getChapter(slug: string): Chapter | undefined {
  return slug.startsWith("p2-")
    ? chaptersOf(2).find((c) => c.slug === slug)
    : chaptersOf(1).find((c) => c.slug === slug);
}

export function getQuestion(slug: string, n: string) {
  const chapter = getChapter(slug);
  if (!chapter) return null;
  const index = chapter.questions.findIndex((q) => q.n === n);
  if (index < 0) return null;
  return {
    chapter,
    question: chapter.questions[index],
    index,
    prev: index > 0 ? chapter.questions[index - 1] : null,
    next: index < chapter.questions.length - 1 ? chapter.questions[index + 1] : null,
  };
}

export const chapterMarks = (c: Chapter) =>
  c.questions.reduce((s, q) => s + q.marks, 0);

export type Totals = {
  chapters: number;
  questions: number;
  marks: number;
  schemes: number;
};

export const bankTotals = (paper?: Paper): Totals => {
  const chapters = paper ? chaptersOf(paper) : allChapters();
  return {
    chapters: chapters.length,
    questions: chapters.reduce((s, c) => s + c.questions.length, 0),
    marks: chapters.reduce((s, c) => s + chapterMarks(c), 0),
    schemes: chapters.reduce(
      (s, c) => s + c.questions.filter((q) => q.answers.length > 0).length,
      0
    ),
  };
};
