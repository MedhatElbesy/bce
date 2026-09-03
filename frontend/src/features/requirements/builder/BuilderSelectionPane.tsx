import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { LibraryItemResponse } from '@/types/library-items';

interface BuilderSelectionPaneProps {
  selectedItems: Map<string, LibraryItemResponse>;
  selectedTemplate: LibraryItemResponse | null;
  selectedGenerationRule: LibraryItemResponse | null;
  onRemoveItem: (id: string) => void;
  onRemoveTemplate: () => void;
  onRemoveGenerationRule: () => void;
}

export function BuilderSelectionPane({
  selectedItems,
  selectedTemplate,
  selectedGenerationRule,
  onRemoveItem,
  onRemoveTemplate,
  onRemoveGenerationRule,
}: BuilderSelectionPaneProps) {
  const items = Array.from(selectedItems.values());

  return (
    <div className="flex flex-col h-full bg-[var(--color-card)] rounded-lg border border-[var(--color-border)] overflow-y-auto">
      <div className="p-4 space-y-4">
        {/* Selected Feature/Flow Items */}
        <div>
          <h3 className="font-medium text-sm mb-3">Selected Items</h3>
          {items.length === 0 ? (
            <p className="text-xs text-[var(--color-muted-foreground)]">None selected</p>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--color-muted)]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <Badge variant="outline" className="text-xs mt-1">
                      {item.type}
                    </Badge>
                  </div>
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="shrink-0 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
                    aria-label={`Remove ${item.name}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Separator />

        {/* Template */}
        <div>
          <h3 className="font-medium text-sm mb-3">Template</h3>
          {selectedTemplate ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--color-muted)]">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{selectedTemplate.name}</p>
              </div>
              <button
                onClick={onRemoveTemplate}
                className="shrink-0 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
                aria-label="Remove template"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-muted-foreground)]">Not selected</p>
          )}
        </div>

        <Separator />

        {/* Generation Rule */}
        <div>
          <h3 className="font-medium text-sm mb-3">Generation Rule</h3>
          {selectedGenerationRule ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--color-muted)]">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{selectedGenerationRule.name}</p>
              </div>
              <button
                onClick={onRemoveGenerationRule}
                className="shrink-0 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
                aria-label="Remove generation rule"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-muted-foreground)]">Not selected</p>
          )}
        </div>
      </div>
    </div>
  );
}
