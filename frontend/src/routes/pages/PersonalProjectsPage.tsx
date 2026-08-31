import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';

export function PersonalProjectsPage() {
  return (
    <ProjectsListPage scope={{ kind: 'personal' }} projectPath={(projectId) => `/w/personal/projects/${projectId}`} />
  );
}
