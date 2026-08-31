import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LibraryAccessGuard } from '../libraries/guards/library-access.guard';
import { LibraryItemsService } from './library-items.service';
import { CreateLibraryItemDto } from './dto/create-library-item.dto';
import { UpdateLibraryItemDto } from './dto/update-library-item.dto';
import { MoveLibraryItemDto } from './dto/move-library-item.dto';

/**
 * Nested under `/libraries/:libraryId/items` — reuses Module 44's own
 * `LibraryAccessGuard` (read-access boundary; write-specific rejection for
 * System Library lives in LibraryItemsService, not a second guard).
 */
@Controller('libraries/:libraryId/items')
@UseGuards(JwtAuthGuard, LibraryAccessGuard)
export class LibraryItemsController {
  constructor(private readonly libraryItemsService: LibraryItemsService) {}

  @Post()
  create(
    @Param('libraryId') libraryId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateLibraryItemDto,
  ) {
    return this.libraryItemsService.create(libraryId, user.sub, dto);
  }

  @Get()
  listRoots(@Param('libraryId') libraryId: string) {
    return this.libraryItemsService.listRoots(libraryId);
  }

  @Get(':itemId')
  findOne(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.libraryItemsService.findOne(libraryId, itemId);
  }

  @Get(':itemId/children')
  listChildren(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.libraryItemsService.listChildren(libraryId, itemId);
  }

  @Patch(':itemId')
  update(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: UpdateLibraryItemDto,
  ) {
    return this.libraryItemsService.update(libraryId, itemId, user.sub, dto);
  }

  @Post(':itemId/move')
  move(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: MoveLibraryItemDto,
  ) {
    return this.libraryItemsService.move(
      libraryId,
      itemId,
      user.sub,
      dto.parentId,
    );
  }

  @Post(':itemId/archive')
  archive(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.libraryItemsService.archive(libraryId, itemId, user.sub);
  }

  @Post(':itemId/publish')
  publish(
    @Param('libraryId') libraryId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.libraryItemsService.publish(libraryId, itemId, user.sub);
  }
}
