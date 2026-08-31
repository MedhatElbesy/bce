import { IsMongoId, IsNotEmpty } from 'class-validator';

/**
 * Submission DTO for creating a contribution. Only the source item reference
 * is accepted from the client. All other fields (contributor, snapshot, status,
 * reviewer, points) are server-controlled and cannot be set by the client.
 */
export class CreateContributionDto {
  @IsMongoId()
  @IsNotEmpty()
  sourceLibraryId: string;

  @IsMongoId()
  @IsNotEmpty()
  sourceItemId: string;
}
