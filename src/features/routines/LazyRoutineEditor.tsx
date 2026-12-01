import { lazy, Suspense, useState, type ComponentProps } from 'react';

const RoutineEditorImpl = lazy(() => import('./RoutineEditor').then((m) => ({ default: m.RoutineEditor })));

/** Loads the routine editor (and drag-and-drop) the first time it opens, then stays mounted for the close animation. */
export function RoutineEditor(props: ComponentProps<typeof RoutineEditorImpl>) {
  const [loaded, setLoaded] = useState(props.open);
  if (props.open && !loaded) setLoaded(true);
  if (!loaded) return null;
  return (
    <Suspense fallback={null}>
      <RoutineEditorImpl {...props} />
    </Suspense>
  );
}
