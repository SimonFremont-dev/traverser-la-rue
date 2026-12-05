import { useState, useEffect } from 'react';
import { Card, Button, Loader } from '../common';

/** Resume preview props */
export interface ResumePreviewProps {
  className?: string;
}

/**
 * Component for previewing generated resume.
 * Supports text and HTML formats.
 *
 * @example
 * ```tsx
 * <ResumePreview />
 * ```
 */
export function ResumePreview({ className = '' }: ResumePreviewProps) {
  const [resumeText, setResumeText] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // In a real implementation, this would fetch from the API
  // For now, we'll simulate loading
  useEffect(() => {
    const loadResume = async () => {
      setIsLoading(true);
      try {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 500));
        setResumeText(
          `
# Professional Resume

## Summary

Experienced software developer with expertise in building web applications.

## Skills

- JavaScript/TypeScript
- React
- Node.js
- Go
- Database Design
- API Development

## Experience

### Senior Developer
Company XYZ - 2020 - Present
- Built scalable web applications
- Led development team
- Implemented CI/CD pipelines

### Developer
Company ABC - 2017 - 2020
- Developed features
- Fixed bugs
- Wrote tests
        `.trim()
        );
      } catch (err) {
        setError('Failed to load resume');
      } finally {
        setIsLoading(false);
      }
    };
    loadResume();
  }, []);

  const formatText = (text: string) => {
    return text.split('\n').map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <h2 key={index} className="text-2xl font-bold mt-6 mb-4">
            {line.substring(2)}
          </h2>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h3 key={index} className="text-xl font-semibold mt-4 mb-3">
            {line.substring(3)}
          </h3>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={index} className="ml-6">
            {line.substring(2)}
          </li>
        );
      }
      if (line.trim() === '') {
        return null;
      }
      return (
        <p key={index} className="mb-3">
          {line}
        </p>
      );
    });
  };

  if (isLoading) {
    return (
      <Card className={`flex items-center justify-center py-12 ${className}`}>
        <Loader size="lg" message="Generating resume..." />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`text-center py-12 ${className}`}>
        <p className="text-danger-600">{error}</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Resume Preview</h2>
        <Button variant="primary">Download</Button>
      </div>

      <div className="prose max-w-none bg-white p-6 rounded-lg border border-slate-200 min-h-[300px]">
        {formatText(resumeText)}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
        <span className="text-sm text-slate-500">{resumeText.split('\n').length} lines</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            Copy
          </Button>
          <Button variant="outline" size="sm">
            Share
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default ResumePreview;
