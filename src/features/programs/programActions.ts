import type { ID, Program } from '@/domain/types';
import { usePrograms } from '@/stores/programs';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { undoToast } from '@/ui/toast';

export function setActiveProgram(id: ID | undefined) {
  useSettings.getState().update({ activeProgramId: id });
}

export function createProgram(name: string, notes = '', makeActive = false): Program {
  const p = usePrograms.getState().add(name.trim() || 'New program', notes);
  if (makeActive || !useSettings.getState().settings.activeProgramId) setActiveProgram(p.id);
  return p;
}

/** Deletes a program and its sessions, with Undo. */
export function deleteProgram(id: ID) {
  const program = usePrograms.getState().items.find((p) => p.id === id);
  if (!program) return;
  const sessions = useRoutines.getState().items.filter((r) => r.programId === id);
  const wasActive = useSettings.getState().settings.activeProgramId === id;

  for (const s of sessions) useRoutines.getState().remove(s.id);
  usePrograms.getState().remove(id);
  if (wasActive) setActiveProgram(usePrograms.getState().items[0]?.id);

  undoToast(`Deleted “${program.name}”${sessions.length ? ` and ${sessions.length} session${sessions.length === 1 ? '' : 's'}` : ''}`, () => {
    usePrograms.getState().restore(program);
    for (const s of sessions) useRoutines.getState().restore(s);
    if (wasActive) setActiveProgram(program.id);
  });
}
