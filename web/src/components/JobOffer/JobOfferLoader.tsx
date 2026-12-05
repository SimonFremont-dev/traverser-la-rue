import { useState, useRef, useCallback } from 'react';
import { useJobOffer } from '../../hooks';
import { Card, Button, Textarea } from '../common';

/** Job offer loader props */
export interface JobOfferLoaderProps {
  onTextChange?: (text: string) => void;
  onLoad?: (text: string) => void;
  className?: string;
}

/**
 * Component for loading job offer text from various sources.
 * Supports text input, file upload, and URL paste.
 *
 * @example
 * ```tsx
 * <JobOfferLoader onLoad={(text) => console.log('Text loaded:', text)} />
 * ```
 */
export function JobOfferLoader({ onTextChange, onLoad, className = '' }: JobOfferLoaderProps) {
  const { jobOfferText, loadFromText, hasJobOffer, getCharacterCount, getWordCount } =
    useJobOffer();
  const [text, setText] = useState(jobOfferText || '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleTextChange = useCallback(
    (value: string) => {
      setText(value);
      loadFromText(value);
      onTextChange?.(value);
    },
    [loadFromText, onTextChange]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const pastedText = e.clipboardData.getData('text/plain');
      if (pastedText) {
        handleTextChange(pastedText);
        onLoad?.(pastedText);
      }
    },
    [handleTextChange, onLoad]
  );

  const handleClear = useCallback(() => {
    handleTextChange('');
    if (textareaRef.current) {
      textareaRef.current.value = '';
    }
  }, [handleTextChange]);

  const handleSubmit = useCallback(() => {
    if (text.trim()) {
      onLoad?.(text);
    }
  }, [text, onLoad]);

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Job Offer</h2>
        {hasJobOffer() && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>{getCharacterCount()} characters</span>
            <span className="text-slate-300">|</span>
            <span>{getWordCount()} words</span>
          </div>
        )}
      </div>

      <Textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        onPaste={handlePaste}
        placeholder="Paste your job offer text here, or type directly..."
        rows={8}
        className="min-h-[200px]"
      />

      <p className="text-sm text-slate-500">
        You can also paste text from a job posting, upload a file, or enter a URL below.
      </p>

      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" type="button" onClick={handleClear} disabled={!hasJobOffer()}>
          Clear
        </Button>
        <Button variant="primary" type="button" onClick={handleSubmit} disabled={!hasJobOffer()}>
          Use This Text
        </Button>
      </div>
    </Card>
  );
}

export default JobOfferLoader;
