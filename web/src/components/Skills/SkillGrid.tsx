import { Skill, ProfileSkill } from '../../types';
import SkillCard from './SkillCard';

/** Skill grid props */
export interface SkillGridProps {
  skills: Skill[] | ProfileSkill[];
  type?: 'database' | 'profile';
  showLevel?: boolean;
  className?: string;
  onSkillClick?: (skill: Skill | ProfileSkill) => void;
}

/**
 * Component for displaying a grid of skills.
 *
 * @example
 * ```tsx
 * <SkillGrid skills={skills} type="database" />
 *
 * <SkillGrid skills={profileSkills} type="profile" showLevel />
 * ```
 */
export function SkillGrid({
  skills,
  type = 'database',
  showLevel = false,
  className = '',
  onSkillClick,
}: SkillGridProps) {
  if (skills.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className="text-slate-500 text-sm">No skills to display</p>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
      {skills.map((skill) => (
        <div
          key={skill.id}
          onClick={() => onSkillClick?.(skill)}
          className="cursor-pointer hover:scale-[1.02] transition-transform"
        >
          <SkillCard skill={skill} type={type} showLevel={showLevel} />
        </div>
      ))}
    </div>
  );
}

export default SkillGrid;
