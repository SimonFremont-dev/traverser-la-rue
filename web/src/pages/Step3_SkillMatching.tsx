import { Layout } from '../components/Layout';
import { ProfileSelector } from '../components/Profile';
import { SkillMatcher, SkillAdder } from '../components/Skills';
import { KeywordList } from '../components/Keywords';
import { Card } from '../components/common';
import { useNavigate } from 'react-router-dom';

/**
 * Step 3: Skill Matching
 * Matches profile skills against job offer keywords.
 */
export function Step3_SkillMatching() {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Step 3: Skill Matching</h1>
            <p className="text-slate-600 mt-1">
              Match your skills against the job offer requirements.
            </p>
          </div>

          {/* Profile Selection */}
          <Card>
            <ProfileSelector />
          </Card>

          {/* Keywords Reference */}
          <KeywordList />

          {/* Skill Matcher */}
          <SkillMatcher />

          {/* Skill Adder */}
          <SkillAdder />

          {/* Navigation */}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => navigate('/step2')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Back
            </button>
            <button
              onClick={() => navigate('/step4')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
            >
              Next: Generate Resume
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Step3_SkillMatching;
