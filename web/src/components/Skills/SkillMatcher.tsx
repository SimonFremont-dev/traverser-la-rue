import { useState, useCallback } from 'react';
import { useSkills, useProfiles } from '../../hooks';
import { Card, Button, Tag } from '../common';

/** Skill matcher props */
export interface SkillMatcherProps {
  className?: string;
}

/**
 * Component for matching profile skills against job offer keywords.
 * Displays matched and unmatched skills.
 *
 * @example
 * ```tsx
 * <SkillMatcher />
 * ```
 */
export function SkillMatcher({ className = '' }: SkillMatcherProps) {
  const { keywords, matchSkills } = useSkills();
  const { getSelectedProfile } = useProfiles();

  const selectedProfile = getSelectedProfile();

  const [isLoading, setIsLoading] = useState(false);
  const [matchResult, setMatchResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMatch = useCallback(async () => {
    if (!selectedProfile) {
      setError('Please select a profile first');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await matchSkills(selectedProfile.id);
      setMatchResult(result);
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Failed to match skills');
    } finally {
      setIsLoading(false);
    }
  }, [selectedProfile, matchSkills]);

  // Get matched skill names
  const getMatchedSkillNames = useCallback((): string[] => {
    if (!matchResult) return [];
    return (
      matchResult.matched_skills?.map((ms: any) => ms.skill?.name || ms.skill_name || 'Unknown') ||
      []
    );
  }, [matchResult]);

  // Get unmatched keywords
  const getUnmatchedKeywords = useCallback((): string[] => {
    if (!matchResult) return [];
    return matchResult.unmatched_keywords || [];
  }, [matchResult]);

  const matchedSkillNames = getMatchedSkillNames();
  const unmatchedKeywords = getUnmatchedKeywords();

  return (
    <Card className={`p-6 ${className}`} variant="bordered">
      <h2 className="text-xl font-semibold text-slate-900 mb-6">Skill Matching</h2>

      {!selectedProfile ? (
        <p className="text-slate-500">Please select a profile first</p>
      ) : (
        <>
          <p className="text-slate-700 mb-6">
            Match your profile skills against the extracted keywords from the job offer.
          </p>

          {keywords.length === 0 ? (
            <p className="text-warning-600 mb-4">
              No keywords extracted yet. Please extract keywords from a job offer first.
            </p>
          ) : (
            <>
              <div className="mb-4">
                <p className="text-sm text-slate-500 mb-2">Extracted Keywords: {keywords.length}</p>
              </div>

              <Button
                onClick={handleMatch}
                disabled={isLoading || keywords.length === 0}
                isLoading={isLoading}
                variant="primary"
                size="md"
              >
                Match Skills
              </Button>

              {error && (
                <div className="mt-4 p-3 bg-danger-50 text-danger-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {matchResult && (
                <div className="mt-6 space-y-4">
                  {/* Matched Skills */}
                  <div>
                    <h3 className="font-medium text-slate-900 mb-2">
                      Matched Skills ({matchedSkillNames.length})
                    </h3>
                    {matchedSkillNames.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {matchedSkillNames.map((name, index) => (
                          <Tag key={index} size="md" color="success">
                            {name}
                          </Tag>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500 text-sm">No matched skills</p>
                    )}
                  </div>

                  {/* Unmatched Keywords */}
                  <div>
                    <h3 className="font-medium text-slate-900 mb-2">
                      Unmatched Keywords ({unmatchedKeywords.length})
                    </h3>
                    {unmatchedKeywords.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {unmatchedKeywords.map((keyword, index) => (
                          <Tag key={index} size="md" color="warning">
                            {keyword}
                          </Tag>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500 text-sm">All keywords matched!</p>
                    )}
                  </div>

                  {/* Match Score */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600">
                      Match Score:{' '}
                      {matchResult.match_score
                        ? `${(matchResult.match_score * 100).toFixed(1)}%`
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
}

export default SkillMatcher;
