import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute, LoginPage } from '@/features/auth'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { CalendarPage } from '@/features/calendar/pages/CalendarPage'
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage'
import { TasksPage } from '@/features/tasks/pages/TasksPage'
import { TimerPage } from '@/features/timer/pages/TimerPage'
import { MetricsPage } from '@/features/metrics/pages/MetricsPage'
import { GoalsPage } from '@/features/goals/pages/GoalsPage'
import { ReviewsPage } from '@/features/reviews'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'calendar',
        element: <CalendarPage />,
      },
      {
        path: 'subjects',
        element: <SubjectsPage />,
      },
      {
        path: 'tasks',
        element: <TasksPage />,
      },
      {
        path: 'timer',
        element: <TimerPage />,
      },
      {
        path: 'reviews',
        element: <ReviewsPage />,
      },
      {
        path: 'metrics',
        element: <MetricsPage />,
      },
      {
        path: 'goals',
        element: <GoalsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
])
