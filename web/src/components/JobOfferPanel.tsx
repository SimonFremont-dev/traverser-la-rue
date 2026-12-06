import { useState } from "react";
import type { MatchResult } from "../types";

export function JobOfferPanel({
  matchResult,
  onLoad,
  onFetchUrl,
  onMatch,
}: {
  matchResult: MatchResult | null;
  onLoad: (text: string) => void;
  onFetchUrl: (url: string, fillText: (text: string) => void) => void;
  onMatch: () => void;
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
        <button onClick={onMatch} className="btn btn-primary">
          Match
        </button>
      </div>

      {matchResult && (
        <div className="match-results">
          <h3 className="matched-title">
            Matched ({matchResult.matched.length}):
          </h3>
          <div className="tag-container">
            {matchResult.matched.length === 0 ? (
              <p className="empty-note">No matched keywords</p>
            ) : (
              matchResult.matched.map((keyword) => (
                <span key={keyword} className="tag tag-matched">
                  {keyword}
                </span>
              ))
            )}
          </div>
          <h3 className="unmatched-title">
            Unmatched ({matchResult.unmatched.length}):
          </h3>
          <div className="tag-container">
            {matchResult.unmatched.length === 0 ? (
              <p className="empty-note">All keywords matched</p>
            ) : (
              matchResult.unmatched.map((keyword) => (
                <span key={keyword} className="tag tag-unmatched">
                  {keyword}
                </span>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
