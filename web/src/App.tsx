import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { LoadingOverlay, ToastMessage } from "./components/Feedback";
import { JobOfferPanel } from "./components/JobOfferPanel";
import { MainPanel } from "./components/MainPanel";
import GenerateModal from "./components/GenerateModal";
import { SkillPanel } from "./components/SkillPanel";
import { computeExperienceScore } from "./matching";
import type {
  CreateEducationRequest,
  CreateExperienceRequest,
  CreateItemRequest,
  CreateProjectRequest,
  EntityKind,
  LinkSkillRequest,
  MatchResult,
  Template,
  Profile,
  SelectedItem,
  Toast,
  UpdateItemRequest,
} from "./types";

function normalizeProfile(p: Profile): Profile {
  return {
    ...p,
    experience: (p.experience ?? []).map((e) => ({
      ...e,
      skills: e.skills ?? [],
    })),
    education: (p.education ?? []).map((e) => ({
      ...e,
      skills: e.skills ?? [],
    })),
    projects: (p.projects ?? []).map((e) => ({ ...e, skills: e.skills ?? [] })),
    custom_skills: p.custom_skills ?? [],
  };
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [deactivatedKeywords, setDeactivatedKeywords] = useState<
    ReadonlySet<string>
  >(new Set());
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [generating, setGenerating] = useState(false);
  const [pictureUrl, setPictureUrl] = useState<string | undefined>(undefined);
  const [experienceScores, setExperienceScores] = useState<Map<number, number>>(
    new Map(),
  );
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [toast, setToast] = useState<Toast | null>(null);
  const [newName, setNewName] = useState("");
  const [newFamilyName, setNewFamilyName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const showToast = useCallback((message: string, kind: Toast["kind"]) => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const run = useCallback(
    async (message: string, action: () => Promise<void>) => {
      setLoading(true);
      setLoadingMessage(message);
      try {
        await action();
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : String(error),
          "error",
        );
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void (async () => {
      try {
        const single = await api.getSingleProfile();
        setProfile(normalizeProfile(single));
        setSelected(null);
      } catch {
        // 404 means no profile yet — show the creation form
      }
    })();
  }, []);

  const runMatch = useCallback(
    async (
      kws: string[],
      profileId: number,
      deactivated?: ReadonlySet<string>,
    ) => {
      const active = deactivated
        ? kws.filter((k) => !deactivated.has(k.toLowerCase()))
        : kws;
      if (active.length === 0) {
        setMatchResult({ matched: [], unmatched: [] });
        return;
      }
      const result = await api.match({
        profile_id: profileId,
        keywords: active,
      });
      setMatchResult(result);
      showToast(
        `Matched ${result.matched.length} of ${active.length} keywords!`,
        "info",
      );
    },
    [showToast],
  );

  const refresh = useCallback(async () => {
    if (!profile) {
      return;
    }
    const full = await api.getProfile(profile.id);
    const next = normalizeProfile(full);
    setProfile(next);
    // Keep the skill panel open: re-sync the selected item to its fresh copy
    setSelected((prev) => {
      if (!prev) {
        return null;
      }
      const items =
        prev.kind === "experience"
          ? next.experience
          : prev.kind === "education"
            ? next.education
            : next.projects;
      const found = items.find((i) => i.id === prev.item.id);
      return found ? { kind: prev.kind, item: found } : null;
    });
    // Auto re-match when skills change and a job offer is loaded
    if (keywords.length > 0) {
      await runMatch(keywords, next.id, deactivatedKeywords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, keywords, runMatch]);

  // Compute per-experience scores and auto-check >=50% whenever matchResult changes
  useEffect(() => {
    if (!profile || !matchResult || keywords.length === 0) {
      setExperienceScores(new Map());
      return;
    }
    const activeKeywords = keywords.filter(
      (k) => !deactivatedKeywords.has(k.toLowerCase()),
    );
    if (activeKeywords.length === 0) {
      setExperienceScores(new Map());
      return;
    }
    const scores = new Map<number, number>();
    for (const exp of profile.experience) {
      scores.set(
        exp.id,
        computeExperienceScore(
          exp.skills.map((s) => s.name),
          activeKeywords,
        ),
      );
    }
    setExperienceScores(scores);

    // Auto-check experiences with score >= 50% that are not already included
    for (const exp of profile.experience) {
      if (exp.include_in_export) {
        continue;
      }
      const score = scores.get(exp.id) ?? 0;
      if (score >= 50) {
        void api
          .updateExperience(profile.id, exp.id, { include_in_export: true })
          .then(() => refresh())
          .catch(() => {
            // Silently ignore — the user can still check manually
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchResult]);

  const onProfileFieldChange = (
    field: "name" | "family_name" | "email" | "phone",
    value: string,
  ) => setProfile((prev) => (prev ? { ...prev, [field]: value } : prev));

  const onAddItem = (kind: EntityKind, body: CreateItemRequest) =>
    void run("Adding item...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      switch (kind) {
        case "experience":
          await api.createExperience(
            profile.id,
            body as CreateExperienceRequest,
          );
          break;
        case "education":
          await api.createEducation(profile.id, body as CreateEducationRequest);
          break;
        case "project":
          await api.createProject(profile.id, body as CreateProjectRequest);
          break;
      }
      await refresh();
      showToast("Item added!", "info");
    });

  const onUpdateItem = (sel: SelectedItem, body: UpdateItemRequest) =>
    void run("Updating item...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      switch (sel.kind) {
        case "experience":
          await api.updateExperience(profile.id, sel.item.id, body);
          break;
        case "education":
          await api.updateEducation(profile.id, sel.item.id, body);
          break;
        case "project":
          await api.updateProject(profile.id, sel.item.id, body);
          break;
      }
      await refresh();
      showToast("Item updated!", "info");
    });

  const onDeleteItem = (sel: SelectedItem) =>
    void run("Deleting item...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      switch (sel.kind) {
        case "experience":
          await api.deleteExperience(profile.id, sel.item.id);
          break;
        case "education":
          await api.deleteEducation(profile.id, sel.item.id);
          break;
        case "project":
          await api.deleteProject(profile.id, sel.item.id);
          break;
      }
      if (
        selected &&
        selected.kind === sel.kind &&
        selected.item.id === sel.item.id
      ) {
        setSelected(null);
      }
      await refresh();
      showToast("Item deleted!", "info");
    });

  const onToggleInclude = (sel: SelectedItem, include: boolean) =>
    void run("Updating export selection...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      switch (sel.kind) {
        case "experience":
          await api.updateExperience(profile.id, sel.item.id, {
            include_in_export: include,
          });
          break;
        case "education":
          await api.updateEducation(profile.id, sel.item.id, {
            include_in_export: include,
          });
          break;
        case "project":
          await api.updateProject(profile.id, sel.item.id, {
            include_in_export: include,
          });
          break;
      }
      await refresh();
    });

  const onSave = () =>
    void run("Saving profile...", async () => {
      if (!profile) {
        throw new Error("No profile to save");
      }
      const updated = await api.updateSingleProfile({
        name: profile.name,
        family_name: profile.family_name,
        email: profile.email,
        phone: profile.phone,
      });
      setProfile(normalizeProfile(updated));
      showToast("Profile saved!", "info");
    });

  const onOpenGenerate = () => {
    setGenerateOpen(true);
    void run("Loading templates...", async () => {
      setTemplates(await api.listTemplates());
    });
  };

  const onGenerate = (format: "docx" | "html", templateId?: number) =>
    void run("Generating resume...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      setGenerating(true);
      try {
        const blob = await api.generateResume({
          profile_id: profile.id,
          template_id: templateId,
          format,
          keywords: matchResult?.matched ?? [],
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `resume-${profile.id}-${Date.now()}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Resume generated!", "info");
        setGenerateOpen(false);
      } finally {
        setGenerating(false);
      }
    });

  const onUploadTemplate = (name: string, file: File) =>
    void run("Uploading template...", async () => {
      const created = await api.uploadTemplate(name, file);
      setTemplates((current) => [created, ...current]);
      showToast("Template uploaded!", "info");
    });

  const onDeleteTemplate = (id: number) =>
    void run("Deleting template...", async () => {
      await api.deleteTemplate(id);
      setTemplates((current) => current.filter((t) => t.id !== id));
    });

  const onUploadPicture = (file: File) =>
    void run("Uploading picture...", async () => {
      await api.uploadProfilePicture(file);
      setPictureUrl(`${api.profilePictureUrl()}?t=${Date.now()}`);
      showToast("Picture uploaded!", "info");
    });

  const onLoadOffer = (text: string) =>
    void run("Extracting keywords from job offer...", async () => {
      if (!text) {
        throw new Error("Please provide job offer text");
      }
      const extracted = await api.extractKeywords(text, profile?.id);
      if (extracted.length === 0) {
        throw new Error(
          "No keywords were extracted from the text. Please try a different job description.",
        );
      }
      setKeywords(extracted);
      setDeactivatedKeywords(new Set());
      setMatchResult(null);
      showToast(`${extracted.length} keywords extracted!`, "info");
      if (profile) {
        await runMatch(extracted, profile.id);
      }
    });

  const onDeactivateKeyword = useCallback((keyword: string) => {
    setDeactivatedKeywords((prev) => {
      const next = new Set(prev);
      const key = keyword.toLowerCase();
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  // Re-match whenever deactivated set changes
  useEffect(() => {
    if (profile && keywords.length > 0) {
      void runMatch(keywords, profile.id, deactivatedKeywords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deactivatedKeywords]);

  const onCreateSkillFromOffer = (name: string, offerText: string) =>
    void run("Adding skill to database...", async () => {
      if (!profile) {
        throw new Error("Please create a profile first");
      }
      const trimmed = name.trim();
      if (!trimmed) {
        return;
      }
      try {
        await api.createCustomSkill(profile.id, {
          name: trimmed,
          detection_only: true,
        });
        showToast(`Skill "${trimmed}" added to your database!`, "info");
      } catch {
        showToast(`Skill "${trimmed}" is already in your database.`, "info");
      }
      await refresh();
      // Re-extract keywords now that the custom skill is in the DB,
      // then re-match so the new skill shows as detected/matched.
      const text = offerText.trim();
      if (text) {
        const reExtracted = await api.extractKeywords(text, profile.id);
        if (reExtracted.length > 0) {
          setKeywords(reExtracted);
          setDeactivatedKeywords(new Set());
          await runMatch(reExtracted, profile.id);
        }
      }
    });

  const onFetchUrl = (url: string, fillText: (text: string) => void) =>
    void run("Fetching URL content...", async () => {
      if (!url) {
        throw new Error("Please enter a URL");
      }
      if (url.includes("linkedin.com/jobs")) {
        throw new Error(
          "LinkedIn URLs are protected by anti-scraping. Please copy the job description text and paste it directly.",
        );
      }
      const content = await api.fetchUrl(url);
      fillText(content);
      showToast('URL loaded! Click "Load" to extract keywords.', "info");
    });

  const linkSkillToTarget = async (
    profileId: number,
    kind: EntityKind,
    itemId: number,
    body: LinkSkillRequest,
  ) => {
    switch (kind) {
      case "experience":
        return api.linkExperienceSkill(profileId, itemId, body);
      case "education":
        return api.linkEducationSkill(profileId, itemId, body);
      case "project":
        return api.linkProjectSkill(profileId, itemId, body);
    }
  };

  const onDropSkill = (skillName: string, target: SelectedItem) =>
    void run("Linking skill...", async () => {
      if (!profile) {
        throw new Error("Please select a profile first");
      }
      const trimmed = skillName.trim();
      if (!trimmed) {
        return;
      }
      try {
        // Try linking by name first (works when the skill is in the dictionary)
        await linkSkillToTarget(profile.id, target.kind, target.item.id, {
          skill_name: trimmed,
        });
      } catch {
        // Skill not in the dictionary — ensure it exists as a custom skill,
        // then link via custom_skill_id. If it already exists as a custom
        // skill (e.g. from the detection flow), reuse its ID.
        let customSkillId: number;
        try {
          const created = await api.createCustomSkill(profile.id, {
            name: trimmed,
          });
          customSkillId = created.id;
        } catch {
          const existing = await api.listCustomSkills(profile.id);
          const found = existing.find(
            (s) => s.name.toLowerCase() === trimmed.toLowerCase(),
          );
          if (!found) {
            throw new Error(`Could not create or find skill "${trimmed}"`);
          }
          customSkillId = found.id;
        }
        await linkSkillToTarget(profile.id, target.kind, target.item.id, {
          custom_skill_id: customSkillId,
          skill_name: trimmed,
        });
      }
      await refresh();
      showToast(
        `Skill "${trimmed}" linked to ${target.kind} #${target.item.id}!`,
        "info",
      );
    });

  const createProfile = () =>
    void run("Creating profile...", async () => {
      if (!newName.trim()) {
        throw new Error("Please enter your name");
      }
      if (!newEmail.includes("@")) {
        throw new Error("Please enter a valid email address");
      }
      const created = await api.createSingleProfile({
        name: newName.trim(),
        family_name: newFamilyName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim() || undefined,
      });
      setProfile(normalizeProfile(created));
      setNewName("");
      setNewFamilyName("");
      setNewEmail("");
      setNewPhone("");
      showToast(`Profile "${created.name}" created!`, "info");
    });

  return (
    <div className="container">
      <header>
        <h1>traverser-la-rue</h1>
        <p className="subtitle">Job Offer Processor &amp; Resume Generator</p>
      </header>

      <main>
        <div className="app-layout">
          <JobOfferPanel
            keywords={keywords}
            deactivated={deactivatedKeywords}
            matchResult={matchResult}
            onLoad={onLoadOffer}
            onFetchUrl={onFetchUrl}
            onDeactivate={onDeactivateKeyword}
            onCreateSkill={onCreateSkillFromOffer}
          />

          {profile ? (
            <MainPanel
              profile={profile}
              selected={selected}
              matchResult={matchResult}
              experienceScores={experienceScores}
              onProfileFieldChange={onProfileFieldChange}
              onSelectItem={setSelected}
              onAddItem={onAddItem}
              onUpdateItem={onUpdateItem}
              onDeleteItem={onDeleteItem}
              onToggleInclude={onToggleInclude}
              onSave={onSave}
              onGenerate={onOpenGenerate}
              onUploadPicture={onUploadPicture}
              pictureUrl={pictureUrl}
              onDropSkill={onDropSkill}
            />
          ) : (
            <section className="panel main-panel">
              <h2>Create your profile</h2>
              <div className="input-group">
                <label htmlFor="new-profile-name">Name:</label>
                <input
                  type="text"
                  id="new-profile-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="new-profile-family-name">Family name:</label>
                <input
                  type="text"
                  id="new-profile-family-name"
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="new-profile-email">Email:</label>
                <input
                  type="email"
                  id="new-profile-email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="new-profile-phone">Phone:</label>
                <input
                  type="tel"
                  id="new-profile-phone"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                />
              </div>
              <button onClick={createProfile} className="btn btn-success">
                Create Profile
              </button>
            </section>
          )}

          {profile && selected && (
            <SkillPanel
              profileId={profile.id}
              selected={selected}
              onClose={() => setSelected(null)}
              onChanged={() => void refresh()}
            />
          )}
        </div>

        <LoadingOverlay visible={loading} message={loadingMessage} />
        <ToastMessage toast={toast} />
        <GenerateModal
          open={generateOpen}
          templates={templates}
          generating={generating}
          onClose={() => setGenerateOpen(false)}
          onGenerate={onGenerate}
          onUploadTemplate={onUploadTemplate}
          onDeleteTemplate={onDeleteTemplate}
        />
      </main>

      <footer>
        <p>traverser-la-rue &copy; 2026</p>
      </footer>
    </div>
  );
}
