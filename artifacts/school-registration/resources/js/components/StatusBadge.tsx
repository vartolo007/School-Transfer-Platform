import { Ban, CheckCircle2, Clock, FileCheck2, Hourglass, Send, ShieldCheck, TriangleAlert, XCircle, type LucideIcon } from 'lucide-react';
import type { Status } from '../lib/types';

type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

const STATUSES: Record<Status, [string, LucideIcon, Tone]> = {
  submitted: ['مُرسل', Send, 'info'],
  accepted: ['مقبول', CheckCircle2, 'success'],
  conditional: ['مقبول شرطياً', TriangleAlert, 'warning'],
  rejected: ['مرفوض', XCircle, 'danger'],
  cancelled: ['ملغى', Ban, 'neutral'],
  no_objection: ['لا مانع', ShieldCheck, 'info'],
  file_sent: ['أُرسل الملف', FileCheck2, 'info'],
  objected: ['اعتراض', XCircle, 'danger'],
  expired: ['منتهي', Hourglass, 'neutral'],
};

export function Badge({ icon: Icon = Clock, tone, children }: { icon?: LucideIcon; tone: Tone; children: string }) {
  return (
    <span className={`badge badge-${tone}`}>
      <Icon size={14} aria-hidden="true" />
      {children}
    </span>
  );
}

export default function StatusBadge({ status }: { status: Status }) {
  const [label, icon, tone] = STATUSES[status];
  return <Badge icon={icon} tone={tone}>{label}</Badge>;
}
