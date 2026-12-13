import { useState } from "react";
import type { MatchResult } from "../types";

export function JobOfferPanel({
  keywords,
  matchResult,
  onLoad,
  onFetchUrl,
}: {
  keywords: string[];
  matchResult: MatchResult | null;
  onLoad: (text: string) => void;
  onFetchUrl: (url: string, fillText: (text: string) => void) => void;
}) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");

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
          placeholder="Paste the job offer description here..."
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="btn-group">
        <button onClick={() => onLoad(text.trim())} className="btn btn-success">
          Load
        </button>
      </div>

      {keywords.length > 0 && (
        <div className="match-results">
          <h3>Detected Skills ({keywords.length}):</h3>
          <div className="tag-container">
            {keywords.map((keyword) => {
              const isMatched =
                matchResult !== null &&
                matchResult.matched.some(
                  (m) => m.toLowerCase() === keyword.toLowerCase(),
                );
              return (
                <span
                  key={keyword}
                  className={`tag ${isMatched ? "tag-matched" : "tag-unmatched"}`}
                >
                  {keyword}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
