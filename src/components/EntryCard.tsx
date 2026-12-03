import { MilestoneInputs } from './MilestoneField';
import { readMilestone, writeMilestone } from '../lib/milestone';
import { useState } from 'react';
import { ChevronRight, Flag } from 'lucide-react';
import { Entry } from '../types';
import { useAgeCalculator } from '../hooks/useAgeCalculator';
import { ImageViewer } from './ImageViewer';

interface EntryCardProps {
  entry: Entry;
  onMark: (id: string, title: string | null) => Promise<boolean>;
  onDelete: (id: string) => void;
  onClick: (entry: Entry) => void;
}

export const EntryCard = ({ entry, onMark, onClick }: EntryCardProps) => {
  const { formatDate, formatDateShort } = useAgeCalculator();
  const [marking, setMarking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const milestone = readMilestone(entry.milestone);

  const saveMark = async (value: string | null) => {
    setMarking(true);
    if (await onMark(entry.id, value)) setEditing(false);
    setMarking(false);
  };

  const photos = entry.photoUrls || [];
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const MAX_PHOTOS = 9;
  const displayPhotos = photos.slice(0, MAX_PHOTOS);
  const remainingCount = photos.length - MAX_PHOTOS;

  const handlePhotoClick = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex(index);
    setShowImageViewer(true);
    document.body.style.overflow = 'hidden';
  };

  const closeImageViewer = () => {
    setShowImageViewer(false);
    document.body.style.overflow = '';
  };

  return (
    <>
      <div
        className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer active:scale-[0.98]"
        onClick={() => onClick(entry)}
      >
        {photos.length > 0 && (
          <div className="relative">
            <div
              className="flex overflow-x-auto gap-2 p-3 pb-0 scrollbar-hide"
              style={{ WebkitOverflowScrolling: 'touch', overflowX: 'auto' }}
              onClick={(e) => e.stopPropagation()}
            >
              {displayPhotos.map((url, index) => (
                <div
                  key={index}
                  className={`flex-shrink-0 w-28 h-28 rounded-xl overflow-hidden bg-gray-100 cursor-pointer relative ${
                    index === MAX_PHOTOS - 1 && remainingCount > 0 ? 'relative' : ''
                  }`}
                  onClick={(e) => handlePhotoClick(index, e)}
                >
                  <img
                    src={url}
                    alt={`照片 ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {index === MAX_PHOTOS - 1 && remainingCount > 0 && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="text-white text-2xl font-bold">+{remainingCount}</span>
                    </div>
                  )}
                  <span className="absolute bottom-1 left-1 bg-black/40 text-white text-xs px-1.5 py-0.5 rounded">
                    {index + 1}
                  </span>
                </div>
              ))}
            </div>
            {photos.length > 3 && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white text-xs px-2 py-1 rounded-full pointer-events-none">
                ›
              </div>
            )}
          </div>
        )}
        <div className="flex items-center gap-4 p-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-800">{entry.daysOld}</span>
              <span className="text-base text-gray-600">天</span>
            </div>
            {entry.milestone && <p className="truncate text-sm font-medium text-orange-700">{milestone.title}</p>}
            {milestone.note && <p className="truncate text-sm text-gray-500">{milestone.note}</p>}
            <p className="text-sm text-gray-600 font-medium">{formatDateShort(entry.date)}</p>
            <p className="text-xs text-gray-500 mt-1">{formatDate(entry.date)}</p>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-gray-500">{entry.recordedBy || '档案主人'}</span>
              {entry.height && (
                <span className="text-xs text-primary-600 font-medium">身高 {entry.height}cm</span>
              )}
              {entry.weight && (
                <span className="text-xs text-accent-600 font-medium">体重 {entry.weight}kg</span>
              )}
              {photos.length > 1 && (
                <span className="text-xs text-gray-400">{photos.length}张照片</span>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={marking}
            aria-expanded={editing}
            aria-label={entry.milestone ? '编辑里程碑标记' : '标记为成长里程碑'}
            className="flex flex-col items-center gap-1 rounded-xl p-2 text-xs text-gray-600 hover:bg-orange-50"
            onClick={event => {
              event.stopPropagation();
              setTitle(milestone.title);
              setNote(milestone.note);
              setEditing(!editing);
            }}
          >
            <Flag size={21} className={entry.milestone ? 'fill-orange-400 text-orange-600' : 'text-gray-400'} />
            {entry.milestone ? '已标记' : '标记'}
          </button>
          <ChevronRight className="w-5 h-5 text-gray-300" />
        </div>
      </div>

      {editing && (
        <fieldset disabled={marking} className="mt-2 space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <MilestoneInputs title={title} note={note} onTitle={setTitle} onNote={setNote} />
          <div className="flex items-center gap-4 text-sm">
            {entry.milestone && <button className="text-red-600" onClick={() => {
              if (window.confirm('取消标记并移除这条里程碑的备注？')) void saveMark(null);
            }}>取消标记</button>}
            <button className="ml-auto" onClick={() => setEditing(false)}>收起</button>
            <button className="rounded-lg bg-primary-600 px-4 py-2 text-white"
              onClick={() => saveMark(writeMilestone(title, note))}>保存标记</button>
          </div>
        </fieldset>
      )}

      {showImageViewer && (
        <ImageViewer
          images={photos}
          initialIndex={currentImageIndex}
          onClose={closeImageViewer}
        />
      )}
    </>
  );
};
