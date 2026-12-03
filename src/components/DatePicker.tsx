import { Calendar } from 'lucide-react';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  max?: string;
}

export const DatePicker = ({ value, onChange, label, max }: DatePickerProps) => {
  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      <div className="relative flex h-12 items-center rounded-xl border border-gray-200 bg-white pl-12 pr-4 focus-within:ring-2 focus-within:ring-primary-200">
        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <span aria-hidden="true" className="text-gray-800">{value ? value.split('-').join('/') : ''}</span>
        <input
          aria-label={label || '选择日期'}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          max={max}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
        />
      </div>
    </div>
  );
};