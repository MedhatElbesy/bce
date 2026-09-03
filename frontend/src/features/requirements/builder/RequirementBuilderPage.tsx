import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import { useBuilderContextQuery, useSaveBuilderSelectionsMutation } from '../builder-queries';
import { LibraryItemType } from '@/types/library-items';
import type { AcceptanceCriteriaFormat } from '@/types/requirements';
import type { BuildRequirementVersionPayload } from '@/api/requirement-builder';
import type { LibraryItemResponse } from '@/types/library-items';
import { BuilderLibraryPane } from './BuilderLibraryPane';
import { BuilderItemSelector } from './BuilderItemSelector';
import { useBuilderSelection } from './useBuilderSelection';
import { useBuilderPreview } from './useBuilderPreview';
import { BuilderFormatSelector } from './BuilderFormatSelector';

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

  const {
    state: selectionState,
    selectParent,
    deselectChild,
    reselectChild,
    selectAC,
    deselectAC,
  } = useBuilderSelection();

  const [selectedTemplate, setSelectedTemplate] = useState<LibraryItemResponse | null>(null);
  const [selectedGenerationRule, setSelectedGenerationRule] = useState<LibraryItemResponse | null>(null);
  const [format, setFormat] = useState<AcceptanceCriteriaFormat>('GHERKIN');
  const [createdVersion, setCreatedVersion] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedItems, setSelectedItems] = useState<LibraryItemResponse[]>([]);

  const handleSelectParent = (itemId: string, item: LibraryItemResponse) => {
    selectParent(itemId, []);
    setSelectedItems((prev) => {
      const filtered = prev.filter((i) => i.id !== itemId);
      return [...filtered, item];
    });
  };

  const handleDeselectChild = (itemId: string) => {
    deselectChild(itemId);
    setSelectedItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleReselectChild = (itemId: string, item?: LibraryItemResponse) => {
    reselectChild(itemId);
    if (item) {
      setSelectedItems((prev) => {
        const exists = prev.some((i) => i.id === itemId);
        if (exists) return prev;
        return [...prev, item];
      });
    }
  };

  const handleSelectAC = (itemId: string, acId: string) => {
    selectAC(itemId, acId);
  };

  const handleDeselectAC = (itemId: string, acId: string) => {
    deselectAC(itemId, acId);
  };

  const payload: BuildRequirementVersionPayload = useMemo(
    () => {
      // Convert selectedAcceptanceCriteriaIds from Record<string, Set<string>> to Record<string, string[]>
      const selectedAcceptanceCriteriaIds: Record<string, string[]> = {};
      for (const [itemId, acIdSet] of Object.entries(selectionState.selectedAcceptanceCriteriaIds)) {
        if (acIdSet instanceof Set && acIdSet.size > 0) {
          selectedAcceptanceCriteriaIds[itemId] = Array.from(acIdSet);
        }
      }

      return {
        selections: Array.from(selectionState.selectedNodeIds).map((id) => ({
          libraryItemId: id,
        })),
        templateItemId: selectedTemplate?.id || '',
        generationRuleItemId: selectedGenerationRule?.id || '',
        acceptanceCriteriaFormat: format,
        selectedAcceptanceCriteriaIds: Object.keys(selectedAcceptanceCriteriaIds).length > 0 ? selectedAcceptanceCriteriaIds : undefined,
      };
    },
    [selectionState.selectedNodeIds, selectionState.selectedAcceptanceCriteriaIds, selectedTemplate, selectedGenerationRule, format],
  );

  const { preview, isLoading: isPreviewLoading, error: previewError } = useBuilderPreview(
    selectedItems,
    selectedTemplate,
    selectedGenerationRule,
    contextQuery.data?.requirement.title || 'Requirement',
    format,
    !!(selectedTemplate && selectedGenerationRule && selectionState.selectedNodeIds.size > 0),
    selectionState.selectedAcceptanceCriteriaIds,
  );

  const handleSave = async () => {
    if (!selectedTemplate || !selectedGenerationRule || selectionState.selectedNodeIds.size === 0) {
      toast({
        title: 'Missing selections',
        description: 'Please select library items, template, and generation rule.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      const version = await saveSelectionsMutation.mutateAsync(payload);
      setCreatedVersion(version);
    } catch (err) {
      toast({
        title: 'Error saving requirement',
        description: err instanceof ApiError ? err.message : 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (contextQuery.isLoading) return <LoadingState rows={5} />;

  if (contextQuery.error) {
    const err = contextQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    return <NetworkErrorState onRetry={() => void contextQuery.refetch()} />;
  }

  const context = contextQuery.data;
  if (!context) return <NotFoundState />;

  const { requirement, accessibleLibraries } = context;

  return (
    <div className="flex flex-col gap-6 h-full">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={backTo}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to requirements
        </Link>
      </Button>

      {createdVersion ? (
        <VersionCreatedSuccess version={createdVersion} backTo={backTo} format={format} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold">Requirement Builder</h1>
              <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{requirement.title}</p>
            </div>
            <Button
              onClick={handleSave}
              disabled={!selectedTemplate || !selectedGenerationRule || selectionState.selectedNodeIds.size === 0 || isSaving}
              className="shrink-0"
            >
              <Save className="mr-2 h-4 w-4" />
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
          </div>

          <Separator />

          {/* 3-Pane Layout */}
          <div className="grid gap-4 flex-1 min-h-0 grid-cols-3">
            {/* Left: Library Tree */}
            <BuilderLibraryPane
              libraries={accessibleLibraries}
              selectionState={selectionState}
              onSelectParent={handleSelectParent}
              onDeselectChild={handleDeselectChild}
              onReselectChild={handleReselectChild}
              selectableTypes={[LibraryItemType.FEATURE, LibraryItemType.FLOW]}
              onSelectAC={handleSelectAC}
              onDeselectAC={handleDeselectAC}
            />

            {/* Middle: Configuration */}
            <div className="flex flex-col gap-4">
              {/* Templates */}
              <div className="flex flex-col h-1/4 bg-[var(--color-card)] rounded-lg border border-[var(--color-border)] overflow-hidden">
                <div className="p-3 border-b border-[var(--color-border)]">
                  <h3 className="font-medium text-sm">Template</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                  <BuilderItemSelector
                    libraries={accessibleLibraries}
                    itemType={LibraryItemType.TEMPLATE}
                    selected={selectedTemplate}
                    onSelect={setSelectedTemplate}
                  />
                </div>
              </div>

              {/* Generation Rules */}
              <div className="flex flex-col h-1/4 bg-[var(--color-card)] rounded-lg border border-[var(--color-border)] overflow-hidden">
                <div className="p-3 border-b border-[var(--color-border)]">
                  <h3 className="font-medium text-sm">Generation Rule</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                  <BuilderItemSelector
                    libraries={accessibleLibraries}
                    itemType={LibraryItemType.GENERATION_RULE}
                    selected={selectedGenerationRule}
                    onSelect={setSelectedGenerationRule}
                  />
                </div>
              </div>

              {/* Format Selector */}
              <div className="flex-1 min-h-0 overflow-y-auto">
                <BuilderFormatSelector format={format} onFormatChange={setFormat} />
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className="flex flex-col bg-[var(--color-card)] rounded-lg border border-[var(--color-border)] overflow-hidden">
              <div className="p-3 border-b border-[var(--color-border)]">
                <h3 className="font-medium text-sm">Live Preview</h3>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                {previewError && (
                  <div className="text-xs text-[var(--color-destructive)] mb-2 p-2 bg-red-100 rounded">
                    {previewError}
                  </div>
                )}
                {isPreviewLoading && (
                  <p className="text-xs text-[var(--color-muted-foreground)]">Rendering...</p>
                )}
                {preview && !isPreviewLoading && (
                  <PreviewContent preview={preview} format={format} />
                )}
                {!preview && !isPreviewLoading && !previewError && (
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    Select library items, template, and generation rule to see preview
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PreviewContent({
  preview,
  format,
}: {
  preview: any;
  format: AcceptanceCriteriaFormat;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-medium text-xs mb-1">User Story</h4>
        <p className="text-xs">{preview.userStoryTitle}</p>
      </div>
      <div>
        <h4 className="font-medium text-xs mb-1">Description</h4>
        <p className="text-xs whitespace-pre-wrap">{preview.userStoryDescription}</p>
      </div>
      {preview.acceptanceCriteria && preview.acceptanceCriteria.length > 0 && (
        <div>
          <h4 className="font-medium text-xs mb-1">Acceptance Criteria</h4>
          <div className="space-y-1">
            {preview.acceptanceCriteria.map((ac: any, idx: number) => (
              <div key={idx} className="text-xs p-2 bg-[var(--color-muted)] rounded">
                {format === 'GHERKIN' ? (
                  <>
                    <p>
                      <strong>Given:</strong> {ac.given}
                    </p>
                    <p>
                      <strong>When:</strong> {ac.when}
                    </p>
                    <p>
                      <strong>Then:</strong> {ac.then}
                    </p>
                  </>
                ) : (
                  <p className="whitespace-pre-wrap">{ac.given}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VersionCreatedSuccess({
  version,
  backTo,
  format,
}: {
  version: any;
  backTo: string;
  format: AcceptanceCriteriaFormat;
}) {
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
        <div className="border rounded p-4 bg-[var(--color-muted)]">
          {version.renderedOutput && (
            <PreviewContent preview={version.renderedOutput} format={format} />
          )}
        </div>
      </div>
    </div>
  );
}
