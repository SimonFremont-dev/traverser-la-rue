import { Skill, ProfileSkill } from '../../types';
import { Card, Tag } from '../common';

/** Skill card props */
export interface SkillCardProps {
  skill: Skill | ProfileSkill;
  type?: 'database' | 'profile';
  showLevel?: boolean;
  className?: string;
}

/**
 * Component for displaying a single skill with its details.
 *
 * @example
 * ```tsx
 * <SkillCard skill={skill} type="database" />
 *
 * <SkillCard skill={profileSkill} type="profile" showLevel />
 * ```
 */
export function SkillCard({
  skill,
  type = 'database',
  showLevel = false,
  className = '',
}: SkillCardProps) {
  const getLevelColor = (level: string | undefined) => {
    switch (level?.toLowerCase()) {
      case 'expert':
        return 'success';
      case 'advanced':
        return 'primary';
      case 'intermediate':
        return 'warning';
      case 'beginner':
        return 'danger';
      default:
        return 'secondary';
    }
  };

  const name =
    type === 'database'
      ? (skill as Skill).name
      : (skill as ProfileSkill).skill_name || (skill as Skill).name || 'Unknown';
  const level = type === 'profile' ? (skill as ProfileSkill).proficiency : undefined;

  return (
    <Card className={`p-4 ${className}`} variant="bordered">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
            <svg
              className="w-5 h-5 text-primary-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 truncate">{name}</h3>

          {type === 'database' && (
            <>
              {(skill as Skill).description && (
                <p className="text-sm text-slate-500 truncate mt-1">
                  {(skill as Skill).description}
                </p>
              )}
              {skill.source_name && (
                <Tag size="sm" color="info" className="mt-2">
                  {skill.source_name}
                </Tag>
              )}
            </>
          )}

          {type === 'profile' && showLevel && level && (
            <Tag size="sm" color={getLevelColor(level)} className="mt-2">
              {level}
            </Tag>
          )}
        </div>
      </div>
    </Card>
  );
}

export default SkillCard;
