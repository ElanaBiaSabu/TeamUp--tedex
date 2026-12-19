import { Check } from 'lucide-react';
import { DAYS, PERIODS, makeSlotKey } from '../data/sampleData';
import type { SlotKey } from '../types';

interface FreeSlotGridProps {
  selectedSlots: SlotKey[];
  onChange: (nextSlots: SlotKey[]) => void;
  legendLabel?: string;
}

export function FreeSlotGrid({
  selectedSlots,
  onChange,
  legendLabel = 'Weekly free slots (Monday to Saturday)',
}: FreeSlotGridProps) {
  const selectedSet = new Set(selectedSlots);

  const toggleSlot = (slot: SlotKey) => {
    if (selectedSet.has(slot)) {
      onChange(selectedSlots.filter((s) => s !== slot));
    } else {
      onChange([...selectedSlots, slot]);
    }
  };

  const applyPreset = (preset: 'evenings' | 'weekends' | 'clear') => {
    if (preset === 'clear') {
      onChange([]);
      return;
    }
    if (preset === 'evenings') {
      const next = new Set(selectedSlots);
      for (const day of DAYS) {
        next.add(makeSlotKey(day, 'Evening'));
      }
      onChange(Array.from(next));
      return;
    }
    if (preset === 'weekends') {
      const next = new Set(selectedSlots);
      for (const period of PERIODS) {
        next.add(makeSlotKey('Sat', period));
      }
      onChange(Array.from(next));
    }
  };

  return (
    <fieldset className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <legend className="text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
          {legendLabel}{' '}
          <span className="font-mono text-sm text-[#473138] tabular-nums dark:text-[#D4C3C9]">
            ({selectedSlots.length} selected)
          </span>
        </legend>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('evenings')}
            className="glass-input rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            Add evenings
          </button>
          <button
            type="button"
            onClick={() => applyPreset('weekends')}
            className="glass-input rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            Add Saturday
          </button>
          <button
            type="button"
            onClick={() => applyPreset('clear')}
            className="glass-input rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[6px] border border-[var(--glass-border)]">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--glass-border)] bg-[var(--glass-input-bg)]">
              <th
                scope="col"
                className="px-3 py-2.5 font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Time slot
              </th>
              {DAYS.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className="px-2 py-2.5 text-center font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--glass-border)]">
            {PERIODS.map((period) => (
              <tr key={period}>
                <th
                  scope="row"
                  className="bg-[var(--glass-input-bg)] px-3 py-2.5 font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  {period}
                </th>
                {DAYS.map((day) => {
                  const slot = makeSlotKey(day, period);
                  const active = selectedSet.has(slot);
                  return (
                    <td key={slot} className="p-1.5 text-center">
                      <button
                        type="button"
                        aria-pressed={active}
                        aria-label={`${day} ${period}: ${
                          active ? 'Free' : 'Not selected'
                        }`}
                        onClick={() => toggleSlot(slot)}
                        className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-[6px] border px-2 py-1.5 text-sm font-medium transition-colors ${
                          active
                            ? 'border-[#8E2C4A] bg-[#8E2C4A] text-white hover:bg-[#702038]'
                            : 'glass-input text-[#473138] hover:border-[#8E2C4A] dark:text-[#D4C3C9]'
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{active ? 'Free' : 'Off'}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </fieldset>
  );
}
