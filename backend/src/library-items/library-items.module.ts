import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LibraryItem, LibraryItemSchema } from './schemas/library-item.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LibraryItem.name, schema: LibraryItemSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class LibraryItemsModule {}
