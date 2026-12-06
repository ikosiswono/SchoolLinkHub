import React from 'react';
import {
  FolderOpen,
  FileSpreadsheet,
  FileText,
  ClipboardList,
  FileArchive,
  Presentation,
  Globe,
  School,
  PlayCircle,
  HardHat,
  Images,
  Bookmark,
  Sparkles,
  BookOpen,
  Calendar,
  ShieldCheck,
} from 'lucide-react';

export const ICON_MAP = {
  FolderOpen,
  FileSpreadsheet,
  FileText,
  ClipboardList,
  FileArchive,
  Presentation,
  Globe,
  School,
  PlayCircle,
  HardHat,
  Images,
  Bookmark,
  Sparkles,
  BookOpen,
  Calendar,
  ShieldCheck,
};

export const ICON_OPTIONS = [
  { name: 'FolderOpen', label: 'Folder Drive' },
  { name: 'FileSpreadsheet', label: 'Spreadsheet' },
  { name: 'FileText', label: 'Dokumen' },
  { name: 'ClipboardList', label: 'Formulir' },
  { name: 'FileArchive', label: 'Arsip / File' },
  { name: 'Presentation', label: 'Presentasi' },
  { name: 'School', label: 'Sekolah' },
  { name: 'PlayCircle', label: 'Album / Video' },
  { name: 'Images', label: 'Galeri Foto' },
  { name: 'HardHat', label: 'Sarpras / Proyek' },
  { name: 'Globe', label: 'Website' },
  { name: 'BookOpen', label: 'Kurikulum / Akademik' },
  { name: 'Calendar', label: 'Jadwal' },
  { name: 'ShieldCheck', label: 'Transparansi' },
  { name: 'Bookmark', label: 'Pin / Favorit' },
  { name: 'Sparkles', label: 'Unggulan' },
];

export default function IconResolver({ name, className = 'w-5 h-5', strokeWidth = 2 }) {
  const IconComponent = ICON_MAP[name] || Globe;
  return <IconComponent className={className} strokeWidth={strokeWidth} />;
}
