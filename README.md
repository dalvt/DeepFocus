# DeepFocus — Personal Study Organizer

A personal study organizer web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router v7**, and **TanStack Query**.

Designed for high-intensity studying, distraction-free timeboxing, syllabus tracking, and academic workload scheduling.

---

## 🚀 Tech Stack

- **Framework**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing**: React Router v7 (Data router with `<RouterProvider>` and responsive shell layout)
- **State & Data Fetching**: TanStack Query v5 (`@tanstack/react-query`)
- **Icons**: Lucide React
- **Code Quality**: ESLint 9 (Flat Config) + Prettier + TypeScript Strict Type Checking

---

## 📁 Architecture & Feature-Driven Folder Structure

DeepFocus uses a **feature-sliced architecture**. Rather than grouping code by technical type (e.g., all components in one bucket, all hooks in another), each domain concept is isolated into its own self-contained folder under `src/features/`.

```
src/
├── components/           # Cross-feature shared UI and shell
│   ├── common/           # Domain-agnostic UI primitives (Card, Button, Badge, PageHeader, EmptyState)
│   └── layout/           # Responsive application shell
│       ├── AppLayout.tsx # Main shell coordinating sidebar, header, and bottom nav
│       ├── Sidebar.tsx   # Desktop sidebar navigation with streak counter & quick focus CTA
│       ├── BottomNav.tsx # Mobile/tablet touch-friendly bottom navigation bar
│       └── Header.tsx    # Sticky top header with route breadcrumbs & shortcuts
├── features/             # Feature-first modular business domains
│   ├── calendar/         # Exam deadlines, study blocks, and timeboxing
│   │   ├── api/          # TanStack Query hooks (e.g. useCalendarEvents)
│   │   ├── components/   # Calendar widgets & components
│   │   ├── pages/        # CalendarPage.tsx
│   │   └── types/        # CalendarEvent domain types
│   ├── dashboard/        # Central command center & daily overview
│   │   ├── components/   # Priority task widgets, quick stats
│   │   └── pages/        # DashboardPage.tsx
│   ├── goals/            # Semester milestones and mastery objectives
│   │   ├── api/          # useGoals.ts
│   │   ├── components/   # Goal progress bars and milestone cards
│   │   ├── pages/        # GoalsPage.tsx
│   │   └── types/        # GoalItem domain types
│   ├── metrics/          # Study habit analytics and subject distribution
│   │   ├── api/          # useMetrics.ts
│   │   ├── components/   # Time distribution charts and streak tracking
│   │   ├── pages/        # MetricsPage.tsx
│   │   └── types/        # MetricsSummary & DailyStudyLog
│   ├── settings/         # Timer durations, audio soundscapes, and preferences
│   │   └── pages/        # SettingsPage.tsx
│   ├── subjects/         # Course syllabi, target hours, and course codes
│   │   ├── api/          # useSubjects.ts
│   │   ├── components/   # Subject cards and syllabus meters
│   │   ├── pages/        # SubjectsPage.tsx
│   │   └── types/        # SubjectItem domain types
│   ├── tasks/            # Actionable study assignments, due dates, and priorities
│   │   ├── api/          # useTasks.ts
│   │   ├── components/   # Task lists, filters, priority badges
│   │   ├── pages/        # TasksPage.tsx
│   │   └── types/        # TaskItem domain types
│   └── timer/            # Interactive Pomodoro & deep work timer
│       ├── components/   # Timer dial, audio player
│       ├── pages/        # TimerPage.tsx
│       └── types/        # TimerMode and session definitions
├── hooks/                # Global reusable React hooks
├── lib/                  # Shared library configuration
│   └── queryClient.ts    # TanStack Query client with caching defaults
├── router/               # Centralized React Router routes
│   └── index.tsx
├── types/                # Global domain models and shared contracts
│   └── index.ts
├── App.tsx               # Root component with Providers
├── index.css             # Tailwind CSS imports and root themes
└── main.tsx              # Application entrypoint
```

### Why this folder structure?

1. **High Cohesion, Low Coupling**: Every feature owns its queries, types, components, and pages. Changes to `timer` or `tasks` do not risk breaking unrelated features.
2. **Predictable Scalability**: As the app grows (e.g., adding flashcards or collaboration), adding a new domain simply requires creating a new folder under `src/features/`.
3. **Effortless Code-Splitting**: Feature pages can be dynamically lazy-loaded with `React.lazy()` or React Router route-level splitting when needed.
4. **Clean Dependency Graph**: Shared primitives live in `components/common/` or `lib/`, preventing circular dependencies across feature boundaries.

---

## 📱 Responsive Layout Behavior

- **Desktop (`md:` breakpoint and above)**:
  - Left vertical sidebar (`Sidebar.tsx`) with app branding, study streak counter, full navigation items with badge indicators, quick session launcher, and settings link.
- **Mobile & Tablet (below `md:` breakpoint)**:
  - Sidebar gracefully hides.
  - Sticky top header provides quick context and direct shortcuts.
  - Fixed glassmorphic bottom navigation bar (`BottomNav.tsx`) appears with touch-optimized targets and elevated focus button for the timer.
  - Safe-area bottom padding ensures content is never obscured by the navigation bar.

---

## 🛠️ Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start development server

```bash
npm run dev
```

### 3. Build for production

```bash
npm run build
```

### 4. Code Quality & Linting

```bash
# Run ESLint
npm run lint

# Run Prettier Check
npm run format:check

# Auto-format with Prettier
npm run format
```
