export interface Profile {
  id: number;
  name: string;
  email: string;
}

export interface DbSkill {
  name: string;
  source?: { name?: string };
  type?: { name?: string };
}

export interface ProfileSkill {
  skill_name?: string;
  name?: string;
  proficiency?: string;
  years_experience?: number;
}

export interface Toast {
  message: string;
  kind: "error" | "info";
}
