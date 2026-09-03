import type { AcceptanceCriteriaFormat } from '@/types/requirements';

interface BuilderFormatSelectorProps {
  format: AcceptanceCriteriaFormat;
  onFormatChange: (format: AcceptanceCriteriaFormat) => void;
}

export function BuilderFormatSelector({
  format,
  onFormatChange,
}: BuilderFormatSelectorProps) {
  return (
    <div className="flex flex-col gap-2 p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)]">
      <label className="text-xs font-medium">Acceptance Criteria Format</label>
      <div className="flex gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="format"
            value="GHERKIN"
            checked={format === 'GHERKIN'}
            onChange={() => onFormatChange('GHERKIN')}
            className="cursor-pointer"
          />
          <span className="text-xs">Gherkin</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="format"
            value="BULLET_POINTS"
            checked={format === 'BULLET_POINTS'}
            onChange={() => onFormatChange('BULLET_POINTS')}
            className="cursor-pointer"
          />
          <span className="text-xs">Bullet Points</span>
        </label>
      </div>
    </div>
  );
}
