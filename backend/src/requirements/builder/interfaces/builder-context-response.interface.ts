import { RequirementResponse } from '../../interfaces/requirement-response.interface';
import { RequirementVersionResponse } from '../../interfaces/requirement-version-response.interface';
import { LibraryResponse } from '../../../libraries/interfaces/library-response.interface';

export interface BuilderContextResponse {
  requirement: RequirementResponse;
  /** The most recently saved RequirementVersion, if any — the starting selection state for re-editing. */
  currentSnapshot: RequirementVersionResponse | null;
  /** Libraries the caller may select LibraryItems from — System + own Personal + active-membership Companies. */
  accessibleLibraries: LibraryResponse[];
}
