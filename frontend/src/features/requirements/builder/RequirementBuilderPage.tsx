import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Wand2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import { useBuilderContextQuery, useSaveBuilderSelectionsMutation } from '../builder-queries';
import { LibraryItemType } from '@/types/library-items';
import type { BuildRequirementVersionPayload } from '@/api/requirement-builder';
import { libraryItemsApi } from '@/api/library-items';

interface SelectedLibraryItem {
  id: string;
  libraryId: string;
  name: string;
  type: string;
}

interface SelectedTemplate {
  id: string;
  name: string;
  version: number;
}

interface SelectedGenerationRule {
  id: string;
  name: string;
  version: number;
}

export function RequirementBuilderPage({
  projectId,
  requirementId,
  backTo,
}: {
  projectId: string;
  requirementId: string;
  backTo: string;
}) {
  const contextQuery = useBuilderContextQuery(projectId, requirementId);
  const saveSelectionsMutation = useSaveBuilderSelectionsMutation(projectId, requirementId);

  const [selectedItems, setSelectedItems] = useState<SelectedLibraryItem[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<SelectedTemplate | null>(null);
  const [selectedGenerationRule, setSelectedGenerationRule] = useState<SelectedGenerationRule | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [createdVersion, setCreatedVersion] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [libraryItems, setLibraryItems] = useState<Map<string, any[]>>(new Map());
  const [itemsLoading, setItemsLoading] = useState(false);

  // Load library items after context loads
  useEffect(() => {
    if (!contextQuery.data || itemsLoading || libraryItems.size > 0) return;

    const loadItems = async () => {
      setItemsLoading(true);
      const items = new Map<string, any[]>();
      try {
        for (const library of contextQuery.data.accessibleLibraries) {
          const roots = await libraryItemsApi.listRoots(library.id);
          const allItems = await flattenItems(roots, library.id);
          items.set(library.id, allItems);
        }
        setLibraryItems(items);
      } catch {
        // Silently fail - items will be empty
      } finally {
        setItemsLoading(false);
      }
    };

    loadItems();
  }, [contextQuery.data, itemsLoading, libraryItems.size]);

  const selectableItems = useMemo(() => {
    if (!contextQuery.data) return [];
    const items: Array<{ id: string; libraryId: string; name: string; libraryName: string; type: string }> = [];
    for (const library of contextQuery.data.accessibleLibraries) {
      const libItems = libraryItems.get(library.id) || [];
      items.push(
        ...libItems.map((item) => ({
          id: item.id,
          libraryId: library.id,
          name: item.name,
          libraryName: library.name,
          type: item.type,
        })),
      );
    }
    return items.filter((i) => i.type === LibraryItemType.FEATURE || i.type === LibraryItemType.FLOW) ;
  }, [contextQuery.data, libraryItems]);

  const templateItems = useMemo(() => {
    if (!contextQuery.data) return [];
    const items: Array<{ id: string; name: string; libraryName: string }> = [];
    for (const library of contextQuery.data.accessibleLibraries) {
      const libItems = libraryItems.get(library.id) || [];
      items.push(
        ...libItems
          .filter((i) => i.type === LibraryItemType.TEMPLATE)
          .map((item) => ({
            id: item.id,
            name: item.name,
            libraryName: library.name,
          })),
      );
    }
    return items;
  }, [contextQuery.data, libraryItems]);

  const generationRuleItems = useMemo(() => {
    if (!contextQuery.data) return [];
    const items: Array<{ id: string; name: string; libraryName: string }> = [];
    for (const library of contextQuery.data.accessibleLibraries) {
      const libItems = libraryItems.get(library.id) || [];
      items.push(
        ...libItems
          .filter((i) => i.type === LibraryItemType.GENERATION_RULE)
          .map((item) => ({
            id: item.id,
            name: item.name,
            libraryName: library.name,
          })),
      );
    }
    return items;
  }, [contextQuery.data, libraryItems]);

  const handleSelectItem = (item: any) => {
    if (selectedItems.some((s) => s.id === item.id)) {
      setSelectedItems(selectedItems.filter((s) => s.id !== item.id));
    } else {
      setSelectedItems([
        ...selectedItems,
        { id: item.id, libraryId: item.libraryId, name: item.name, type: item.type },
      ]);
    }
  };

  const handleRemoveSelectedItem = (id: string) => {
    setSelectedItems(selectedItems.filter((s) => s.id !== id));
  };

  const handleSelectTemplate = (template: any) => {
    if (selectedTemplate?.id === template.id) {
      setSelectedTemplate(null);
    } else {
      setSelectedTemplate({ id: template.id, name: template.name, version: 1 });
    }
  };

  const handleSelectGenerationRule = (rule: any) => {
    if (selectedGenerationRule?.id === rule.id) {
      setSelectedGenerationRule(null);
    } else {
      setSelectedGenerationRule({ id: rule.id, name: rule.name, version: 1 });
    }
  };

  const canGenerate = selectedItems.length > 0 && selectedTemplate && selectedGenerationRule;

  const handleGenerate = async () => {
    if (!canGenerate) {
      toast({
        title: 'Missing selections',
        description: 'Please select at least one item, a template, and a generation rule.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const payload: BuildRequirementVersionPayload = {
        selections: selectedItems.map((s) => ({ libraryItemId: s.id })),
        templateItemId: selectedTemplate.id,
        generationRuleItemId: selectedGenerationRule.id,
      };

      const version = await saveSelectionsMutation.mutateAsync(payload);
      setPreview(version.renderedOutput);
      setCreatedVersion(version);
    } catch (err) {
      toast({
        title: 'Error generating version',
        description: err instanceof ApiError ? err.message : 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Loading states
  if (contextQuery.isLoading) return <LoadingState rows={5} />;

  if (contextQuery.error) {
    const err = contextQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    return <NetworkErrorState onRetry={() => void contextQuery.refetch()} />;
  }

  const context = contextQuery.data;
  if (!context) return <NotFoundState />;

  if (itemsLoading) return <LoadingState rows={5} />;

  const { requirement } = context;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={backTo}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to requirement
        </Link>
      </Button>

      {createdVersion ? (
        <VersionCreatedSuccess version={createdVersion} backTo={backTo} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold">Requirement Builder</h1>
              <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{requirement.title}</p>
            </div>
          </div>

          <Separator />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Selectable Items Section */}
              <div>
                <h2 className="mb-3 font-medium">1. Select Items</h2>
                <p className="mb-3 text-sm text-[var(--color-muted-foreground)]">
                  Select Feature and Flow items to include in your requirement.
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto border rounded p-3">
                  {selectableItems.length === 0 ? (
                    <p className="text-sm text-[var(--color-muted-foreground)]">No items available</p>
                  ) : (
                    selectableItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-[var(--color-accent)] transition-colors"
                        onClick={() => handleSelectItem(item)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedItems.some((s) => s.id === item.id)}
                          onChange={() => {}}
                          className="cursor-pointer"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-[var(--color-muted-foreground)]">{item.libraryName}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {item.type}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Template Selection */}
              <div>
                <h2 className="mb-3 font-medium">2. Choose Template</h2>
                <p className="mb-3 text-sm text-[var(--color-muted-foreground)]">
                  Select a template to define the output structure.
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded p-3">
                  {templateItems.length === 0 ? (
                    <p className="text-sm text-[var(--color-muted-foreground)]">No templates available</p>
                  ) : (
                    templateItems.map((template) => (
                      <div
                        key={template.id}
                        className="flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-[var(--color-accent)] transition-colors"
                        onClick={() => handleSelectTemplate(template)}
                      >
                        <input
                          type="radio"
                          checked={selectedTemplate?.id === template.id}
                          onChange={() => {}}
                          className="cursor-pointer"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{template.name}</p>
                          <p className="text-xs text-[var(--color-muted-foreground)]">{template.libraryName}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Generation Rule Selection */}
              <div>
                <h2 className="mb-3 font-medium">3. Choose Generation Rule</h2>
                <p className="mb-3 text-sm text-[var(--color-muted-foreground)]">
                  Select a generation rule to transform your selections.
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded p-3">
                  {generationRuleItems.length === 0 ? (
                    <p className="text-sm text-[var(--color-muted-foreground)]">No generation rules available</p>
                  ) : (
                    generationRuleItems.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-[var(--color-accent)] transition-colors"
                        onClick={() => handleSelectGenerationRule(rule)}
                      >
                        <input
                          type="radio"
                          checked={selectedGenerationRule?.id === rule.id}
                          onChange={() => {}}
                          className="cursor-pointer"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{rule.name}</p>
                          <p className="text-xs text-[var(--color-muted-foreground)]">{rule.libraryName}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Selected Items Summary */}
            <div className="space-y-4">
              <div className="border rounded p-4 bg-[var(--color-muted)]">
                <h3 className="font-medium mb-3">Selected Items</h3>
                {selectedItems.length === 0 ? (
                  <p className="text-sm text-[var(--color-muted-foreground)]">None selected</p>
                ) : (
                  <div className="space-y-2">
                    {selectedItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 p-2 bg-white rounded text-sm">
                        <span>{item.name}</span>
                        <button
                          onClick={() => handleRemoveSelectedItem(item.id)}
                          className="text-[var(--color-muted-foreground)] hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Separator className="my-3" />

                <div className="space-y-2 text-sm">
                  <div>
                    <p className="text-[var(--color-muted-foreground)]">Template</p>
                    <p className="font-medium">{selectedTemplate?.name || 'Not selected'}</p>
                  </div>
                  <div>
                    <p className="text-[var(--color-muted-foreground)]">Generation Rule</p>
                    <p className="font-medium">{selectedGenerationRule?.name || 'Not selected'}</p>
                  </div>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={!canGenerate || isGenerating}
                  className="w-full mt-4"
                >
                  <Wand2 className="mr-2 h-4 w-4" />
                  {isGenerating ? 'Generating...' : 'Generate Preview'}
                </Button>
              </div>
            </div>
          </div>

          {preview && <PreviewSection preview={preview} />}
        </>
      )}
    </div>
  );
}

function PreviewSection({ preview }: { preview: any }) {
  return (
    <>
      <Separator />
      <div>
        <h2 className="mb-3 font-medium">4. Preview</h2>
        <div className="border rounded p-4 bg-[var(--color-muted)] space-y-4">
          <div>
            <h3 className="font-medium text-sm mb-2">User Story Title</h3>
            <p className="text-sm">{preview.userStoryTitle}</p>
          </div>
          <div>
            <h3 className="font-medium text-sm mb-2">Description</h3>
            <p className="text-sm whitespace-pre-wrap">{preview.userStoryDescription}</p>
          </div>
          {preview.acceptanceCriteria && preview.acceptanceCriteria.length > 0 && (
            <div>
              <h3 className="font-medium text-sm mb-2">Acceptance Criteria</h3>
              <div className="space-y-2">
                {preview.acceptanceCriteria.map((ac: any, idx: number) => (
                  <div key={idx} className="text-sm p-2 bg-white rounded">
                    <p>
                      <strong>Given</strong> {ac.given}
                    </p>
                    <p>
                      <strong>When</strong> {ac.when}
                    </p>
                    <p>
                      <strong>Then</strong> {ac.then}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function VersionCreatedSuccess({ version, backTo }: { version: any; backTo: string }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-green-200 bg-green-50 p-6">
        <h2 className="font-semibold text-green-900 mb-2">Version created successfully!</h2>
        <p className="text-sm text-green-700 mb-4">Version {version.versionNumber} has been created.</p>
        <div className="flex gap-2">
          <Button asChild variant="default" size="sm">
            <Link to={backTo}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to requirement
            </Link>
          </Button>
        </div>
      </div>

      <div>
        <h3 className="font-medium mb-3">Generated Output</h3>
        <div className="border rounded p-4 bg-[var(--color-muted)] space-y-4">
          {version.renderedOutput && <PreviewSection preview={version.renderedOutput} />}
        </div>
      </div>
    </div>
  );
}

async function flattenItems(items: any[], libraryId: string): Promise<any[]> {
  const result = [];
  for (const item of items) {
    result.push(item);
    try {
      const children = await libraryItemsApi.listChildren(libraryId, item.id);
      if (children && children.length > 0) {
        result.push(...(await flattenItems(children, libraryId)));
      }
    } catch {
      // Silently skip children loading errors
    }
  }
  return result;
}
