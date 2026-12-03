import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { matchKeywordsWithSkills } from "./matching";
import { LoadingOverlay, ToastMessage } from "./components/Feedback";
import { ProfileModal } from "./components/ProfileModal";
import { StepKeywords } from "./components/StepKeywords";
import { StepLoadOffer } from "./components/StepLoadOffer";
import { StepMatch } from "./components/StepMatch";
import { StepResume } from "./components/StepResume";
import type { DbSkill, Profile, ProfileSkill, Toast } from "./types";

type Step = 1 | 2 | 3 | 4;

export default function App() {
  const [step, setStep] = useState<Step>(1);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [dbSkills, setDbSkills] = useState<DbSkill[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState<number | null>(null);
  const [profileSkills, setProfileSkills] = useState<ProfileSkill[]>([]);
  const [resume, setResume] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [toast, setToast] = useState<Toast | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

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
        setProfiles(await api.listProfiles());
        setDbSkills(await api.listDbSkills());
      } catch {
        // the app still works without the database
      }
    })();
  }, []);

  const { matched, unmatched } = useMemo(
    () => matchKeywordsWithSkills(keywords, dbSkills),
    [keywords, dbSkills],
  );

  const processOffer = (text: string) =>
    run("Extracting keywords from job offer...", async () => {
      if (!text) {
        throw new Error("Please provide job offer text");
      }
      const extracted = await api.extractKeywords(text);
      if (extracted.length === 0) {
        throw new Error(
          "No keywords were extracted from the text. Please try a different job description.",
        );
      }
      setKeywords(extracted);
      setDbSkills(await api.listDbSkills());
      setStep(2);
      showToast(`${extracted.length} keywords extracted!`, "info");
    });

  const fetchUrl = (url: string, fillText: (text: string) => void) =>
    run("Fetching URL content...", async () => {
      if (!url) {
        throw new Error("Please enter a URL");
      }
      if (url.includes("linkedin.com/jobs")) {
        throw new Error(
          "LinkedIn URLs are protected by anti-scraping. Please copy the job description text and paste it directly below.",
        );
      }
      const content = await api.fetchUrl(url);
      fillText(content);
      showToast('URL loaded! Click "Process Job Offer" to continue.', "info");
    });

  const continueToMatch = () =>
    run("Loading profiles and skills...", async () => {
      setProfiles(await api.listProfiles());
      setStep(3);
    });

  const selectProfile = (id: number | null) => {
    setProfileId(id);
    if (!id) {
      setProfileSkills([]);
      return;
    }
    void run("Loading profile skills...", async () => {
      setProfileSkills(await api.listProfileSkills(id));
    });
  };

  const addSkill = (keyword: string) =>
    run(`Adding "${keyword}" to profile...`, async () => {
      if (!profileId) {
        throw new Error("Please select a profile first");
      }
      await api.addProfileSkill(profileId, keyword);
      setProfileSkills(await api.listProfileSkills(profileId));
      showToast(`"${keyword}" added to your profile!`, "info");
    });

  const generate = () =>
    run("Generating your resume...", async () => {
      if (!profileId) {
        throw new Error("Please select a profile first");
      }
      const text = await api.generateResume(profileId, keywords);
      setResume(text);
      setStep(4);
      showToast("Resume generated! You can download or copy it.", "info");
    });

  const createProfile = (name: string, email: string) =>
    run("Creating profile...", async () => {
      if (!name) {
        throw new Error("Please enter your name");
      }
      if (!email || !email.includes("@")) {
        throw new Error("Please enter a valid email address");
      }
      const profile = await api.createProfile(name, email);
      setProfiles(await api.listProfiles());
      setShowProfileModal(false);
      setProfileId(profile.id);
      showToast(`Profile "${name}" created successfully!`, "info");
    });

  const startOver = () => {
    setStep(1);
    setKeywords([]);
    setProfileSkills([]);
    setProfileId(null);
    setResume("");
    showToast("Ready for a new job offer!", "info");
  };

  return (
    <div className="container">
      <header>
        <h1>traverser-la-rue</h1>
        <p className="subtitle">Job Offer Processor &amp; Resume Generator</p>
      </header>

      <ProfileModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onCreate={createProfile}
      />

      <main>
        <div className="profile-header">
          <button
            onClick={() => setShowProfileModal(true)}
            className="btn btn-primary"
          >
            Create New Profile
          </button>
        </div>

        {step === 1 && (
          <StepLoadOffer onProcess={processOffer} onFetchUrl={fetchUrl} />
        )}
        {step === 2 && (
          <StepKeywords keywords={keywords} onContinue={continueToMatch} />
        )}
        {step === 3 && (
          <StepMatch
            profiles={profiles}
            profileId={profileId}
            onSelectProfile={selectProfile}
            dbSkills={dbSkills}
            profileSkills={profileSkills}
            matched={matched}
            unmatched={unmatched}
            onAddSkill={addSkill}
            onGenerate={generate}
          />
        )}
        {step === 4 && (
          <StepResume
            resume={resume}
            profileId={profileId}
            onStartOver={startOver}
          />
        )}

        <LoadingOverlay visible={loading} message={loadingMessage} />
        <ToastMessage toast={toast} />
      </main>

      <footer>
        <p>traverser-la-rue &copy; 2026</p>
      </footer>
    </div>
  );
}
