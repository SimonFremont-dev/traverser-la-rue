import { useState } from "react";
import { computeMatchPercentage } from "../matching";
import type { MatchResult } from "../types";

export function JobOfferPanel({
  keywords,
  deactivated,
  matchResult,
  onLoad,
  onFetchUrl,
  onDeactivate,
  onCreateSkill,
}: {
  keywords: string[];
  deactivated: ReadonlySet<string>;
  matchResult: MatchResult | null;
  onLoad: (text: string) => void;
  onFetchUrl: (url: string, fillText: (text: string) => void) => void;
  onDeactivate: (keyword: string) => void;
  onCreateSkill: (name: string, offerText: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [selectionPrompt, setSelectionPrompt] = useState<string | null>(null);

  const handleTextSelect = () => {
    const selected = window.getSelection()?.toString().trim() ?? "";
    if (selected.length > 0) {
      setSelectionPrompt(selected);
    }
  };

  const confirmAddSkill = () => {
    if (selectionPrompt) {
      onCreateSkill(selectionPrompt, text);
    }
    setSelectionPrompt(null);
  };

  const cancelAddSkill = () => {
    setSelectionPrompt(null);
  };

  const totalActive = keywords.filter(
    (k) => !deactivated.has(k.toLowerCase()),
  ).length;
  const matchPercentage =
    keywords.length > 0 && matchResult !== null
      ? computeMatchPercentage(matchResult.matched, totalActive)
      : null;

  return (
    <aside className="panel job-offer-panel">
      <h2>Job Offer</h2>

      <div className="input-group">
        <label htmlFor="offer-url">Job Offer URL:</label>
        <input
          type="url"
          id="offer-url"
          placeholder="https://example.com/job-offer"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          onClick={() => onFetchUrl(url.trim(), setText)}
          className="btn btn-primary btn-sm"
        >
          Load from URL
        </button>
        <p className="hint">
          LinkedIn and some job sites block fetching — paste the text instead.
        </p>
      </div>

      <div className="input-group">
        <label htmlFor="offer-text">Or paste job offer text:</label>
        <textarea
          id="offer-text"
          placeholder="Paste the job offer description here... Select text to add it as a skill."
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onMouseUp={handleTextSelect}
          onKeyUp={handleTextSelect}
        />
        <p className="hint">
          Select any text in the offer to add it as a skill.
        </p>
      </div>

      <div className="btn-group">
        <button onClick={() => onLoad(text.trim())} className="btn btn-success">
          Load
        </button>
      </div>

      {matchPercentage !== null && (
        <div className="match-percentage">
          Match: {matchPercentage}% ({matchResult!.matched.length}/{totalActive}
          )
        </div>
      )}

      {keywords.length > 0 && (
        <div className="match-results">
          <h3>Detected Skills ({keywords.length}):</h3>
          <div className="tag-container">
            {keywords.map((keyword) => {
              const isDeactivated = deactivated.has(keyword.toLowerCase());
              const isMatched =
                !isDeactivated &&
                matchResult !== null &&
                matchResult.matched.some(
                  (m) => m.toLowerCase() === keyword.toLowerCase(),
                );
              let className = "tag";
              if (isDeactivated) {
                className += " tag-deactivated";
              } else if (isMatched) {
                className += " tag-matched";
              } else {
                className += " tag-unmatched";
              }
              return (
                <button
                  key={keyword}
                  type="button"
                  className={className}
                  draggable={!isDeactivated}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", keyword);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => onDeactivate(keyword)}
                  title={
                    isDeactivated
                      ? "Click to reactivate"
                      : "Click to deactivate \u00b7 Drag to a profile item to link"
                  }
                >
                  {keyword}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectionPrompt !== null && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-content">
            <h2>Add skill?</h2>
            <p>
              Add <strong>&ldquo;{selectionPrompt}&rdquo;</strong> to your
              skills database?
            </p>
            <div className="btn-group">
              <button onClick={confirmAddSkill} className="btn btn-success">
                Yes, add it
              </button>
              <button onClick={cancelAddSkill} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
