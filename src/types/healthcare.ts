import type { Timestamp } from 'firebase/firestore';

export type NavRoute =
  | 'dashboard'
  | 'womens'
  | 'rural'
  | 'pharmacy'
  | 'elderly'
  | 'ai'
  | 'lab'
  | 'symptoms'
  | 'records'
  | 'profile';

export interface OwnedRecord {
  id: string;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserProfile extends OwnedRecord {
  displayName: string;
  ageGroup?: '18-29' | '30-44' | '45-59' | '60+' | 'prefer_not_to_say';
  bloodGroup?: '' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  allergies?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  textScale: 'standard' | 'large';
  lowBandwidthMode: boolean;
}

export interface CycleEntry extends OwnedRecord {
  startDate: string;
  endDate?: string;
  flow: 'light' | 'medium' | 'heavy' | 'spotting';
  mood?: string;
  notes?: string;
}

export interface MedicineItem extends OwnedRecord {
  name: string;
  dosage: string;
  schedule: string;
  timeSlot: 'morning' | 'afternoon' | 'evening' | 'bedtime' | 'as_needed';
  prescribedBy?: string;
  refillDate?: string;
  lastTakenDate?: string;
  notes?: string;
  active: boolean;
}

export interface PrescriptionRecord extends OwnedRecord {
  title: string;
  doctorName?: string;
  clinicName?: string;
  issuedDate?: string;
  fileName?: string;
  extractedSummary?: string;
  notes?: string;
}

export interface AppointmentItem extends OwnedRecord {
  doctorName: string;
  specialty?: string;
  facilityName: string;
  date: string;
  time?: string;
  notes?: string;
  status: 'upcoming' | 'completed' | 'cancelled';
}

export interface ContactItem extends OwnedRecord {
  name: string;
  role?: string;
  phone: string;
  category: 'emergency' | 'caregiver' | 'doctor';
}

export interface WellnessCheckin extends OwnedRecord {
  date: string;
  mood: 'good' | 'okay' | 'tired' | 'unwell';
  energyLevel: number;
  hydrated: boolean;
  mealsTaken: boolean;
  bloodPressure?: string;
  notes?: string;
}

export interface LabTestResult {
  name: string;
  value: string;
  numericValue: number | null;
  unit: string;
  refRange: string;
  status: 'normal' | 'low' | 'high' | 'unknown';
  explanation: string;
}

export interface LabReport extends OwnedRecord {
  reportTitle: string;
  labName?: string;
  reportDate?: string;
  fileName?: string;
  summary: string;
  rawTextExcerpt?: string;
  tests: LabTestResult[];
}

export interface SymptomLog extends OwnedRecord {
  symptoms: string[];
  duration: string;
  severity: number;
  date: string;
  observations?: string;
  guidanceSummary?: string;
}

export interface SavedFacility extends OwnedRecord {
  name: string;
  facilityType: 'hospital' | 'clinic' | 'pharmacy';
  address?: string;
  phone?: string;
  hours?: string;
  notes?: string;
}

export interface PrivateHealthNote extends OwnedRecord {
  category: 'womens_health' | 'general';
  title: string;
  body: string;
  date: string;
}

export interface HealthDataState {
  profile: UserProfile | null;
  cycles: CycleEntry[];
  medicines: MedicineItem[];
  prescriptions: PrescriptionRecord[];
  appointments: AppointmentItem[];
  contacts: ContactItem[];
  checkins: WellnessCheckin[];
  labReports: LabReport[];
  symptoms: SymptomLog[];
  savedFacilities: SavedFacility[];
  notes: PrivateHealthNote[];
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error';
  text: string;
}
