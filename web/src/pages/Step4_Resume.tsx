import { Layout } from '../components/Layout';
import { ProfileSelector } from '../components/Profile';
import { ResumePreview, ResumeActions } from '../components/Resume';
import { Card } from '../components/common';
import { useNavigate } from 'react-router-dom';

/**
 * Step 4: Resume Generation
 * Generates and displays the resume based on the matched skills.
 */
export function Step4_Resume() {
  const navigate = useNavigate();

  const handleDownload = () => {
    console.log('Download resume');
    // In a real implementation, this would trigger a download
  };

  const handleCopy = () => {
    console.log('Copy to clipboard');
    // In a real implementation, this would copy to clipboard
  };

  const handleShare = () => {
    console.log('Share resume');
    // In a real implementation, this would share the resume
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Step 4: Generate Resume</h1>
            <p className="text-slate-600 mt-1">Review and download your personalized resume.</p>
          </div>

          {/* Profile Selection */}
          <Card>
            <ProfileSelector />
          </Card>

          {/* Resume Preview */}
          <ResumePreview />

          {/* Resume Actions */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Actions</h2>
              <ResumeActions
                onDownload={handleDownload}
                onCopy={handleCopy}
                onShare={handleShare}
              />
            </div>
          </Card>

          {/* Navigation */}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => navigate('/step3')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Step4_Resume;
