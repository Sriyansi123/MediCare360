import React, { useMemo, useState } from 'react';
import { Check, FileUp, Pill, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CARE_SAFETY_PRINCIPLES } from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import {
  addMedicineItem,
  addPrescriptionRecord,
  addSavedFacility,
  markMedicineTaken,
  removeUserDoc,
} from '../../lib/healthDb';
import type { MedicineItem } from '../../types/healthcare';
import { DisclaimerNote, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

interface MedReference {
  name: string;
  category: string;
  generalPurpose: string;
  commonSideEffects: string[];
  safetyNotes: string[];
  storageAndFoodNotes: string;
  whenToAskPharmacist: string;
}

export function PharmacyView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn } = useApp();
  const [tab, setTab] = useState<'schedule' | 'lookup' | 'prescriptions' | 'directory'>('schedule');
  const today = todayIso();

  // Medicine lookup
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<MedReference | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Schedule form
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [schedule, setSchedule] = useState('');
  const [timeSlot, setTimeSlot] = useState<MedicineItem['timeSlot']>('morning');
  const [prescribedBy, setPrescribedBy] = useState('');
  const [refillDate, setRefillDate] = useState('');
  const [notes, setNotes] = useState('');
  const [savingMed, setSavingMed] = useState(false);

  // Prescription upload + review
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [rxLoading, setRxLoading] = useState(false);
  const [rxTitle, setRxTitle] = useState('');
  const [rxDoctor, setRxDoctor] = useState('');
  const [rxClinic, setRxClinic] = useState('');
  const [rxDate, setRxDate] = useState(today);
  const [rxSummary, setRxSummary] = useState('');
  const [savingRx, setSavingRx] = useState(false);

  // Pharmacy directory form
  const [pharmName, setPharmName] = useState('');
  const [pharmPhone, setPharmPhone] = useState('');
  const [pharmAddress, setPharmAddress] = useState('');
  const [pharmHours, setPharmHours] = useState('');
  const [savingPharm, setSavingPharm] = useState(false);

  const pharmacies = useMemo(
    () => data.savedFacilities.filter((f) => f.facilityType === 'pharmacy'),
    [data.savedFacilities],
  );

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupQuery.trim().length < 2) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/ai/medicine-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: lookupQuery.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not look up medicine details.');
      setLookupResult(json);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to fetch information right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save medicine reminders')) return;
    if (!name.trim() || !dosage.trim() || !schedule.trim()) {
      pushToast('error', 'Please enter medicine name, dosage from your label, and schedule.');
      return;
    }
    setSavingMed(true);
    try {
      await addMedicineItem(user!.uid, {
        name,
        dosage,
        schedule,
        timeSlot,
        prescribedBy,
        refillDate,
        lastTakenDate: '',
        notes,
        active: true,
      });
      setName('');
      setDosage('');
      setSchedule('');
      setPrescribedBy('');
      setRefillDate('');
      setNotes('');
      await refreshData();
      pushToast('success', 'Medicine reminder added.');
    } catch {
      pushToast('error', 'Could not save medicine reminder.');
    } finally {
      setSavingMed(false);
    }
  };

  const handleMarkTaken = async (id: string) => {
    if (!user) return;
    try {
      await markMedicineTaken(user.uid, id, today);
      await refreshData();
      pushToast('success', 'Marked as taken for today.');
    } catch {
      pushToast('error', 'Could not update medicine status.');
    }
  };

  const handleExtractPrescription = async () => {
    if (!rxFile) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(rxFile.type)) {
      pushToast('error', 'Only PDF, JPG, and PNG files are allowed.');
      return;
    }
    if (rxFile.size > 8 * 1024 * 1024) {
      pushToast('error', 'Please choose a file smaller than 8 MB.');
      return;
    }
    setRxLoading(true);
    try {
      const form = new FormData();
      form.append('file', rxFile);
      const res = await fetch('/api/ai/prescription-read', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not read prescription.');
      setRxTitle(json.title || 'Uploaded Prescription');
      setRxDoctor(json.doctorName || '');
      setRxClinic(json.clinicName || '');
      setRxDate(json.issuedDate || today);
      setRxSummary(json.extractedSummary || '');
      pushToast('info', 'Text extracted—please verify every line with your prescription before saving.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to process file.');
    } finally {
      setRxLoading(false);
    }
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save prescription records')) return;
    if (!rxTitle.trim()) {
      pushToast('error', 'Please enter a prescription title.');
      return;
    }
    setSavingRx(true);
    try {
      await addPrescriptionRecord(user!.uid, {
        title: rxTitle,
        doctorName: rxDoctor,
        clinicName: rxClinic,
        issuedDate: rxDate,
        fileName: rxFile?.name || '',
        extractedSummary: rxSummary,
        notes: '',
      });
      setRxFile(null);
      setRxTitle('');
      setRxDoctor('');
      setRxClinic('');
      setRxSummary('');
      await refreshData();
      pushToast('success', 'Prescription record saved.');
    } catch {
      pushToast('error', 'Could not save prescription.');
    } finally {
      setSavingRx(false);
    }
  };

  const handleAddPharmacy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save pharmacies')) return;
    if (!pharmName.trim()) return;
    setSavingPharm(true);
    try {
      await addSavedFacility(user!.uid, {
        name: pharmName,
        facilityType: 'pharmacy',
        phone: pharmPhone,
        address: pharmAddress,
        hours: pharmHours,
        notes: '',
      });
      setPharmName('');
      setPharmPhone('');
      setPharmAddress('');
      setPharmHours('');
      await refreshData();
      pushToast('success', 'Pharmacy saved to directory.');
    } catch {
      pushToast('error', 'Could not save pharmacy.');
    } finally {
      setSavingPharm(false);
    }
  };

  const handleDelete = async (collectionName: string, id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, collectionName, id);
      await refreshData();
      pushToast('info', 'Removed record.');
    } catch {
      pushToast('error', 'Could not remove record.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 3 · Medicine & Pharmacy"
        title="Medicine Schedules & Safety Reference"
        description="Track prescribed medicines and refills, look up neutral medicine safety information, archive prescriptions, and keep trusted pharmacy contacts."
      />

      <DisclaimerNote>
        MediCare360 never recommends prescription medicines or changes prescribed dosages. Always follow the exact instructions written by your doctor or pharmacist.
      </DisclaimerNote>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--color-line)] bg-white p-1" role="tablist">
        {[
          { id: 'schedule' as const, label: 'Schedule & Refills' },
          { id: 'lookup' as const, label: 'Medicine Info Lookup' },
          { id: 'prescriptions' as const, label: 'Prescriptions' },
          { id: 'directory' as const, label: 'Pharmacy Directory' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'schedule' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Medicine List & History
            </h2>
            {data.medicines.length === 0 ? (
              <EmptyState
                icon={<Pill className="h-5 w-5" />}
                title="No medicines added yet"
                description="Add medicines exactly as printed on your pharmacy label to track daily intake and refill reminders."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {data.medicines.map((m) => {
                  const takenToday = m.lastTakenDate === today;
                  const refillSoon =
                    m.refillDate &&
                    Math.ceil(
                      (new Date(m.refillDate + 'T00:00:00').getTime() -
                        new Date(today + 'T00:00:00').getTime()) /
                        (1000 * 60 * 60 * 24),
                    ) <= 7;
                  return (
                    <li key={m.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <p className="font-display text-sm font-semibold text-[var(--color-ink)]">
                          {m.name} <span className="font-sans font-normal text-[var(--color-ink-muted)]">· {m.dosage}</span>
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {m.schedule} · {m.timeSlot.replace('_', ' ')}
                          {m.prescribedBy ? ` · Prescribed by ${m.prescribedBy}` : ''}
                        </p>
                        {m.refillDate && (
                          <p
                            className={`text-xs font-medium tabular-nums ${
                              refillSoon ? 'text-[var(--color-status-warn)]' : 'text-[var(--color-ink-subtle)]'
                            }`}
                          >
                            Refill date: {m.refillDate} {refillSoon ? '(coming up soon)' : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleMarkTaken(m.id)}
                          disabled={takenToday}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            takenToday
                              ? 'bg-[var(--color-status-ok-bg)] text-[var(--color-status-ok)]'
                              : 'bg-[var(--color-teal-primary)] text-white hover:bg-[var(--color-teal-hover)]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{takenToday ? 'Taken today' : 'Mark taken'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete('medicines', m.id)}
                          className="rounded-lg border border-[var(--color-line)] p-1.5 text-[var(--color-ink-subtle)] hover:text-[var(--color-status-alert)]"
                          aria-label={`Remove ${m.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4">
              <h3 className="font-display text-sm font-semibold text-[var(--color-ink)]">
                Everyday Medicine Safety
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {CARE_SAFETY_PRINCIPLES.map((p, i) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
            </div>
          </div>

          <form onSubmit={handleAddMedicine} className="hairline-card space-y-3 p-5 sm:p-6 lg:col-span-5">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Add Medicine Reminder
            </h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Medicine name</span>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Exact name from prescription label"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Dosage (as prescribed)</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g. 1 tablet"
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Time slot</span>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value as MedicineItem['timeSlot'])}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="bedtime">Bedtime</option>
                  <option value="as_needed">As needed</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Schedule / instructions</span>
              <input
                type="text"
                required
                maxLength={120}
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="e.g. Once daily after breakfast"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Prescribed by</span>
                <input
                  type="text"
                  maxLength={120}
                  value={prescribedBy}
                  onChange={(e) => setPrescribedBy(e.target.value)}
                  placeholder="Optional doctor name"
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Refill date</span>
                <input
                  type="date"
                  value={refillDate}
                  onChange={(e) => setRefillDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Notes</span>
              <input
                type="text"
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional pharmacy note"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <button
              type="submit"
              disabled={savingMed}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{savingMed ? 'Saving...' : 'Save medicine reminder'}</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'lookup' && (
        <div className="space-y-5">
          <form onSubmit={handleLookup} className="hairline-card flex flex-col gap-3 p-5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
              <input
                type="search"
                required
                minLength={2}
                maxLength={120}
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Enter generic or brand name (e.g. Paracetamol, Metformin, Omeprazole)..."
                className="w-full rounded-lg border border-[var(--color-line)] bg-white py-2.5 pr-3 pl-9 text-sm text-[var(--color-ink)]"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading}
              className="rounded-lg bg-[var(--color-teal-primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {lookupLoading ? 'Looking up...' : 'Look up safety info'}
            </button>
          </form>

          {lookupError && <DisclaimerNote variant="urgent">{lookupError}</DisclaimerNote>}

          {!lookupResult && !lookupLoading && !lookupError && (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="Search general medicine information"
              description="Get plain-English overview, common side effects, and general safety guidance. This lookup never provides prescriptions or dosage changes."
            />
          )}

          {lookupResult && (
            <article className="hairline-card space-y-5 p-6">
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)]">{lookupResult.category}</p>
                <h3 className="font-display text-xl font-semibold text-[var(--color-ink)]">{lookupResult.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink)]">{lookupResult.generalPurpose}</p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4">
                  <h4 className="font-display text-sm font-semibold text-[var(--color-ink)]">Common Side Effects</h4>
                  <ul className="mt-2 space-y-1 text-sm text-[var(--color-ink-muted)]">
                    {lookupResult.commonSideEffects.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4">
                  <h4 className="font-display text-sm font-semibold text-[var(--color-ink)]">Important Safety Notes</h4>
                  <ul className="mt-2 space-y-1 text-sm text-[var(--color-ink-muted)]">
                    {lookupResult.safetyNotes.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="space-y-2 border-t border-[var(--color-line)] pt-4 text-sm text-[var(--color-ink-muted)]">
                <p>
                  <strong className="font-semibold text-[var(--color-ink)]">Storage & food:</strong>{' '}
                  {lookupResult.storageAndFoodNotes}
                </p>
                <p>
                  <strong className="font-semibold text-[var(--color-ink)]">When to ask a pharmacist:</strong>{' '}
                  {lookupResult.whenToAskPharmacist}
                </p>
              </div>
            </article>
          )}
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSavePrescription} className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-5">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Upload & Archive Prescription
            </h3>
            <div className="rounded-xl border border-dashed border-[var(--color-line-strong)] bg-[var(--color-canvas)] p-4">
              <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                <FileUp className="h-5 w-5 text-[var(--color-teal-primary)]" />
                <span className="text-sm font-medium text-[var(--color-ink)]">
                  {rxFile ? rxFile.name : 'Select PDF, JPG, or PNG (max 8 MB)'}
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
              {rxFile && (
                <button
                  type="button"
                  onClick={() => void handleExtractPrescription()}
                  disabled={rxLoading}
                  className="mt-3 w-full rounded-lg border border-[var(--color-teal-primary)] bg-white px-3 py-2 text-xs font-medium text-[var(--color-teal-primary)] hover:bg-[var(--color-teal-soft)]"
                >
                  {rxLoading ? 'Reading text...' : 'Extract visible text for review'}
                </button>
              )}
            </div>

            <input
              type="text"
              required
              maxLength={140}
              value={rxTitle}
              onChange={(e) => setRxTitle(e.target.value)}
              placeholder="Prescription label (e.g. Dr. Patel Follow-up)"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={120}
                value={rxDoctor}
                onChange={(e) => setRxDoctor(e.target.value)}
                placeholder="Doctor name"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
              <input
                type="date"
                value={rxDate}
                onChange={(e) => setRxDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </div>
            <input
              type="text"
              maxLength={140}
              value={rxClinic}
              onChange={(e) => setRxClinic(e.target.value)}
              placeholder="Clinic or hospital name"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <textarea
              rows={4}
              maxLength={2000}
              value={rxSummary}
              onChange={(e) => setRxSummary(e.target.value)}
              placeholder="Verified summary of written medicines (double-check illegible lines with your pharmacist)..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={savingRx}
              className="w-full rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              {savingRx ? 'Saving...' : 'Save prescription record'}
            </button>
          </form>

          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Saved Prescriptions</h3>
            {data.prescriptions.length === 0 ? (
              <EmptyState
                icon={<FileUp className="h-5 w-5" />}
                title="No prescriptions archived"
                description="Upload a prescription photo or PDF to extract text for review and keep a clean searchable record."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {data.prescriptions.map((rx) => (
                  <li key={rx.id} className="space-y-1.5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--color-ink)]">{rx.title}</p>
                        <p className="text-xs text-[var(--color-ink-subtle)]">
                          {[rx.doctorName, rx.clinicName, rx.issuedDate].filter(Boolean).join(' · ') || 'No metadata'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDelete('prescriptions', rx.id)}
                        className="text-xs font-medium text-[var(--color-status-alert)] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    {rx.extractedSummary && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-muted)]">
                        {rx.extractedSummary}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'directory' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Saved Pharmacies</h3>
            {pharmacies.length === 0 ? (
              <EmptyState
                icon={<Pill className="h-5 w-5" />}
                title="No pharmacies saved yet"
                description="Save your regular neighborhood pharmacy or 24-hour chemist for quick refill calls."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {pharmacies.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div>
                      <p className="font-display text-sm font-semibold text-[var(--color-ink)]">{p.name}</p>
                      {p.address && <p className="text-sm text-[var(--color-ink-muted)]">{p.address}</p>}
                      <p className="text-xs text-[var(--color-ink-subtle)] tabular-nums">
                        {[p.phone, p.hours].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDelete('savedFacilities', p.id)}
                      className="text-xs font-medium text-[var(--color-status-alert)] hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={handleAddPharmacy} className="hairline-card space-y-3 p-5 sm:p-6 lg:col-span-5">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Add Pharmacy</h3>
            <input
              type="text"
              required
              maxLength={140}
              value={pharmName}
              onChange={(e) => setPharmName(e.target.value)}
              placeholder="Pharmacy name"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <input
              type="tel"
              maxLength={30}
              value={pharmPhone}
              onChange={(e) => setPharmPhone(e.target.value)}
              placeholder="Phone number"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <input
              type="text"
              maxLength={240}
              value={pharmAddress}
              onChange={(e) => setPharmAddress(e.target.value)}
              placeholder="Address"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <input
              type="text"
              maxLength={80}
              value={pharmHours}
              onChange={(e) => setPharmHours(e.target.value)}
              placeholder="Hours (e.g. Open 24 hours)"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={savingPharm}
              className="w-full rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              {savingPharm ? 'Saving...' : 'Save pharmacy'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
