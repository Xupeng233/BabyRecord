export interface Entry {
  id: string;
  date: string;
  photoUrls: string[];
  daysOld: number;
  height?: number;
  weight?: number;
  createdAt: string;
  recordedBy?: string;
  milestone?: string | null;
}

export interface Settings {
  birthDate: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
