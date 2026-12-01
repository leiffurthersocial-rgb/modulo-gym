import { create } from 'zustand';

/** The focused set input, so the floating keypad bar can step its value. */
export interface FieldController {
  id: string;
  step: number;
  stepLabel: string;
  adjust: (delta: number) => void;
}

export const useKeypad = create<{ field: FieldController | null }>(() => ({ field: null }));

export function focusNextSetInput(from: HTMLElement | null) {
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-set-input]'));
  const i = from ? inputs.indexOf(from as HTMLInputElement) : -1;
  const next = inputs[i + 1];
  if (next) next.focus();
  else (from as HTMLInputElement | null)?.blur();
}
