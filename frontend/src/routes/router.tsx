import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RequireSystemAdmin } from './RequireSystemAdmin';
import { WorkspaceShellLayout } from './WorkspaceShellLayout';
import { DashboardRedirectPage } from './pages/DashboardRedirectPage';
import { PersonalWorkspacePage } from './pages/PersonalWorkspacePage';
import { CompanyWorkspacePage } from './pages/CompanyWorkspacePage';
import { CompanyMembersPage } from './pages/CompanyMembersPage';
import { BusinessWorkspacePage } from './pages/BusinessWorkspacePage';
import { SystemAdminPage } from './pages/SystemAdminPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { PersonalProjectsPage } from './pages/PersonalProjectsPage';
import { PersonalProjectDetailsPage } from './pages/PersonalProjectDetailsPage';
import { PersonalRequirementsPage } from './pages/PersonalRequirementsPage';
import { PersonalRequirementDetailsPage } from './pages/PersonalRequirementDetailsPage';
import { PersonalRequirementBuilderPage } from './pages/PersonalRequirementBuilderPage';
import { PersonalLibraryPage } from './pages/PersonalLibraryPage';
import { CompanyProjectsPage } from './pages/CompanyProjectsPage';
import { CompanyProjectDetailsPage } from './pages/CompanyProjectDetailsPage';
import { CompanyRequirementsPage } from './pages/CompanyRequirementsPage';
import { CompanyRequirementDetailsPage } from './pages/CompanyRequirementDetailsPage';
import { CompanyRequirementBuilderPage } from './pages/CompanyRequirementBuilderPage';
import { CompanyLibraryPage } from './pages/CompanyLibraryPage';
import { BusinessProjectsPage } from './pages/BusinessProjectsPage';
import { BusinessProjectDetailsPage } from './pages/BusinessProjectDetailsPage';
import { BusinessRequirementsPage } from './pages/BusinessRequirementsPage';
import { BusinessRequirementDetailsPage } from './pages/BusinessRequirementDetailsPage';
import { BusinessRequirementBuilderPage } from './pages/BusinessRequirementBuilderPage';
import { SystemLibraryPage } from './pages/SystemLibraryPage';
import { MyContributionsPage } from '@/features/contributions/pages/MyContributionsPage';
import { PendingContributionsPage } from '@/features/contributions/pages/PendingContributionsPage';

/**
 * Module 61 Phase 10 minimum route set, plus one placeholder route per
 * nav-config.ts entry so no sidebar link is dead (Phase 18: the domain
 * screens themselves are explicitly out of scope for this module, but the
 * route + shell around them is exactly this module's job). Full future
 * shape: docs/frontend/Frontend_Route_Map.md.
 */
export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/auth/login', element: <LoginPage /> },
      { path: '/auth/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <WorkspaceShellLayout />,
        children: [
          { path: '/dashboard', element: <DashboardRedirectPage /> },

          { path: '/w/personal', element: <PersonalWorkspacePage /> },
          { path: '/w/personal/projects', element: <PersonalProjectsPage /> },
          { path: '/w/personal/projects/:projectId', element: <PersonalProjectDetailsPage /> },
          { path: '/w/personal/projects/:projectId/requirements', element: <PersonalRequirementsPage /> },
          {
            path: '/w/personal/projects/:projectId/requirements/:requirementId',
            element: <PersonalRequirementDetailsPage />,
          },
          {
            path: '/w/personal/projects/:projectId/requirements/:requirementId/builder',
            element: <PersonalRequirementBuilderPage />,
          },
          {
            path: '/w/personal/library',
            element: <PersonalLibraryPage />,
          },
          {
            path: '/w/personal/contributions',
            element: <MyContributionsPage />,
          },

          { path: '/w/company/:companyId', element: <CompanyWorkspacePage /> },
          {
            path: '/w/company/:companyId/businesses',
            element: (
              <PlaceholderPage title="Businesses" module="a later frontend module (GET /companies/:companyId/businesses)" />
            ),
          },
          { path: '/w/company/:companyId/projects', element: <CompanyProjectsPage /> },
          { path: '/w/company/:companyId/projects/:projectId', element: <CompanyProjectDetailsPage /> },
          { path: '/w/company/:companyId/projects/:projectId/requirements', element: <CompanyRequirementsPage /> },
          {
            path: '/w/company/:companyId/projects/:projectId/requirements/:requirementId',
            element: <CompanyRequirementDetailsPage />,
          },
          {
            path: '/w/company/:companyId/projects/:projectId/requirements/:requirementId/builder',
            element: <CompanyRequirementBuilderPage />,
          },
          {
            path: '/w/company/:companyId/library',
            element: <CompanyLibraryPage />,
          },
          { path: '/w/company/:companyId/members', element: <CompanyMembersPage /> },
          {
            path: '/w/company/:companyId/subscription',
            element: (
              <PlaceholderPage
                title="Subscription"
                module="a later frontend module (GET /companies/:companyId/subscription — read-only)"
              />
            ),
          },

          { path: '/w/company/:companyId/business/:businessId', element: <BusinessWorkspacePage /> },
          { path: '/w/company/:companyId/business/:businessId/projects', element: <BusinessProjectsPage /> },
          {
            path: '/w/company/:companyId/business/:businessId/projects/:projectId',
            element: <BusinessProjectDetailsPage />,
          },
          {
            path: '/w/company/:companyId/business/:businessId/projects/:projectId/requirements',
            element: <BusinessRequirementsPage />,
          },
          {
            path: '/w/company/:companyId/business/:businessId/projects/:projectId/requirements/:requirementId',
            element: <BusinessRequirementDetailsPage />,
          },
          {
            path: '/w/company/:companyId/business/:businessId/projects/:projectId/requirements/:requirementId/builder',
            element: <BusinessRequirementBuilderPage />,
          },
          {
            path: '/w/company/:companyId/business/:businessId/members',
            element: (
              <PlaceholderPage
                title="Business Members"
                module="a later frontend module (GET /businesses/:businessId/memberships)"
              />
            ),
          },

          {
            element: <RequireSystemAdmin />,
            children: [
              { path: '/system', element: <SystemAdminPage /> },
              { path: '/system/library', element: <SystemLibraryPage /> },
              { path: '/system/contributions/pending', element: <PendingContributionsPage /> },
            ],
          },

          { path: '/unauthorized', element: <UnauthorizedPage /> },
        ],
      },
    ],
  },
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '*', element: <NotFoundPage /> },
]);
