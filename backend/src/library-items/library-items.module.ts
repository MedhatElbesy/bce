import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LibraryItem, LibraryItemSchema } from './schemas/library-item.schema';
import { Library, LibrarySchema } from '../libraries/schemas/library.schema';
import { LibraryItemsService } from './library-items.service';
import { LibraryItemsController } from './library-items.controller';
import { AuthModule } from '../auth/auth.module';
import { LibrariesModule } from '../libraries/libraries.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LibraryItem.name, schema: LibraryItemSchema },
      // Cross-registered — LibraryItemsService needs the raw Library model
      // for its own write-authority check (System scope rejection).
      // LibraryAccessGuard is imported (not re-implemented) via
      // LibrariesModule below, with its own dependencies already bound
      // there.
      { name: Library.name, schema: LibrarySchema },
    ]),
    AuthModule,
    LibrariesModule, // for LibraryAccessGuard, reused unchanged
    UsersModule, // for UsersService, System Library write-authority check (Module 51)
  ],
  controllers: [LibraryItemsController],
  providers: [LibraryItemsService],
  exports: [MongooseModule],
})
export class LibraryItemsModule {}
