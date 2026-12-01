import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { TabBar } from './TabBar';
import { UpdatePrompt } from './UpdatePrompt';
import { Toaster } from '@/ui/Toaster';
import { Onboarding } from './Onboarding';
import { useMeta } from '@/stores/meta';
import { useSettings } from '@/stores/settings';
import { useApplyTheme } from '@/lib/theme';
import WorkoutHome from '@/features/workout/WorkoutHome';
import HistoryScreen from '@/features/history/HistoryScreen';
import ExercisesScreen from '@/features/exercises/ExercisesScreen';
import ExerciseDetail from '@/features/exercises/ExerciseDetail';

const StatsScreen = lazy(() => import('@/features/stats/StatsScreen'));
const SettingsScreen = lazy(() => import('@/features/settings/SettingsScreen'));

export function App() {
  const onboarded = useMeta((s) => s.meta.onboarded);
  useApplyTheme(useSettings((s) => s.settings.theme));
  return (
    <div className="relative h-full overflow-hidden bg-grouped">
      <main className="h-full">
        <Suspense fallback={<div className="h-full bg-grouped" />}>
          <Routes>
            <Route path="/" element={<Navigate to="/workout" replace />} />
            <Route path="/workout" element={<WorkoutHome />} />
            <Route path="/history" element={<HistoryScreen />} />
            <Route path="/exercises" element={<ExercisesScreen />} />
            <Route path="/exercises/:id" element={<ExerciseDetail />} />
            <Route path="/stats" element={<StatsScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/workout" replace />} />
          </Routes>
        </Suspense>
      </main>
      <TabBar />
      {!onboarded && <Onboarding />}
      <Toaster />
      <UpdatePrompt />
    </div>
  );
}
