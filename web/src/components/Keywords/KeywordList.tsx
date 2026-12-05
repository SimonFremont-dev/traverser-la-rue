import { useCallback } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { Card, Tag } from '../common';

/** Keyword list props */
export interface KeywordListProps {
  onRemove?: (keyword: string) => void;
  className?: string;
}

/**
 * Component for displaying a list of keywords with optional removal.
 *
 * @example
 * ```tsx
 * <KeywordList onRemove={(keyword) => console.log('Removed:', keyword)} />
 * ```
 */
export function KeywordList({ onRemove, className = '' }: KeywordListProps) {
  const { items: keywords, remove } = useAppStore((state) => state.keywords);

  const handleRemove = useCallback(
    (keyword: string) => {
      remove(keyword);
      onRemove?.(keyword);
    },
    [remove, onRemove]
  );

  if (keywords.length === 0) {
    return (
      <Card className={`text-center py-8 ${className}`}>
        <p className="text-slate-500 text-sm">No keywords to display</p>
      </Card>
    );
  }

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <h2 className="text-lg font-semibold text-slate-900">Keywords</h2>

      <div className="flex flex-wrap gap-2">
        {keywords.map((keyword, index) => (
          <Tag
            key={index}
            size="md"
            color="primary"
            isRemovable={Boolean(onRemove)}
            onRemove={() => handleRemove(keyword)}
          >
            {keyword}
          </Tag>
        ))}
      </div>
    </Card>
  );
}

export default KeywordList;
