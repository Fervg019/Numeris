import fs from "node:fs";
import path from "node:path";

export type SchemeRow = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
  image?: string;
};

export type QuestionPart = {
  label: string;
  marks: number;
  prompt: string;
};

export type QuestionFigure = {
  svg: string;
  alt: string;
};

export type Question = {
  n: string;
  id: string;
  marks: number;
  /** Legacy: printed question sheets as vector markup, one per sheet. */
  svg: string[];
  text: string;
  answers: SchemeRow[];
  /** "text" for authored questions stored as text plus KaTeX maths. */
  format?: "text";
  stem?: string;
  parts?: QuestionPart[];
  figure?: QuestionFigure;
  hint?: string;
  steps?: string[];
};

export type Paper = 1 | 2;

export type Chapter = {
  slug: string;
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

const CHAPTER_ORDER: Record<Paper, string[]> = {
  1: [
    "number",
    "powers-standard-form-accuracy",
    "algebra",
    "coordinate-geometry",
    "geometry",
    "trigonometry",
    "mensuration",
    "transformations-and-vectors",
    "kinematics",
    "sets",
    "probability",
    "statistics",
  ],
  2: [
    "p2-number",
    "p2-algebra",
    "p2-geometry",
    "p2-trigonometry",
    "p2-mensuration",
    "p2-transformations-and-vectors",
    "p2-kinematics",
    "p2-sets",
    "p2-probability",
    "p2-statistics",
  ],
};

/* Chapters stay cached for the life of the process. Data files do not change while the app runs. */
const cache: Partial<Record<Paper, Chapter[]>> = {};

let idsCache: Record<string, string[]> | null = null;
function idIndex(): Record<string, string[]> {
  if (idsCache) return idsCache;
  const file = path.join(process.cwd(), "data", "meta", "ids.json");
  if (!fs.existsSync(file)) {
    throw new Error("Missing data/meta/ids.json. Run python scripts/build_meta.py.");
  }
  idsCache = (
    JSON.parse(fs.readFileSync(file, "utf8")) as {
      chapters: Record<string, string[]>;
    }
  ).chapters;
  return idsCache;
}

export function chaptersOf(paper: Paper): Chapter[] {
  if (cache[paper]) return cache[paper]!;
  const dir = DIRS[paper];
  if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) return [];
  const files = fs
    .readdirSync(/*turbopackIgnore: true*/ dir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const chapters = files.map((file) => {
    const raw = JSON.parse(
      fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, file), "utf8")
    ) as {
      slug: string;
      title: string;
      blurb?: string;
      questions: Omit<Question, "id">[];
    };
    return {
      slug: raw.slug,
      title: raw.title,
      index: 0,
      blurb: raw.blurb || "",
      paper,
      questions: raw.questions.map((q) => ({ ...q, svg: q.svg ?? [], id: "" })),
    } as Chapter;
  });

  const order = CHAPTER_ORDER[paper];
  const ids = idIndex();
  chapters
    .sort((a, b) => {
      const ai = order.indexOf(a.slug);
      const bi = order.indexOf(b.slug);
      if (ai !== bi) return (ai < 0 ? order.length : ai) - (bi < 0 ? order.length : bi);
      return a.title.localeCompare(b.title, "en", { numeric: true });
    })
    .forEach((c, i) => {
      c.index = i + 1;
      const list = ids[c.slug];
      if (!list || list.length !== c.questions.length) {
        throw new Error(
          `Stable ids for ${c.slug} are out of date. Run python scripts/build_meta.py.`
        );
      }
      c.questions.forEach((q, qi) => {
        q.id = list[qi];
      });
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

export function getQuestionById(id: string) {
  for (const chapter of allChapters()) {
    const index = chapter.questions.findIndex((q) => q.id === id);
    if (index < 0) continue;
    return {
      chapter,
      question: chapter.questions[index],
      index,
      prev: index > 0 ? chapter.questions[index - 1] : null,
      next: index < chapter.questions.length - 1 ? chapter.questions[index + 1] : null,
    };
  }
  return null;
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
