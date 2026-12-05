import { Layout } from '../components/Layout';
import { JobOfferLoader, UrlFetcher } from '../components/JobOffer';
import { ProfileSelector } from '../components/Profile';
import { Card } from '../components/common';

/**
 * Step 1: Load Job Offer
 * Allows users to load job offer text from various sources.
 */
export function Step1_LoadJobOffer() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Step 1: Load Job Offer</h1>
            <p className="text-slate-600 mt-1">
              Start by loading the job offer you want to process.
            </p>
          </div>

          {/* Profile Selection */}
          <Card>
            <ProfileSelector />
          </Card>

          {/* Job Offer Input */}
          <JobOfferLoader onLoad={() => console.log('Job offer loaded')} />

          {/* URL Fetcher */}
          <UrlFetcher />

          {/* Instructions */}
          <Card variant="bordered" className="bg-slate-50">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">How to load a job offer:</h2>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-1" />
                <span>Paste the job offer text directly into the text area</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-1" />
                <span>Enter a URL to fetch the job offer from a webpage</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex-shrink-0 w-2 h-2 bg-slate-300 rounded-full mt-1" />
                <span>Upload a file (coming soon)</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

export default Step1_LoadJobOffer;
