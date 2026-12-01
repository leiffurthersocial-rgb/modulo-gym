import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrograms } from '@/stores/programs';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { Icon } from '@/ui/icons';
import { ProgramEditor } from './ProgramEditor';
import { setActiveProgram } from './programActions';

/** Pick the active program (whose sessions "Start next" rotates through). */
export function ProgramSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const programs = usePrograms((s) => s.items);
  const routines = useRoutines((s) => s.items);
  const activeId = useSettings((s) => s.settings.activeProgramId);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <Sheet open={open} onClose={onClose} size="auto" title="Active Program">
        <div className="pt-3 pb-2">
          {programs.length > 0 && (
            <ListSection footer="“Start next” suggests the session in this program you did least recently.">
              {programs.map((p) => {
                const n = routines.filter((r) => r.programId === p.id).length;
                return (
                  <ListRow
                    key={p.id}
                    title={p.name}
                    subtitle={`${n} session${n === 1 ? '' : 's'}`}
                    icon="layers"
                    iconTone={p.id === activeId ? 'accent' : 'muted'}
                    trailing={p.id === activeId ? <Icon name="check" size={20} strokeWidth={2.75} className="text-accent-ink" /> : undefined}
                    onClick={() => {
                      setActiveProgram(p.id);
                      onClose();
                    }}
                  />
                );
              })}
            </ListSection>
          )}
          <ListSection>
            <ListRow title="New program" icon="plus" onClick={() => setCreating(true)} />
            <ListRow
              title="Manage programs"
              icon="pencil"
              iconTone="muted"
              chevron
              onClick={() => {
                onClose();
                navigate('/workout/programs');
              }}
            />
          </ListSection>
        </div>
      </Sheet>
      <ProgramEditor
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(p) => {
          onClose();
          navigate(`/workout/programs/${p.id}`);
        }}
      />
    </>
  );
}
