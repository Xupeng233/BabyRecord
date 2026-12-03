// Existing milestones contain just a title. Additional lines hold the optional note.
export function readMilestone(value?: string | null) {
  const [title, ...lines] = (value ?? '').split('\n');
  return { title, note: lines.join('\n') };
}

export function writeMilestone(title: string, note: string) {
  return [title.trim() || '成长里程碑', note.trim()].filter(Boolean).join('\n');
}

export function normalizeMilestone(value: string | null) {
  if (value === null) return null;
  const { title, note } = readMilestone(value);
  return writeMilestone(title, note);
}
