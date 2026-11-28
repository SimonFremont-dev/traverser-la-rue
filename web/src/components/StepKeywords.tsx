export function StepKeywords({
  keywords,
  onContinue,
}: {
  keywords: string[];
  onContinue: () => void;
}) {
  return (
    <section className="card">
      <h2>Step 2: Extracted Keywords</h2>
      <p>These are the technical keywords extracted from the job offer:</p>
      <div className="tag-container">
        {keywords.length === 0 ? (
          <p className="empty-note">No keywords extracted</p>
        ) : (
          keywords.map((keyword) => (
            <span key={keyword} className="tag">
              {keyword}
            </span>
          ))
        )}
      </div>
      <button onClick={onContinue} className="btn btn-success">
        Continue to Skill Matching
      </button>
    </section>
  );
}
