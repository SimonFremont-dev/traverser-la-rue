import React from 'react';
import { Button } from '../common';

/** Resume actions props */
export interface ResumeActionsProps {
  onDownload?: () => void;
  onCopy?: () => void;
  onShare?: () => void;
  className?: string;
}

/**
 * Component for resume actions (download, copy, share).
 *
 * @example
 * ```tsx
 * <ResumeActions
 *   onDownload={() => downloadResume()}
 *   onCopy={() => copyToClipboard()}
 *   onShare={() => shareResume()}
 * />
 * ```
 */
export function ResumeActions({ onDownload, onCopy, onShare, className = '' }: ResumeActionsProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    onCopy?.();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Button
        variant="primary"
        leftIcon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
        }
        onClick={onDownload}
      >
        Download
      </Button>

      <Button
        variant="outline"
        leftIcon={
          copied ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          )
        }
        onClick={handleCopy}
      >
        {copied ? 'Copied!' : 'Copy'}
      </Button>

      {onShare && (
        <Button
          variant="outline"
          leftIcon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.368a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
          }
          onClick={onShare}
        >
          Share
        </Button>
      )}
    </div>
  );
}

export default ResumeActions;
