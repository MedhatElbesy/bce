import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  LibraryItem,
  LibraryItemSchema,
} from '../library-items/schemas/library-item.schema';
import { Library, LibrarySchema } from '../libraries/schemas/library.schema';
import { RenderingService } from './rendering.service';
import { TemplateEngine } from './engines/template-engine';
import { GenerationRuleEngine } from './engines/generation-rule-engine';
import { LibrariesModule } from '../libraries/libraries.module';

/**
 * No controller — per this task's own "do not create unnecessary duplicate
 * endpoints" instruction, the Rendering Engine is exposed only as a
 * reusable service, consumed by `RequirementBuilderService` (Module 45)
 * at the existing `POST .../builder/selections` save action. See the
 * Module 46 doc, "API".
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      // Cross-registered — RenderingService resolves Template/GenerationRule
      // LibraryItems and their owning Library directly, same no-cycle
      // pattern used throughout Modules 40–45.
      { name: LibraryItem.name, schema: LibraryItemSchema },
      { name: Library.name, schema: LibrarySchema },
    ]),
    LibrariesModule, // for LibrariesService.assertAccessible, reused unchanged
  ],
  providers: [RenderingService, TemplateEngine, GenerationRuleEngine],
  exports: [RenderingService],
})
export class RenderingModule {}
