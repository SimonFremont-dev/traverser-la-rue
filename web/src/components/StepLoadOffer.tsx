import { useRef, useState } from "react";

export function StepLoadOffer({
  onProcess,
  onFetchUrl,
}: {
  onProcess: (text: string) => void;
  onFetchUrl: (url: string, fillText: (text: string) => void) => void;
}) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const loadFile = () => {
    const file = fileInput.current?.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  return (
    <section className="card">
      <h2>Step 1: Load Job Offer</h2>
      <p>Provide a job offer from a URL or upload a text file</p>

      <div className="input-group">
        <label htmlFor="offer-url">Job Offer URL:</label>
        <div className="inline-actions">
          <input
            type="url"
            id="offer-url"
            placeholder="https://example.com/job-offer"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            onClick={() => onFetchUrl(url.trim(), setText)}
            className="btn btn-primary"
          >
            Load from URL
          </button>
        </div>
        <p className="hint">
          Note: LinkedIn and some job sites may block URL fetching. In that
          case, please copy and paste the job description text directly.
        </p>
      </div>

      <div className="divider">OR</div>

      <div className="input-group">
        <label htmlFor="offer-file">Upload Text File:</label>
        <div className="inline-actions">
          <input
            type="file"
            id="offer-file"
            accept=".txt,.text,.md,.markdown"
            ref={fileInput}
          />
          <button onClick={loadFile} className="btn btn-primary">
            Upload File
          </button>
        </div>
      </div>

      <div className="input-group">
        <label htmlFor="offer-text">Or paste job offer text:</label>
        <textarea
          id="offer-text"
          placeholder="Paste the job offer description here..."
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <button
        onClick={() => onProcess(text.trim())}
        className="btn btn-success"
      >
        Process Job Offer
      </button>
    </section>
  );
}
