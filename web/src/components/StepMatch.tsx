import type { DbSkill, Profile, ProfileSkill } from "../types";

export function StepMatch({
  profiles,
  profileId,
  onSelectProfile,
  dbSkills,
  profileSkills,
  matched,
  unmatched,
  onAddSkill,
  onGenerate,
}: {
  profiles: Profile[];
  profileId: number | null;
  onSelectProfile: (id: number | null) => void;
  dbSkills: DbSkill[];
  profileSkills: ProfileSkill[];
  matched: string[];
  unmatched: string[];
  onAddSkill: (keyword: string) => void;
  onGenerate: () => void;
}) {
  return (
    <section className="card">
      <h2>Step 3: Match Skills from Database</h2>
      <p>Here are the skills from our database that match the keywords:</p>

      <div className="select-profile">
        <label htmlFor="profile-select">Select Profile:</label>
        <select
          id="profile-select"
          value={profileId ?? ""}
          onChange={(e) =>
            onSelectProfile(e.target.value ? Number(e.target.value) : null)
          }
        >
          {profiles.length === 0 ? (
            <option value="">
              No profiles found - Click &quot;Create New Profile&quot; above
            </option>
          ) : (
            <>
              <option value="">Select a profile...</option>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name} ({profile.email})
                </option>
              ))}
            </>
          )}
        </select>
      </div>

      <div className="skills-grid">
        <h3 className="grid-title">
          Skills from Database ({dbSkills.length} total):
        </h3>
        {dbSkills.length === 0 ? (
          <p className="empty-note">
            No skills in database. Configure PostgreSQL with ESCO/O*NET data via
            migrations.
          </p>
        ) : (
          dbSkills.map((skill) => (
            <div key={skill.name} className="skill-card">
              <h3>
                <span className="match-indicator matched" />
                {skill.name}
              </h3>
              <div className="skill-info">
                <span>Source: {skill.source?.name || "Unknown"}</span>
                <span>Type: {skill.type?.name || "Unknown"}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="skills-grid">
        {profileSkills.length === 0 ? (
          <p className="empty-note">
            {profileId
              ? "No custom skills found for this profile"
              : "Please select a profile"}
          </p>
        ) : (
          profileSkills.map((skill, index) => (
            <div
              key={`${skill.skill_name ?? skill.name ?? "skill"}-${index}`}
              className="skill-card"
            >
              <h3>
                <span className="match-indicator matched" />
                {skill.skill_name || skill.name || "Unnamed Skill"}
              </h3>
              <div className="skill-info">
                <span>Proficiency: {skill.proficiency || "Not specified"}</span>
                <span>Experience: {skill.years_experience ?? 0} years</span>
              </div>
            </div>
          ))
        )}
      </div>

      {matched.length > 0 && (
        <div className="skills-grid">
          <h3 className="grid-title matched-title">
            Matched Keywords ({matched.length}):
          </h3>
          {matched.map((keyword) => (
            <div key={keyword} className="skill-card">
              <h3>
                <span className="match-indicator matched" />
                {keyword}
              </h3>
              <p className="found-note">✓ Found in database</p>
            </div>
          ))}
        </div>
      )}

      {unmatched.length > 0 && (
        <div className="skills-grid">
          <h3 className="grid-title unmatched-title">
            Unmatched Keywords ({unmatched.length}) - Click to add:
          </h3>
          {unmatched.map((keyword) => (
            <div key={keyword} className="skill-card">
              <h3>
                <span className="match-indicator unmatched" />
                {keyword}
              </h3>
              <button
                onClick={() => onAddSkill(keyword)}
                className="btn btn-success btn-sm"
              >
                Add to Profile
              </button>
            </div>
          ))}
        </div>
      )}

      <button onClick={onGenerate} className="btn btn-success">
        Generate Resume
      </button>
    </section>
  );
}
