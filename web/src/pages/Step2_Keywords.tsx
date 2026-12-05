import { Layout } from '../components/Layout';
import { ProfileSelector } from '../components/Profile';
import { JobOfferLoader } from '../components/JobOffer';
import { KeywordDisplay, KeywordList } from '../components/Keywords';
import { Button, Card } from '../components/common';
import { useJobOffer } from '../hooks';
import { useNavigate } from 'react-router-dom';

/**
 * Step 2: Extracted Keywords
 * Displays keywords extracted from the job offer.
 */
export function Step2_Keywords() {
  const { extractKeywordsFromJobOffer, hasJobOffer } = useJobOffer();
  const navigate = useNavigate();

  const handleExtract = async () => {
    if (!hasJobOffer) {
      alert('Please load a job offer first');
      return;
    }

    try {
      await extractKeywordsFromJobOffer();
    } catch (error) {
      console.error('Failed to extract keywords:', error);
    }
  };

  const handleNext = () => {
    navigate('/step3');
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Step 2: Extracted Keywords</h1>
            <p className="text-slate-600 mt-1">
              Review the keywords extracted from your job offer.
            </p>
          </div>

          {/* Profile Selection */}
          <Card>
            <ProfileSelector />
          </Card>

          {/* Job Offer Reference */}
          <JobOfferLoader />

          {/* Extract Button */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Click below to extract keywords from the job offer text
            </span>
            <Button variant="primary" onClick={handleExtract} disabled={!hasJobOffer}>
              Extract Keywords
            </Button>
          </div>

          {/* Keywords Display */}
          <KeywordDisplay />

          {/* Keywords List */}
          <KeywordList />

          {/* Navigation */}
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => navigate('/step1')}>
              Back
            </Button>
            <Button variant="primary" onClick={handleNext}>
              Next: Skill Matching
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Step2_Keywords;
