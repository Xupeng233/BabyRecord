import { Flag } from 'lucide-react';
import { readMilestone } from '../lib/milestone';

interface FieldsProps {
  title: string;
  note: string;
  onTitle: (value: string) => void;
  onNote: (value: string) => void;
}

export function MilestoneInputs({ title, note, onTitle, onNote }: FieldsProps) {
  return (
    <div className="w-full space-y-2 text-sm">
      <input aria-label="里程碑名称" maxLength={40} value={title}
        onChange={event => onTitle(event.target.value)}
        placeholder="里程碑名称，例如第一次翻身"
        className="w-full rounded-lg border border-gray-200 px-3 py-2" />
      <textarea aria-label="里程碑备注" rows={3} value={note}
        onChange={event => onNote(event.target.value)}
        placeholder="备注（选填），记下当时的故事"
        className="block w-full resize-y rounded-lg border border-gray-200 px-3 py-2" />
    </div>
  );
}

export function MilestoneField({ value, onChange }: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const { title, note } = readMilestone(value);
  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <Flag size={18} className={value === null ? 'text-gray-400' : 'fill-orange-400 text-orange-600'} />
        标记为成长里程碑
        <input type="checkbox" className="ml-auto h-5 w-5 accent-orange-500"
          checked={value !== null} onChange={event => onChange(event.target.checked ? '' : null)} />
      </label>
      {value !== null && <MilestoneInputs title={title} note={note}
        onTitle={next => onChange(next + '\n' + note)}
        onNote={next => onChange(title + '\n' + next)} />}
    </div>
  );
}
