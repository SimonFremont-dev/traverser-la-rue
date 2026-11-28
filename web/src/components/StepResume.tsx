export function StepResume({
  resume,
  profileId,
  onStartOver,
}: {
  resume: string;
  profileId: number | null;
  onStartOver: () => void;
}) {
  const download = () => {
    const blob = new Blob([resume], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-${profileId ?? "unknown"}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(resume);
  };

  return (
    <section className="card">
      <h2>Step 4: Generated Resume</h2>
      <div className="resume-preview">
        <pre>{resume}</pre>
      </div>
      <div className="btn-group">
        <button onClick={download} className="btn btn-primary">
          Download Resume
        </button>
        <button onClick={copy} className="btn btn-secondary">
          Copy to Clipboard
        </button>
        <button onClick={onStartOver} className="btn btn-danger">
          Start Over
        </button>
      </div>
    </section>
  );
}
