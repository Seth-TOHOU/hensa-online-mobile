import * as FileSystem from 'expo-file-system';

export const formatFileSize = (bytes?: number): string => {
  if (!bytes) return '';
  if (bytes < 1024)        return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

export const getFileIcon = (type: string): {
  icon: string;
  color: string;
} => {
  if (type.includes('pdf'))   return { icon: 'document-text',   color: '#DC2626' };
  if (type.includes('word'))  return { icon: 'document',         color: '#1A73E8' };
  if (type.includes('excel')) return { icon: 'grid',             color: '#059669' };
  if (type.includes('image')) return { icon: 'image',            color: '#7C3AED' };
  return                             { icon: 'attach',           color: '#D97706' };
};

export const buildFormData = (
  fields: Record<string, string>,
  file?: {
    uri: string;
    name: string;
    type: string;
  },
  fileField = 'file'
): FormData => {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  if (file) {
    form.append(fileField, {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);
  }
  return form;
};