import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LibraryAccessGuard } from './guards/library-access.guard';
import { LibrariesService } from './libraries.service';

/**
 * `system`/`personal` are declared before the `:libraryId` catch-all so
 * they match as literal segments first (Nest/Express route matching is
 * registration-order-sensitive) — neither is a valid Mongo id, but the
 * ordering is what actually guarantees the literal routes win.
 */
@Controller('libraries')
@UseGuards(JwtAuthGuard)
export class LibrariesController {
  constructor(private readonly librariesService: LibrariesService) {}

  @Get()
  listAccessible(@CurrentUser() user: { sub: string }) {
    return this.librariesService.listAccessible(user.sub);
  }

  @Get('system')
  getSystemLibrary() {
    return this.librariesService.getSystemLibrary();
  }

  @Get('personal')
  getPersonalLibrary(@CurrentUser() user: { sub: string }) {
    return this.librariesService.getOrCreatePersonalLibrary(user.sub);
  }

  @UseGuards(LibraryAccessGuard)
  @Get(':libraryId')
  findOne(@Param('libraryId') libraryId: string) {
    return this.librariesService.findOne(libraryId);
  }
}
