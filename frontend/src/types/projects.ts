// Mirrors backend/src/projects/{schemas/project.schema.ts,interfaces/project-response.interface.ts} verbatim.

export type OwnerType = 'individual' | 'company';
export type ProjectStatus = 'draft' | 'active' | 'archived';
export type ArtifactType = 'USER_STORY';

export interface ProjectResponse {
  id: string;
  ownerType: OwnerType;
  ownerUserId?: string;
  companyId?: string;
  businessId?: string;
  name: string;
  status: ProjectStatus;
  artifactType: ArtifactType;
  // Project Brief — optional on the backend schema (business_analysis_platform_agreed_scope.md
  // §8.1), never guaranteed present on a given Project.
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
