export const GRADES = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
export const gradeName = (grade: number) => `الصف ${GRADES[grade - 1] ?? grade}`;
export const typeName = { registration: 'تسجيل مستجد', transfer: 'نقل طالب' } as const;
export const documentName = (type: string) =>
  ({ registration: 'وثيقة تسجيل', transfer: 'وثيقة نقل', transfer_file: 'ملف النقل' })[type] ?? type;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ar-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' });
export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Client-side check matching the server limits. */
export function fileProblem(files: File[]): string | null {
  if (files.length > 5) return 'الحد الأقصى 5 ملفات';
  if (files.some((f) => !/\.(jpe?g|png|pdf)$/i.test(f.name))) return 'الملفات المسموحة: JPG أو PNG أو PDF';
  if (files.some((f) => f.size > 5 * 1024 * 1024)) return 'حجم الملف الواحد لا يزيد على 5 ميغابايت';
  return null;
}
