import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { storageService } from '../lib/storage';
import { AddEntryPage } from '../pages/AddEntryPage';
import { Entry } from '../types';

interface Baby { owner_id: string; baby_name: string; birth_date: string }
interface Member { member_id: string; nickname: string }
interface RecordRow {
  id: string;
  date: string;
  height: number;
  weight: number;
  photos: string[] | string | null;
  author: string | null;
  milestone: string | null;
}

export function FamilySharing({ userId }: { userId: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [babies, setBabies] = useState<Baby[]>([]);
  const [baby, setBaby] = useState<Baby | null>(null);
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [memberId, setMemberId] = useState('');
  const [nickname, setNickname] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function refresh() {
    const [owned, shared] = await Promise.all([
      supabase.from('baby_members').select('member_id,nickname').eq('owner_id', userId),
      supabase.rpc('shared_babies'),
    ]);
    setMembers(owned.data || []);
    setBabies(shared.data || []);
    setMessage(owned.error || shared.error ? '共享暂不可用，请检查数据库更新和网络。' : '');
  }
  useEffect(() => { void refresh(); }, [userId]);

  async function manage(remove?: string) {
    setBusy(true);
    const { error } = remove
      ? await supabase.from('baby_members').delete().eq('owner_id', userId).eq('member_id', remove)
      : await supabase.from('baby_members').insert({ owner_id: userId, member_id: memberId.trim(), nickname: nickname.trim() });
    if (error) setMessage('操作失败，请检查账号 ID、重复授权和网络。');
    else {
      setMemberId('');
      setNickname('');
      await refresh();
    }
    setBusy(false);
  }

  async function open(target: Baby) {
    setBusy(true);
    setRows([]);
    const { data, error } = await supabase.rpc('shared_records', { baby: target.owner_id });
    setMessage(error ? '读取失败，请重试。' : '');
    setRows(data || []);
    setBaby(target);
    setBusy(false);
  }

  async function save(entry: Omit<Entry, 'id' | 'createdAt'>, files: File[]) {
    if (!baby || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const photos = await storageService.uploadPhotos(userId, files);
      const { error } = await supabase.rpc('add_shared_record', {
        baby: baby.owner_id, measured: entry.date, cm: entry.height, kg: entry.weight, photos,
      });
      if (error) throw error;
      setAdding(false);
      await open(baby);
    } catch {
      setMessage('保存失败，请检查共享权限、测量日期和网络。');
    } finally {
      setBusy(false);
    }
  }

  return <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3 text-sm">
    <h2 className="font-bold text-base">家人共同记录</h2>
    {message && <p role="status" className="text-amber-800">{message}</p>}
    {busy && <p>处理中…</p>}
    {baby ? <>
      <button disabled={busy} onClick={() => { setBaby(null); setAdding(false); void refresh(); }}>← 返回共享列表</button>
      <h3>{baby.baby_name || '宝宝'} · {baby.birth_date} 出生</h3>
      {adding ? <fieldset disabled={busy}>
        <AddEntryPage allowMilestone={false} userId={userId} birthDate={baby.birth_date} onSave={save} onBack={() => setAdding(false)} />
      </fieldset> : <>
        <button className="text-primary-700" disabled={busy} onClick={() => setAdding(true)}>＋ 添加成长记录</button>
        <button className="ml-5" disabled={busy} onClick={() => open(baby)}>刷新</button>
        {!rows.length && <p>暂无可查看的记录</p>}
        {rows.map(row => <article key={row.id} className="border-t pt-3 space-y-2">
          <p>{row.date} · {row.author || '档案主人'}</p>
          <p>{row.height && row.height + ' cm'} {row.weight && row.weight + ' kg'}</p>
          {row.milestone && <p className="whitespace-pre-wrap break-words">{row.milestone}</p>}
          <div className="flex gap-2 overflow-x-auto">
            {[row.photos].flat().filter(url => typeof url === 'string' && url.startsWith('https://')).map(url =>
              <a key={url} href={url} target="_blank" rel="noreferrer"><img loading="lazy" className="h-28 min-w-28 object-cover rounded-lg" src={url} alt="成长照片" /></a>)}
          </div>
        </article>)}
      </>}
    </> : <>
      <p>把你的账号 ID 发给档案主人，获得授权后刷新即可查看。</p>
      <code className="block break-all select-all bg-gray-50 p-2">{userId}</code>
      <button disabled={busy} className="text-primary-700" onClick={refresh}>刷新共享列表</button>
      {babies.map(target => <button key={target.owner_id} disabled={busy} className="block text-primary-700"
        onClick={() => open(target)}>查看 {target.baby_name || '宝宝'} · {target.birth_date} 出生 →</button>)}
      <h3 className="border-t pt-3 font-medium">共享我的宝宝档案</h3>
      <p>授权后，家人可查看全部成长记录和照片，也可用自己的账号新增记录。</p>
      <input className="w-full border rounded-lg p-2" aria-label="家人的账号 ID" placeholder="家人的账号 ID"
        value={memberId} onChange={event => setMemberId(event.target.value)} />
      <input className="w-full border rounded-lg p-2" aria-label="记录人称呼" placeholder="记录人称呼，例如奶奶" maxLength={32}
        value={nickname} onChange={event => setNickname(event.target.value)} />
      <button className="bg-primary-600 text-white rounded-lg px-4 py-2 disabled:opacity-50"
        disabled={busy || !nickname.trim() || !memberId.trim()} onClick={() => manage()}>授权共享</button>
      {members.map(member => <div key={member.member_id} className="flex justify-between gap-2">
        <span>{member.nickname} · {member.member_id.slice(0, 8)}</span>
        <button disabled={busy} onClick={() => manage(member.member_id)}>撤销共享</button>
      </div>)}
    </>}
  </section>;
}
