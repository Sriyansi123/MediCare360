import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppointmentItem,
  ContactItem,
  CycleEntry,
  HealthDataState,
  LabReport,
  MedicineItem,
  PrescriptionRecord,
  PrivateHealthNote,
  SavedFacility,
  SymptomLog,
  UserProfile,
  WellnessCheckin,
} from '../types/healthcare';

export const EMPTY_HEALTH_DATA: HealthDataState = {
  profile: null,
  cycles: [],
  medicines: [],
  prescriptions: [],
  appointments: [],
  contacts: [],
  checkins: [],
  labReports: [],
  symptoms: [],
  savedFacilities: [],
  notes: [],
};

function sanitizeStr(val: unknown, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

async function listSubcollection<T extends { createdAt?: { toMillis?: () => number } }>(
  uid: string,
  name: string,
): Promise<T[]> {
  const path = `users/${uid}/${name}`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as unknown as T,
    );
    items.sort((a, b) => {
      const am = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const bm = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return bm - am;
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllUserHealthData(uid: string): Promise<HealthDataState> {
  const profilePath = `users/${uid}/profile/main`;
  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(doc(db, profilePath));
    if (snap.exists()) {
      profile = { id: snap.id, ...(snap.data() as Record<string, unknown>) } as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const [
    cycles,
    medicines,
    prescriptions,
    appointments,
    contacts,
    checkins,
    labReports,
    symptoms,
    savedFacilities,
    notes,
  ] = await Promise.all([
    listSubcollection<CycleEntry>(uid, 'cycles'),
    listSubcollection<MedicineItem>(uid, 'medicines'),
    listSubcollection<PrescriptionRecord>(uid, 'prescriptions'),
    listSubcollection<AppointmentItem>(uid, 'appointments'),
    listSubcollection<ContactItem>(uid, 'contacts'),
    listSubcollection<WellnessCheckin>(uid, 'checkins'),
    listSubcollection<LabReport>(uid, 'labReports'),
    listSubcollection<SymptomLog>(uid, 'symptoms'),
    listSubcollection<SavedFacility>(uid, 'savedFacilities'),
    listSubcollection<PrivateHealthNote>(uid, 'notes'),
  ]);

  return {
    profile,
    cycles,
    medicines,
    prescriptions,
    appointments,
    contacts,
    checkins,
    labReports,
    symptoms,
    savedFacilities,
    notes,
  };
}

export async function saveUserProfile(
  uid: string,
  exists: boolean,
  input: {
    displayName: string;
    ageGroup?: UserProfile['ageGroup'];
    bloodGroup?: UserProfile['bloodGroup'];
    allergies?: string;
    emergencyName?: string;
    emergencyPhone?: string;
    textScale: 'standard' | 'large';
    lowBandwidthMode: boolean;
  },
): Promise<void> {
  const path = `users/${uid}/profile/main`;
  const payload = {
    displayName: sanitizeStr(input.displayName || 'User', 100),
    ageGroup: input.ageGroup || 'prefer_not_to_say',
    bloodGroup: input.bloodGroup || '',
    allergies: sanitizeStr(input.allergies, 500),
    emergencyName: sanitizeStr(input.emergencyName, 100),
    emergencyPhone: sanitizeStr(input.emergencyPhone, 30),
    textScale: input.textScale,
    lowBandwidthMode: Boolean(input.lowBandwidthMode),
    updatedAt: serverTimestamp(),
  };

  try {
    if (exists) {
      await updateDoc(doc(db, path), payload);
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function addCycleEntry(
  uid: string,
  input: Omit<CycleEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('cyc');
  const path = `users/${uid}/cycles/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      startDate: sanitizeStr(input.startDate, 10),
      endDate: sanitizeStr(input.endDate, 10),
      flow: input.flow,
      mood: sanitizeStr(input.mood, 80),
      notes: sanitizeStr(input.notes, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMedicineItem(
  uid: string,
  input: Omit<MedicineItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('med');
  const path = `users/${uid}/medicines/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      name: sanitizeStr(input.name, 120),
      dosage: sanitizeStr(input.dosage, 80),
      schedule: sanitizeStr(input.schedule, 120),
      timeSlot: input.timeSlot,
      prescribedBy: sanitizeStr(input.prescribedBy, 120),
      refillDate: sanitizeStr(input.refillDate, 10),
      lastTakenDate: sanitizeStr(input.lastTakenDate, 10),
      notes: sanitizeStr(input.notes, 400),
      active: Boolean(input.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markMedicineTaken(uid: string, id: string, dateIso: string): Promise<void> {
  const path = `users/${uid}/medicines/${id}`;
  try {
    await updateDoc(doc(db, path), {
      lastTakenDate: sanitizeStr(dateIso, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addPrescriptionRecord(
  uid: string,
  input: Omit<PrescriptionRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('rx');
  const path = `users/${uid}/prescriptions/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      title: sanitizeStr(input.title, 140),
      doctorName: sanitizeStr(input.doctorName, 120),
      clinicName: sanitizeStr(input.clinicName, 140),
      issuedDate: sanitizeStr(input.issuedDate, 10),
      fileName: sanitizeStr(input.fileName, 180),
      extractedSummary: sanitizeStr(input.extractedSummary, 2000),
      notes: sanitizeStr(input.notes, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addAppointmentItem(
  uid: string,
  input: Omit<AppointmentItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('appt');
  const path = `users/${uid}/appointments/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      doctorName: sanitizeStr(input.doctorName, 120),
      specialty: sanitizeStr(input.specialty, 100),
      facilityName: sanitizeStr(input.facilityName, 160),
      date: sanitizeStr(input.date, 10),
      time: sanitizeStr(input.time, 20),
      notes: sanitizeStr(input.notes, 400),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentStatus(
  uid: string,
  id: string,
  status: 'completed' | 'cancelled',
): Promise<void> {
  const path = `users/${uid}/appointments/${id}`;
  try {
    await updateDoc(doc(db, path), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addContactItem(
  uid: string,
  input: Omit<ContactItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('cnt');
  const path = `users/${uid}/contacts/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      name: sanitizeStr(input.name, 100),
      role: sanitizeStr(input.role, 80),
      phone: sanitizeStr(input.phone, 30),
      category: input.category,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addWellnessCheckin(
  uid: string,
  input: Omit<WellnessCheckin, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('chk');
  const path = `users/${uid}/checkins/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      date: sanitizeStr(input.date, 10),
      mood: input.mood,
      energyLevel: Math.min(5, Math.max(1, Math.round(input.energyLevel))),
      hydrated: Boolean(input.hydrated),
      mealsTaken: Boolean(input.mealsTaken),
      bloodPressure: sanitizeStr(input.bloodPressure, 30),
      notes: sanitizeStr(input.notes, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addLabReport(
  uid: string,
  input: Omit<LabReport, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('lab');
  const path = `users/${uid}/labReports/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      reportTitle: sanitizeStr(input.reportTitle, 160),
      labName: sanitizeStr(input.labName, 140),
      reportDate: sanitizeStr(input.reportDate, 20),
      fileName: sanitizeStr(input.fileName, 180),
      summary: sanitizeStr(input.summary, 2500),
      rawTextExcerpt: sanitizeStr(input.rawTextExcerpt, 4000),
      tests: (input.tests || []).slice(0, 60).map((t) => ({
        name: sanitizeStr(t.name, 120),
        value: sanitizeStr(t.value, 60),
        numericValue: typeof t.numericValue === 'number' && Number.isFinite(t.numericValue) ? t.numericValue : null,
        unit: sanitizeStr(t.unit, 40),
        refRange: sanitizeStr(t.refRange, 80),
        status: t.status,
        explanation: sanitizeStr(t.explanation, 400),
      })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addSymptomLog(
  uid: string,
  input: Omit<SymptomLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('sym');
  const path = `users/${uid}/symptoms/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      symptoms: input.symptoms.slice(0, 15).map((s) => sanitizeStr(s, 80)).filter(Boolean),
      duration: sanitizeStr(input.duration, 80),
      severity: Math.min(10, Math.max(1, Math.round(input.severity))),
      date: sanitizeStr(input.date, 10),
      observations: sanitizeStr(input.observations, 600),
      guidanceSummary: sanitizeStr(input.guidanceSummary, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addSavedFacility(
  uid: string,
  input: Omit<SavedFacility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('fac');
  const path = `users/${uid}/savedFacilities/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      name: sanitizeStr(input.name, 140),
      facilityType: input.facilityType,
      address: sanitizeStr(input.address, 240),
      phone: sanitizeStr(input.phone, 30),
      hours: sanitizeStr(input.hours, 80),
      notes: sanitizeStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addPrivateNote(
  uid: string,
  input: Omit<PrivateHealthNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeDocId('note');
  const path = `users/${uid}/notes/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      category: input.category,
      title: sanitizeStr(input.title, 140),
      body: sanitizeStr(input.body, 2000),
      date: sanitizeStr(input.date, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserDoc(uid: string, collectionName: string, id: string): Promise<void> {
  const path = `users/${uid}/${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
