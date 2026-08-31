import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RenderingService } from './rendering.service';
import { TemplateEngine } from './engines/template-engine';
import { GenerationRuleEngine } from './engines/generation-rule-engine';
import { LibraryItemType } from '../library-items/schemas/library-item.schema';
import { LibraryScope } from '../libraries/schemas/library.schema';
import { LibrariesService } from '../libraries/libraries.service';
import { RenderInput } from './interfaces/render-input.interface';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('RenderingService', () => {
  let service: RenderingService;
  const itemModel = { findById: jest.fn() };
  const libraryModel = { findById: jest.fn() };
  const librariesService = {
    assertAccessible: jest.fn().mockResolvedValue(undefined),
  } as unknown as LibrariesService;

  const templateItemId = new Types.ObjectId();
  const ruleItemId = new Types.ObjectId();
  const libraryId = new Types.ObjectId();
  const userId = new Types.ObjectId().toString();

  const baseInput: Omit<
    RenderInput,
    'templateItemId' | 'generationRuleItemId'
  > = {
    requirementTitle: 'Login Requirement',
    selectionsSnapshot: [
      {
        libraryItemId: 'feature-1',
        type: LibraryItemType.FEATURE,
        version: 1,
        name: 'Login',
        content: {
          actor: 'customer',
          action: 'log in',
          goal: 'access my account',
        },
      },
    ],
    userId,
  };

  function mockTemplate(components: unknown) {
    itemModel.findById.mockImplementation((id: string) => {
      if (id === templateItemId.toString()) {
        return queryStub({
          _id: templateItemId,
          type: LibraryItemType.TEMPLATE,
          libraryId,
          version: 2,
          components,
        });
      }
      if (id === ruleItemId.toString()) {
        return queryStub({
          _id: ruleItemId,
          type: LibraryItemType.GENERATION_RULE,
          libraryId,
          version: 1,
        });
      }
      return queryStub(null);
    });
    libraryModel.findById.mockReturnValue(
      queryStub({ _id: libraryId, scope: LibraryScope.SYSTEM }),
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    (librariesService.assertAccessible as jest.Mock).mockResolvedValue(
      undefined,
    );
    service = new RenderingService(
      itemModel as never,
      libraryModel as never,
      librariesService,
      new TemplateEngine(),
      new GenerationRuleEngine(),
    );
  });

  it('renders a basic User Story from selection content via the Template', async () => {
    mockTemplate({
      userStory: 'As a {{actor}}, I want to {{action}}, so that {{goal}}.',
    });

    const result = await service.render({
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(result.renderedOutput.userStoryDescription).toBe(
      'As a customer, I want to log in, so that access my account.',
    );
    expect(result.renderedOutput.userStoryTitle).toBe('Login Requirement');
  });

  it("generates Acceptance Criteria from the Template's given/when/then entries", async () => {
    mockTemplate({
      userStory: '{{action}}',
      acceptanceCriteria: [
        {
          given: 'valid {{actor}}',
          when: '{{action}}',
          then: '{{goal}} is achieved',
        },
      ],
    });

    const result = await service.render({
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(result.renderedOutput.acceptanceCriteria).toEqual([
      {
        given: 'valid customer',
        when: 'log in',
        then: 'access my account is achieved',
      },
    ]);
  });

  it('rejects a malformed Template (missing components.userStory)', async () => {
    mockTemplate({});
    await expect(
      service.render({
        ...baseInput,
        templateItemId: templateItemId.toString(),
        generationRuleItemId: ruleItemId.toString(),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws for an unresolved template variable rather than emitting a placeholder-shaped string', async () => {
    mockTemplate({ userStory: '{{unknownVariable}}' });
    await expect(
      service.render({
        ...baseInput,
        templateItemId: templateItemId.toString(),
        generationRuleItemId: ruleItemId.toString(),
      }),
    ).rejects.toThrow('unknownVariable');
  });

  it('applies a GenerationRule action when its condition passes', async () => {
    itemModel.findById.mockImplementation((id: string) => {
      if (id === templateItemId.toString()) {
        return queryStub({
          _id: templateItemId,
          type: LibraryItemType.TEMPLATE,
          libraryId,
          version: 1,
          components: { userStory: '{{action}}' },
        });
      }
      if (id === ruleItemId.toString()) {
        return queryStub({
          _id: ruleItemId,
          type: LibraryItemType.GENERATION_RULE,
          libraryId,
          version: 1,
          condition: { type: 'item_selected', itemId: 'feature-1' },
          action: {
            type: 'add_acceptance_criteria',
            criteria: [{ given: 'g', when: 'w', then: 't' }],
          },
        });
      }
      return queryStub(null);
    });
    libraryModel.findById.mockReturnValue(
      queryStub({ _id: libraryId, scope: LibraryScope.SYSTEM }),
    );

    const result = await service.render({
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(result.renderedOutput.acceptanceCriteria).toEqual([
      { given: 'g', when: 'w', then: 't' },
    ]);
  });

  it('skips the GenerationRule action when its condition fails', async () => {
    itemModel.findById.mockImplementation((id: string) => {
      if (id === templateItemId.toString()) {
        return queryStub({
          _id: templateItemId,
          type: LibraryItemType.TEMPLATE,
          libraryId,
          version: 1,
          components: { userStory: '{{action}}' },
        });
      }
      if (id === ruleItemId.toString()) {
        return queryStub({
          _id: ruleItemId,
          type: LibraryItemType.GENERATION_RULE,
          libraryId,
          version: 1,
          condition: { type: 'item_selected', itemId: 'not-selected' },
          action: {
            type: 'add_acceptance_criteria',
            criteria: [{ given: 'g', when: 'w', then: 't' }],
          },
        });
      }
      return queryStub(null);
    });
    libraryModel.findById.mockReturnValue(
      queryStub({ _id: libraryId, scope: LibraryScope.SYSTEM }),
    );

    const result = await service.render({
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(result.renderedOutput.acceptanceCriteria).toEqual([]);
  });

  it('customContent overrides Library-provided selection content, never the reverse', async () => {
    mockTemplate({ userStory: '{{action}}' });

    const result = await service.render({
      ...baseInput,
      customContent: { action: 'log in via SSO' },
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(result.renderedOutput.userStoryDescription).toBe('log in via SSO');
  });

  it('handles an empty selection deterministically (no content to merge, template still renders with customContent alone)', async () => {
    mockTemplate({ userStory: '{{action}}' });
    const result = await service.render({
      requirementTitle: 'T',
      selectionsSnapshot: [],
      customContent: { action: 'do X' },
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
      userId,
    });
    expect(result.renderedOutput.userStoryDescription).toBe('do X');
  });

  it('identical input produces identical output (determinism)', async () => {
    mockTemplate({
      userStory: 'As a {{actor}}, I want to {{action}}, so that {{goal}}.',
    });
    const input = {
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    };

    const [first, second] = await Promise.all([
      service.render(input),
      service.render(input),
    ]);
    expect(first).toEqual(second);
  });

  it('never mutates a LibraryItem document while rendering', async () => {
    const templateDoc = {
      _id: templateItemId,
      type: LibraryItemType.TEMPLATE,
      libraryId,
      version: 1,
      components: { userStory: '{{action}}' },
    };
    const frozenComponents = JSON.stringify(templateDoc.components);
    itemModel.findById.mockImplementation((id: string) => {
      if (id === templateItemId.toString()) return queryStub(templateDoc);
      if (id === ruleItemId.toString())
        return queryStub({
          _id: ruleItemId,
          type: LibraryItemType.GENERATION_RULE,
          libraryId,
          version: 1,
        });
      return queryStub(null);
    });
    libraryModel.findById.mockReturnValue(
      queryStub({ _id: libraryId, scope: LibraryScope.SYSTEM }),
    );

    await service.render({
      ...baseInput,
      templateItemId: templateItemId.toString(),
      generationRuleItemId: ruleItemId.toString(),
    });

    expect(JSON.stringify(templateDoc.components)).toBe(frozenComponents);
  });

  it('rejects a templateItemId that does not resolve to a Template-type LibraryItem', async () => {
    itemModel.findById.mockReturnValue(
      queryStub({
        _id: templateItemId,
        type: LibraryItemType.FEATURE,
        libraryId,
        version: 1,
      }),
    );
    await expect(
      service.render({
        ...baseInput,
        templateItemId: templateItemId.toString(),
        generationRuleItemId: ruleItemId.toString(),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a nonexistent templateItemId', async () => {
    itemModel.findById.mockReturnValue(queryStub(null));
    await expect(
      service.render({
        ...baseInput,
        templateItemId: templateItemId.toString(),
        generationRuleItemId: ruleItemId.toString(),
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects when the caller cannot access the Library owning the Template', async () => {
    itemModel.findById.mockReturnValue(
      queryStub({
        _id: templateItemId,
        type: LibraryItemType.TEMPLATE,
        libraryId,
        version: 1,
        components: { userStory: 'x' },
      }),
    );
    libraryModel.findById.mockReturnValue(
      queryStub({
        _id: libraryId,
        scope: LibraryScope.PERSONAL,
        ownerUserId: new Types.ObjectId(),
      }),
    );
    (librariesService.assertAccessible as jest.Mock).mockRejectedValue(
      new Error('forbidden'),
    );

    await expect(
      service.render({
        ...baseInput,
        templateItemId: templateItemId.toString(),
        generationRuleItemId: ruleItemId.toString(),
      }),
    ).rejects.toThrow('forbidden');
  });
});
