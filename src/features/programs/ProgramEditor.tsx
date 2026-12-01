import { useEffect, useState } from 'react';
import type { Program } from '@/domain/types';
import { usePrograms } from '@/stores/programs';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListSection } from '@/ui/List';
import { SwitchRow, TextRow } from '@/ui/Controls';
import { toast } from '@/ui/toast';
import { createProgram } from './programActions';

/** Create or rename a program. */
export function ProgramEditor({
  open,
  onClose,
  program,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  program?: Program;
  onCreated?: (p: Program) => void;
}) {
  const update = usePrograms((s) => s.update);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [makeActive, setMakeActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(program?.name ?? '');
    setNotes(program?.notes ?? '');
    setMakeActive(true);
  }, [open, program]);

  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (program) {
      update(program.id, { name: n, notes });
      toast('Program saved');
    } else {
      const p = createProgram(n, notes, makeActive);
      onCreated?.(p);
      toast(`Created “${p.name}”`);
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} size="auto" title={program ? 'Edit Program' : 'New Program'} trailing={<BarButton onClick={save} disabled={!name.trim()}>Save</BarButton>}>
      <div className="pt-3 pb-2">
        <ListSection footer="E.g. “Upper/Lower 4-day” or “Push Pull Legs”. Add its sessions next.">
          <TextRow label="Program name" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="words" enterKeyHint="done" maxLength={60} autoFocus />
          <TextRow label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} />
        </ListSection>
        {!program && (
          <ListSection>
            <SwitchRow title="Make active" subtitle="“Start next” rotates through its sessions" checked={makeActive} onChange={setMakeActive} />
          </ListSection>
        )}
      </div>
    </Sheet>
  );
}
