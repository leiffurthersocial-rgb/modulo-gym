import { lazy, Suspense } from 'react';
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
import LiveWorkout from '@/features/workout/live/LiveWorkout';
import { RestTimerController } from '@/features/workout/RestTimerController';
import HistoryScreen from '@/features/history/HistoryScreen';
import WorkoutDetail from '@/features/history/WorkoutDetail';
import ExercisesScreen from '@/features/exercises/ExercisesScreen';
import ExerciseDetail from '@/features/exercises/ExerciseDetail';

const StatsScreen = lazy(() => import('@/features/stats/StatsScreen'));
const SettingsScreen = lazy(() => import('@/features/settings/SettingsScreen'));

export function App() {
  const onboarded = useMeta((s) => s.meta.onboarded);
  useApplyTheme(useSettings((s) => s.settings.theme));
  const { pathname } = useLocation();
  const live = pathname.startsWith('/live');

  return (
    <div className="relative h-full overflow-hidden bg-grouped">
      <main className="h-full">
        <Suspense fallback={<div className="h-full bg-grouped" />}>
          <Routes>
            <Route path="/" element={<Navigate to="/workout" replace />} />
            <Route path="/workout" element={<WorkoutHome />} />
            <Route path="/live" element={<LiveWorkout />} />
            <Route path="/history" element={<HistoryScreen />} />
            <Route path="/history/:id" element={<WorkoutDetail />} />
            <Route path="/exercises" element={<ExercisesScreen />} />
            <Route path="/exercises/:id" element={<ExerciseDetail />} />
            <Route path="/stats" element={<StatsScreen />} />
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
