import { useRef } from 'react';
import { Camera, Image, X } from 'lucide-react';

interface PendingPhoto {
  file: File;
  preview: string;
}

interface PhotoUploaderProps {
  onPhotosChange: (pendingFiles: File[], existingUrls: string[]) => void;
  existingUrls: string[];
  pendingPhotos: PendingPhoto[];
  onPendingChange: (pending: PendingPhoto[]) => void;
  max?: number;
}

export const PhotoUploader = ({ existingUrls, pendingPhotos, onPendingChange, onPhotosChange, max = 9 }: PhotoUploaderProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);

  const totalCount = existingUrls.length + pendingPhotos.length;
  const canAdd = totalCount < max;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remaining = max - totalCount;
    const filesToProcess = Array.from(files).slice(0, remaining);

    const newPending: PendingPhoto[] = [];
    let loaded = 0;

    if (filesToProcess.length === 0) return;

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        newPending.push({
          file,
          preview: event.target?.result as string,
        });
        loaded++;
        if (loaded === filesToProcess.length) {
          const updated = [...pendingPhotos, ...newPending];
          onPendingChange(updated);
          onPhotosChange(
            updated.map(p => p.file),
            existingUrls
          );
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
    if (captureInputRef.current) captureInputRef.current.value = '';
  };

  const handleRemoveExisting = (index: number) => {
    const updated = existingUrls.filter((_, i) => i !== index);
    onPhotosChange(pendingPhotos.map(p => p.file), updated);
  };

  const handleRemovePending = (index: number) => {
    const updated = pendingPhotos.filter((_, i) => i !== index);
    onPendingChange(updated);
    onPhotosChange(updated.map(p => p.file), existingUrls);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {existingUrls.map((url, index) => (
          <div key={`existing-${index}`} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
            <img
              src={url}
              alt={`照片 ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              aria-label={`移除照片 ${index + 1}`}
              onClick={() => handleRemoveExisting(index)}
              className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}

        {pendingPhotos.map((photo, index) => (
          <div key={`pending-${index}`} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
            <img
              src={photo.preview}
              alt={`新照片 ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              aria-label={`移除新照片 ${index + 1}`}
              onClick={() => handleRemovePending(index)}
              className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="absolute bottom-1 left-1 bg-blue-500/70 text-white text-xs px-1.5 py-0.5 rounded">
              新
            </span>
          </div>
        ))}
      </div>

      {canAdd && (
        <div className={totalCount ? 'mt-3' : ''}>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => captureInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary-200 bg-primary-50 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100 active:bg-primary-200"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              拍照
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 text-sm font-medium text-violet-700 transition-colors hover:bg-violet-100 active:bg-violet-200"
            >
              <Image className="h-5 w-5" aria-hidden="true" />
              从相册选择
            </button>
          </div>
        </div>
      )}


      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={captureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      <p className="text-xs text-gray-400 mt-2">
        已选 {totalCount}/{max} 张
      </p>
    </div>
  );
};

export type { PendingPhoto };
