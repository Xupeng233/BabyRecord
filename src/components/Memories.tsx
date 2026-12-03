import { MilestoneInputs } from './MilestoneField';
import { readMilestone, writeMilestone } from '../lib/milestone';
import { useState } from 'react';
import { Entry } from '../types';
import { change } from '../lib/growthInsights';

async function monthlyImage(month: string, entries: Entry[]) {
  const photos = entries.flatMap(entry => entry.photoUrls);
  const sample = photos.length <= 6 ? photos : Array.from({ length: 6 }, (_, i) =>
    photos[Math.round(i * (photos.length - 1) / 5)]);
  const milestones = entries.filter(entry => entry.milestone);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 410 + Math.ceil(sample.length / 2) * 392 + milestones.length * 55;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff7f0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#a34b39';
  ctx.font = '30px sans-serif';
  ctx.fillText(month + '   /   ' + entries.length + ' 条记录', 62, 80);
  ctx.fillStyle = '#30251f';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('宝宝成长月报', 60, 165);
  ctx.font = '32px sans-serif';
  (['height', 'weight'] as const).forEach((metric, index) => {
    const rows = entries.filter(entry => entry[metric] > 0);
    const last = rows[rows.length - 1];
    const label = metric === 'height' ? '身高' : '体重';
    const unit = metric === 'height' ? 'cm' : 'kg';
    const delta = rows.length > 1 ? '   ·   月内 ' + change(rows[0], last, metric) : '';
    ctx.fillText(label + (last ? '   ' + last[metric] + unit + delta : '   暂无记录'), 62, 245 + index * 55);
  });
  let failed = 0;
  for (const [index, url] of sample.entries()) {
    const x = 62 + (index % 2) * 396;
    const y = 350 + Math.floor(index / 2) * 392;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = url;
    try {
      await image.decode();
      const size = Math.min(image.width, image.height);
      ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, x, y, 380, 380);
    } catch {
      failed++;
      ctx.fillText('照片未能加载', x, y + 180);
    }
  }
  milestones.forEach((entry, i) => ctx.fillText(entry.date.slice(5, 10) + '   ' + readMilestone(entry.milestone).title,
    62, 370 + Math.ceil(sample.length / 2) * 392 + i * 55, 770));
  return { url: canvas.toDataURL('image/png'), failed };
}

export function Memories({ entries, onMark }: { entries: Entry[]; onMark: (id: string, title: string | null) => Promise<boolean> }) {
  const months = [...new Set(entries.map(entry => entry.date.slice(0, 7)))].reverse();
  const [month, setMonth] = useState('');
  const selectedMonth = months.includes(month) ? month : months[0];
  const [id, setId] = useState('');
  const selected = entries.find(entry => entry.id === id);
  const [note, setNote] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{ url: string; failed: number } | null>(null);
  const [reportError, setReportError] = useState('');
  if (!entries.length) return null;
  const newestFirst = [...entries].sort((a, b) =>
    b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)) ||
    Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );

  async function save(value: string) {
    setBusy(true);
    const saved = await onMark(id, value || null);
    setBusy(false);
    if (!saved) return setMessage('保存失败，请重试。');
    setReport(null);
    setTitle('');
    setId('');
    setMessage(value ? '已保存' : '已取消标记');
  }

  async function generate() {
    setBusy(true);
    setReportError('');
    setReport(null);
    try {
      setReport(await monthlyImage(selectedMonth, entries.filter(e => e.date.startsWith(selectedMonth))));
    } catch {
      setReportError('月报生成失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  function select(entryId: string) {
    setId(entryId);
    const milestone = readMilestone(entries.find(entry => entry.id === entryId)?.milestone);
    setTitle(milestone.title);
    setNote(milestone.note);
    setMessage('');
  }

  return <>
    <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
      <h2 className="font-bold">成长里程碑</h2>
      <select aria-label="选择已有记录" className="w-full border rounded-lg p-2" value={id}
        disabled={busy} onChange={event => select(event.target.value)}>
        <option value="">选择一条记录，标记宝宝的第一次</option>
        {newestFirst.map(entry => <option key={entry.id} value={entry.id}>
          {entry.date.slice(0, 10)} · {entry.daysOld} 天 · {readMilestone(entry.milestone).title || entry.photoUrls.length + ' 张照片'}
        </option>)}
      </select>
      {id && <div className="flex flex-wrap gap-2">
        <MilestoneInputs title={title} note={note} onTitle={setTitle} onNote={setNote} />
        <button className="bg-primary-600 text-white px-4 py-2 rounded-lg" disabled={busy} onClick={() => save(writeMilestone(title, note))}>保存</button>
        {selected?.milestone && <button disabled={busy} onClick={() => { if (window.confirm('取消标记并移除这条里程碑的备注？')) void save(''); }}>取消标记</button>}
      </div>}
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
      {newestFirst.filter(entry => entry.milestone).map(entry =>
        <button key={entry.id} disabled={busy} onClick={() => select(entry.id)} className="flex items-center gap-3 text-left border-l-2 border-primary-200 pl-3">
          {entry.photoUrls[0] && <img src={entry.photoUrls[0]} alt="" className="w-16 h-16 rounded-xl object-cover" />}
          <span className="min-w-0 break-words">{readMilestone(entry.milestone).title}
            <span className="block whitespace-pre-wrap text-sm text-gray-600">{readMilestone(entry.milestone).note}</span>
            <small className="block text-gray-500">{entry.date.slice(0, 10)} · {entry.daysOld} 天</small></span>
        </button>)}
    </section>
    <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
      <h2 className="font-bold">成长月报</h2>
      <div className="flex gap-3">
        <select aria-label="月报月份" className="border rounded-lg p-2" disabled={busy} value={selectedMonth}
          onChange={event => { setMonth(event.target.value); setReport(null); setReportError(''); }}>
          {months.map(value => <option key={value}>{value}</option>)}
        </select>
        <button className="bg-primary-600 text-white rounded-lg px-4" disabled={busy} onClick={generate}>生成月报</button>
      </div>
      {reportError && <p role="alert">{reportError}</p>}
      {report && <>
        {report.failed > 0 && <p>{report.failed} 张照片加载失败，可重新生成。</p>}
        <img src={report.url} alt="月报预览" className="max-w-sm w-full rounded-xl" />
        <a className="inline-block text-primary-700 underline" href={report.url} download={selectedMonth + '-成长月报.png'}>保存月报长图</a>
      </>}
    </section>
  </>;
}
