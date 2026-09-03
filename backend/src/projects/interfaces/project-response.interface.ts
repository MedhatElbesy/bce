import { OwnerType } from '../../common/enums/owner-type.enum';
import { ProjectStatus, ArtifactType } from '../schemas/project.schema';

export interface ProjectResponse {
  id: string;
  ownerType: OwnerType;
  ownerUserId?: string;
  companyId?: string;
  businessId?: string;
  name: string;
  status: ProjectStatus;
  artifactType: ArtifactType;
  businessProblem?: string;
  objective?: string;
  targetUsers?: string;
  businessContext?: string;
  highLevelScope?: string;
  outOfScope?: string;
  domain?: string;
  additionalNotes?: string;
  createdBy: string;
}
