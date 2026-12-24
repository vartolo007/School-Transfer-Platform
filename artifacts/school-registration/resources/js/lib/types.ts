export type Role = 'guardian' | 'school';
export type SeatRow = { grade: number; capacity: number; enrolled: number; reserved: number; free: number };
export type User = {
  id: number; name: string; email: string; role: Role; school_id: number | null;
  school?: { id: number; name: string; area: string }; seats?: SeatRow[];
};
export type Student = {
  id: number; full_name: string; birth_date: string; gender: string;
  enrollment: { school_id: number; school_name: string; grade: number } | null;
};
export type School = { id: number; name: string; area: string; address: string; lat: number; lng: number; available_seats: number };
export type Suggestions = { suggestion: { school_id: number; reason: string } | null; message: string | null };
export type Status =
  | 'submitted' | 'accepted' | 'conditional' | 'rejected' | 'cancelled'
  | 'no_objection' | 'file_sent' | 'objected' | 'expired';
export type Application = {
  id: number; type: 'registration' | 'transfer'; status: Status; grade: number;
  student: { id: number; full_name: string; birth_date: string; gender: string };
  to_school: { id: number; name: string };
  from_school: { id: number; name: string } | null;
  reason: string | null; missing_documents: string[] | null; due_at: string | null; hold_expires_at: string | null;
};
export type ApplicationDetails = Application & {
  documents: { id: number; type: string; url: string }[];
  history: { from_status: Status | null; to_status: Status; note: string; user: string | null; created_at: string }[];
};
