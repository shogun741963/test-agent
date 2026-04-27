import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { CreatePipelinePage } from './pages/CreatePipelinePage';
import { PipelineDetailPage } from './pages/PipelineDetailPage';
import { useApp } from './store/AppContext';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AuthLayout() {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: LoginPage,
  },
  {
    path: '/',
    Component: AuthLayout,
    children: [
      {
        index: true,
        element: <Navigate to="/projects" replace />,
      },
      {
        path: 'projects',
        Component: ProjectsPage,
      },
      {
        path: 'projects/:projectId',
        Component: ProjectDetailPage,
      },
      {
        path: 'projects/:projectId/pipelines/create',
        Component: CreatePipelinePage,
      },
      {
        path: 'projects/:projectId/pipelines/:pipelineId/setup',
        Component: CreatePipelinePage,
      },
      {
        path: 'projects/:projectId/pipelines/:pipelineId',
        Component: PipelineDetailPage,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/projects" replace />,
  },
]);