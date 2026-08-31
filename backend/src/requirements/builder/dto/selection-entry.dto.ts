import { IsMongoId } from 'class-validator';

/**
 * Only the id — never content, name, or version. The server resolves the
 * authoritative snapshot data from the real LibraryItem at selection time
 * (the snapshot principle: a client cannot claim arbitrary content for a
 * real id, since only the server ever writes `SelectedItemSnapshot`).
 */
export class SelectionEntryDto {
  @IsMongoId()
  libraryItemId: string;
}
