import { useAppStore } from '../../stores/useAppStore';
import { Card, Tag } from '../common';

/** Keyword display props */
export interface KeywordDisplayProps {
  className?: string;
}

/**
 * Component for displaying extracted keywords.
 * Shows the list of keywords with counts.
 *
 * @example
 * ```tsx
 * <KeywordDisplay />
 * ```
 */
export function KeywordDisplay({ className = '' }: KeywordDisplayProps) {
  const { items: keywords } = useAppStore((state) => state.keywords);

  if (keywords.length === 0) {
    return (
      <Card className={`text-center py-12 ${className}`}>
        <p className="text-slate-500">No keywords extracted yet</p>
        <p className="text-sm text-slate-400 mt-2">
          Extract keywords from a job offer to see results
        </p>
      </Card>
    );
  }

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Extracted Keywords</h2>
        <span className="text-sm text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
          {keywords.length} keywords
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {keywords.map((keyword, index) => (
          <Tag key={index} size="md" color="primary">
            {keyword}
          </Tag>
        ))}
      </div>
    </Card>
  );
}

export default KeywordDisplay;
