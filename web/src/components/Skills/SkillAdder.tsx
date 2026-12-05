import React, { useState, useCallback } from 'react';
import { useSkills, useProfiles } from '../../hooks';
import { Card, Button, Tag, Input, Select, SelectOption } from '../common';
import { Skill } from '../../types';

/** Skill adder props */
export interface SkillAdderProps {
  className?: string;
}

/**
 * Component for adding new skills to a profile.
 * Shows unmatched keywords that can be added as skills.
 *
 * @example
 * ```tsx
 * <SkillAdder />
 * ```
 */
export function SkillAdder({ className = '' }: SkillAdderProps) {
  const { addSkillToProfile, keywords, searchSkills } = useSkills();
  const { getSelectedProfile } = useProfiles();

  const selectedProfile = getSelectedProfile();

  const [skillName, setSkillName] = useState<string>('');
  const [proficiency, setProficiency] = useState<string>('Intermediate');
  const [years, setYears] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const unmatchedKeywords = keywords;

  // Find skill by name from database
  const findSkillByName = useCallback(
    (name: string): Skill | null => {
      const results = searchSkills(name);
      return results.length > 0 ? results[0] : null;
    },
    [searchSkills]
  );

  const proficiencyOptions: SelectOption[] = [
    { value: 'Beginner', label: 'Beginner' },
    { value: 'Intermediate', label: 'Intermediate' },
    { value: 'Advanced', label: 'Advanced' },
    { value: 'Expert', label: 'Expert' },
  ];

  const yearsOptions: SelectOption[] = Array.from({ length: 20 }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1} year${i > 0 ? 's' : ''}`,
  }));

  const handleAddSkill = useCallback(async () => {
    if (!selectedProfile) {
      setError('Please select a profile first');
      return;
    }

    if (!skillName.trim()) {
      setError('Skill name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Try to find the skill in the database
      const existingSkill = findSkillByName(skillName);

      if (existingSkill) {
        // Add existing skill to profile
        await addSkillToProfile({
          name: existingSkill.name,
          proficiency,
          years: Number(years),
        });
      } else {
        // For now, we can only add existing skills
        setError('Skill not found in database. Please select from existing skills.');
        return;
      }

      setSuccess('Skill added successfully!');
      setSkillName('');
      setProficiency('Intermediate');
      setYears(1);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Failed to add skill');
    } finally {
      setIsLoading(false);
    }
  }, [selectedProfile, skillName, proficiency, years, findSkillByName, addSkillToProfile]);

  const handleSelectKeyword = useCallback(
    (keyword: string) => {
      setSkillName(keyword);

      // Try to find a matching skill
      const skill = findSkillByName(keyword);
      if (skill) {
        setSkillName(skill.name);
      }
    },
    [findSkillByName]
  );

  const handleSkillNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSkillName(e.target.value);
  }, []);

  return (
    <Card className={`p-6 ${className}`} variant="bordered">
      <h2 className="text-xl font-semibold text-slate-900 mb-6">Add Skills to Profile</h2>

      {/* Unmatched Keywords */}
      {unmatchedKeywords.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-medium text-slate-800 mb-3">Unmatched Keywords</h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {unmatchedKeywords.map((keyword, index) => (
              <Tag
                key={index}
                size="md"
                color="warning"
                onClick={() => handleSelectKeyword(keyword)}
                className="cursor-pointer hover:bg-warning-100"
              >
                {keyword}
              </Tag>
            ))}
          </div>
        </div>
      )}

      {/* Skill Form */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Skill Name</label>
          <Input
            type="text"
            value={skillName}
            onChange={handleSkillNameChange}
            placeholder="Enter skill name"
            fullWidth={true}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Proficiency</label>
            <Select
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
              options={proficiencyOptions}
              fullWidth={true}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Years of Experience
            </label>
            <Select
              value={String(years)}
              onChange={(e) => setYears(Number(e.target.value))}
              options={yearsOptions}
              fullWidth={true}
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-danger-50 text-danger-700 rounded-lg text-sm">{error}</div>
        )}

        {success && (
          <div className="p-3 bg-success-50 text-success-700 rounded-lg text-sm">{success}</div>
        )}

        <Button
          onClick={handleAddSkill}
          disabled={isLoading || !skillName.trim() || !selectedProfile}
          isLoading={isLoading}
          variant="primary"
          size="md"
          fullWidth={true}
        >
          Add Skill to Profile
        </Button>

        {!selectedProfile && (
          <p className="text-sm text-slate-500 text-center">Please select a profile first</p>
        )}
      </div>
    </Card>
  );
}

export default SkillAdder;
