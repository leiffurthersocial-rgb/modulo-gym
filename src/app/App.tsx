import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TabBar } from './TabBar';
import { UpdatePrompt } from './UpdatePrompt';
import { Onboarding } from './Onboarding';
import { MiniWorkoutBar } from './MiniWorkoutBar';
import { Toaster } from '@/ui/Toaster';
import { useMeta } from '@/stores/meta';
import { useSettings } from '@/stores/settings';
import { useApplyTheme } from '@/lib/theme';
import WorkoutHome from '@/features/workout/WorkoutHome';
import { RestTimerController } from '@/features/workout/RestTimerController';

// Route chunks. All are precached by the service worker, and prefetched on idle
// after the first paint so switching tabs never waits on the network.
const loaders = {
  live: () => import('@/features/workout/live/LiveWorkout'),
  history: () => import('@/features/history/HistoryScreen'),
  workoutDetail: () => import('@/features/history/WorkoutDetail'),
  exercises: () => import('@/features/exercises/ExercisesScreen'),
  exerciseDetail: () => import('@/features/exercises/ExerciseDetail'),
  stats: () => import('@/features/stats/StatsScreen'),
  bodyweight: () => import('@/features/bodyweight/BodyweightScreen'),
  programs: () => import('@/features/programs/ProgramsScreen'),
  programDetail: () => import('@/features/programs/ProgramDetail'),
  settings: () => import('@/features/settings/SettingsScreen'),
};
const LiveWorkout = lazy(loaders.live);
const HistoryScreen = lazy(loaders.history);
const WorkoutDetail = lazy(loaders.workoutDetail);
const ExercisesScreen = lazy(loaders.exercises);
const ExerciseDetail = lazy(loaders.exerciseDetail);
const StatsScreen = lazy(loaders.stats);
const BodyweightScreen = lazy(loaders.bodyweight);
const ProgramsScreen = lazy(loaders.programs);
const ProgramDetail = lazy(loaders.programDetail);
const SettingsScreen = lazy(loaders.settings);

function usePrefetchRoutes() {
  useEffect(() => {
    // Small route chunks only; Stats (charts) loads on demand. Wait until the
    // app has settled so prefetching never competes with first interaction.
    const { stats: _stats, bodyweight: _bw, ...rest } = loaders;
    void _stats;
    void _bw;
    const h = window.setTimeout(() => Object.values(rest).forEach((load) => void load()), 3500);
    return () => window.clearTimeout(h);
  }, []);
}

export function App() {
  const onboarded = useMeta((s) => s.meta.onboarded);
  useApplyTheme(useSettings((s) => s.settings.theme));
  usePrefetchRoutes();
  const { pathname } = useLocation();
  const live = pathname.startsWith('/live');

  return (
    <div className="relative h-full overflow-hidden bg-grouped">
      <main className="h-full">
        <Suspense fallback={<div className="h-full bg-grouped" />}>
          <Routes>
            <Route path="/" element={<Navigate to="/workout" replace />} />
            <Route path="/workout" element={<WorkoutHome />} />
            <Route path="/workout/programs" element={<ProgramsScreen />} />
            <Route path="/workout/programs/:id" element={<ProgramDetail />} />
            <Route path="/live" element={<LiveWorkout />} />
            <Route path="/history" element={<HistoryScreen />} />
            <Route path="/history/:id" element={<WorkoutDetail />} />
            <Route path="/exercises" element={<ExercisesScreen />} />
            <Route path="/exercises/:id" element={<ExerciseDetail />} />
            <Route path="/stats" element={<StatsScreen />} />
            <Route path="/stats/bodyweight" element={<BodyweightScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/workout" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!live && <MiniWorkoutBar />}
      {!live && <TabBar />}
      {!onboarded && <Onboarding />}
      <RestTimerController />
      <Toaster />
      <UpdatePrompt />
    </div>
  );
}
