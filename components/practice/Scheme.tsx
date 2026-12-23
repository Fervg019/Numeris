import { rowHasContent, type PracticeRow } from "@/lib/practice-key";

/** Mark scheme rows: part, answer, marks, notes and printed scheme images. */
export function SchemeBlock({
  rows,
  questionN,
}: {
  rows: PracticeRow[];
  questionN: string;
}) {
  const shown = rows.filter(rowHasContent);
  if (shown.length === 0) return null;
  const imageCount = shown.filter((row) => row.image).length;

  return (
    <div className="pm-scheme">
      {shown.map((row, i) => {
        const answerText = (row.answer || "").trim();
        const imageIndex = shown.slice(0, i + 1).filter((item) => item.image).length;
        return (
          <div className="pm-scheme-row" key={i}>
            {(row.part || answerText || row.marks != null) && (
              <div className="answer-line">
                {row.part && <span className="lbl">{row.part}</span>}
                {answerText && <span className="val">{row.answer}</span>}
                {row.marks != null && (
                  <span className="amk">
                    [{row.marks} {row.marks === 1 ? "mark" : "marks"}]
                  </span>
                )}
              </div>
            )}
            {row.notes && <p className="pm-note">{row.notes}</p>}
            {row.image && (
              // eslint-disable-next-line @next/next/no-img-element -- scheme crops are static files or data URLs
              <img
                className="scheme-img"
                src={row.image}
                alt={`Mark scheme${row.part ? `, part ${row.part}` : ""} for question ${questionN}${
                  imageCount > 1 ? `, image ${imageIndex}` : ""
                }`}
                loading="lazy"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
