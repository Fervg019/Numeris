"use client";

import { useEffect, useRef, useState } from "react";
import type { Outcome } from "@/lib/practice-progress";

export function TickMark() {
  return (
    <svg
      className="pm-tick"
      viewBox="0 0 44 36"
      width="40"
      height="32"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 19 L16 31 L39 4" pathLength={1} />
    </svg>
  );
}

export function FinishFigure() {
  return (
    <svg
      className="pm-finish-fig"
      viewBox="0 0 120 80"
      width="96"
      height="64"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 70 L110 70 L10 12 Z" />
      <path d="M10 56 A14 14 0 0 1 24 70" />
      <path d="M48 70 A22 22 0 0 1 70 48" />
    </svg>
  );
}

export function SelfMark({
  value,
  onChoose,
}: {
  value: Outcome | null;
  onChoose: (outcome: Outcome) => void;
}) {
  return (
    <div className="pm-choices" role="group" aria-label="Mark your answer">
      <button
        type="button"
        className={`pm-choice pm-choice-got${value === "got" ? " is-on" : ""}`}
        aria-pressed={value === "got"}
        onClick={() => onChoose("got")}
      >
        Got it
      </button>
      <button
        type="button"
        className={`pm-choice pm-choice-partly${value === "partly" ? " is-on" : ""}`}
        aria-pressed={value === "partly"}
        onClick={() => onChoose("partly")}
      >
        Partly
      </button>
      <button
        type="button"
        className={`pm-choice pm-choice-missed${value === "missed" ? " is-on" : ""}`}
        aria-pressed={value === "missed"}
        onClick={() => onChoose("missed")}
      >
        Missed
      </button>
    </div>
  );
}

function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

export function FormulaDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useDialog(open);
  return (
    <dialog
      ref={ref}
      className="pm-dialog pm-drawer"
      aria-labelledby="pm-formula-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="pm-dialog-body">
        <div className="pm-dialog-head">
          <h2 id="pm-formula-title">Formula sheet</h2>
          <button type="button" className="btn ghost small" onClick={onClose}>
            Close
          </button>
        </div>
        <p>
          The formula sheet is not built yet. Close this panel and continue the
          question.
        </p>
      </div>
    </dialog>
  );
}

export function ReportDialog({
  open,
  onClose,
  questionId,
  questionN,
}: {
  open: boolean;
  onClose: () => void;
  questionId: string;
  questionN: string;
}) {
  const ref = useDialog(open);
  const [copy, setCopy] = useState<"idle" | "ok" | "fail">("idle");

  const handleClose = () => {
    setCopy("idle");
    onClose();
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(questionId);
      setCopy("ok");
    } catch {
      setCopy("fail");
    }
  };

  return (
    <dialog
      ref={ref}
      className="pm-dialog pm-report"
      aria-labelledby="pm-report-title"
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === ref.current) handleClose();
      }}
    >
      <div className="pm-dialog-body">
        <div className="pm-dialog-head">
          <h2 id="pm-report-title">Report a problem</h2>
          <button type="button" className="btn ghost small" onClick={handleClose}>
            Close
          </button>
        </div>
        <p>
          Question {questionN} has the ID below. Copy the ID and tell your
          teacher what is wrong with the question or the answer.
        </p>
        <p className="pm-report-id">{questionId}</p>
        <div className="pm-dialog-actions">
          <button type="button" className="btn small" onClick={copyId}>
            Copy question ID
          </button>
        </div>
        <p className="pm-report-status" role="status" aria-live="polite">
          {copy === "ok"
            ? "Copied. Send it to your teacher with a note about the problem."
            : copy === "fail"
              ? "Could not copy. Select the ID above and copy it."
              : ""}
        </p>
      </div>
    </dialog>
  );
}
