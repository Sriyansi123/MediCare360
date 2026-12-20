import React, { useState } from 'react';
import { Calendar, Check, Phone, Plus, Trash2, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLINICAL_IMAGES } from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import {
  addAppointmentItem,
  addContactItem,
  addWellnessCheckin,
  markMedicineTaken,
  removeUserDoc,
  updateAppointmentStatus,
} from '../../lib/healthDb';
import type { ContactItem, WellnessCheckin } from '../../types/healthcare';
import { ClinicalImage, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

export function ElderlyCareView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn, lowBandwidthMode, setRoute } = useApp();
  const today = todayIso();

  // Check-in form
  const [mood, setMood] = useState<WellnessCheckin['mood']>('good');
  const [energyLevel, setEnergyLevel] = useState(4);
  const [hydrated, setHydrated] = useState(true);
  const [mealsTaken, setMealsTaken] = useState(true);
  const [bloodPressure, setBloodPressure] = useState('');
  const [checkinNotes, setCheckinNotes] = useState('');
  const [savingCheckin, setSavingCheckin] = useState(false);

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCat, setContactCat] = useState<ContactItem['category']>('caregiver');
  const [savingContact, setSavingContact] = useState(false);

  // Appointment form
  const [doctorName, setDoctorName] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [apptDate, setApptDate] = useState(today);
  const [apptTime, setApptTime] = useState('');
  const [savingAppt, setSavingAppt] = useState(false);

  const activeMeds = data.medicines.filter((m) => m.active);
  const upcomingAppts = data.appointments.filter((a) => a.status === 'upcoming');

  const handleMarkTaken = async (id: string) => {
    if (!user) return;
    try {
      await markMedicineTaken(user.uid, id, today);
      await refreshData();
      pushToast('success', 'Medicine marked as taken for today.');
    } catch {
      pushToast('error', 'Could not update reminder.');
    }
  };

  const handleCompleteAppt = async (id: string) => {
    if (!user) return;
    try {
      await updateAppointmentStatus(user.uid, id, 'completed');
      await refreshData();
      pushToast('success', 'Appointment marked as completed.');
    } catch {
      pushToast('error', 'Could not update appointment.');
    }
  };

  const handleSaveCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('record daily wellness check-ins')) return;
    setSavingCheckin(true);
    try {
      await addWellnessCheckin(user!.uid, {
        date: today,
        mood,
        energyLevel,
        hydrated,
        mealsTaken,
        bloodPressure,
        notes: checkinNotes,
      });
      setBloodPressure('');
      setCheckinNotes('');
      await refreshData();
      pushToast('success', 'Today’s wellness check-in saved.');
    } catch {
      pushToast('error', 'Could not save check-in.');
    } finally {
      setSavingCheckin(false);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save caregiver and emergency contacts')) return;
    if (!contactName.trim() || !contactPhone.trim()) {
      pushToast('error', 'Please enter a name and phone number.');
      return;
    }
    setSavingContact(true);
    try {
      await addContactItem(user!.uid, {
        name: contactName,
        role: contactRole,
        phone: contactPhone,
        category: contactCat,
      });
      setContactName('');
      setContactRole('');
      setContactPhone('');
      await refreshData();
      pushToast('success', 'Contact saved.');
    } catch {
      pushToast('error', 'Could not save contact.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleSaveAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('add doctor appointments')) return;
    if (!doctorName.trim() || !facilityName.trim()) {
      pushToast('error', 'Please enter doctor name and clinic.');
      return;
    }
    setSavingAppt(true);
    try {
      await addAppointmentItem(user!.uid, {
        doctorName,
        specialty: '',
        facilityName,
        date: apptDate,
        time: apptTime,
        notes: '',
        status: 'upcoming',
      });
      setDoctorName('');
      setFacilityName('');
      setApptTime('');
      await refreshData();
      pushToast('success', 'Doctor appointment saved.');
    } catch {
      pushToast('error', 'Could not save appointment.');
    } finally {
      setSavingAppt(false);
    }
  };

  const handleDelete = async (collectionName: string, id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, collectionName, id);
      await refreshData();
      pushToast('info', 'Removed.');
    } catch {
      pushToast('error', 'Could not remove item.');
    }
  };

  return (
    <div className="space-y-7">
      <SectionHeader
        eyebrow="Module 4 · Elderly Care (Large-Text Mode)"
        title="Simple Daily Care & Check-Ins"
        description="Designed with larger text, clear spacing, and easy buttons for daily medicines, doctor visits, wellness check-ins, and family contacts."
        actions={
          <button
            type="button"
            onClick={() => setRoute('records')}
            className="rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-canvas)] whitespace-nowrap shrink-0"
          >
            Open Health Records
          </button>
        }
      />

      <div className="hairline-card overflow-hidden">
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <div className="flex flex-col justify-center gap-2 p-6 md:col-span-8">
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
              Easy emergency help at a glance
            </h2>
            <p className="text-base leading-relaxed text-[var(--color-ink-muted)]">
              If you feel chest pain, sudden weakness, trouble breathing, or severe dizziness, call <strong>112</strong> or <strong>911</strong> immediately and notify a family caregiver.
            </p>
          </div>
          <div className="relative min-h-[150px] border-t border-[var(--color-line)] md:col-span-4 md:border-t-0 md:border-l">
            <ClinicalImage
              src={CLINICAL_IMAGES.elderly}
              alt="Bright calm morning table with reading glasses, water glass, and fresh white flowers"
              lowBandwidth={lowBandwidthMode}
              fallbackIcon={<Users className="h-7 w-7" />}
              fallbackLabel="Elderly Care"
              className="h-full w-full object-cover md:absolute md:inset-0"
            />
          </div>
        </div>
      </div>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Today's Medicines & Upcoming Doctor Visits */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hairline-card space-y-4 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Today&apos;s Medicines</h2>
            <button
              type="button"
              onClick={() => setRoute('pharmacy')}
              className="text-sm font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              Add / Edit
            </button>
          </div>
          {activeMeds.length === 0 ? (
            <EmptyState
              icon={<Check className="h-5 w-5" />}
              title="No daily medicines added"
              description="Ask a family member or use Medicine & Pharmacy to add your daily prescription list."
              actionLabel="Go to Pharmacy"
              onAction={() => setRoute('pharmacy')}
            />
          ) : (
            <ul className="space-y-3">
              {activeMeds.map((m) => {
                const taken = m.lastTakenDate === today;
                return (
                  <li
                    key={m.id}
                    className="flex flex-col gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-display text-base font-semibold text-[var(--color-ink)]">{m.name}</p>
                      <p className="text-sm text-[var(--color-ink-muted)]">
                        {m.dosage} · {m.schedule}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleMarkTaken(m.id)}
                      disabled={taken}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        taken
                          ? 'bg-[var(--color-status-ok-bg)] text-[var(--color-status-ok)]'
                          : 'bg-[var(--color-teal-primary)] text-white hover:bg-[var(--color-teal-hover)]'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{taken ? 'Taken today' : 'Mark as taken'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="hairline-card space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Doctor Appointments</h2>
          {upcomingAppts.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)]">No upcoming appointments saved yet.</p>
          ) : (
            <ul className="space-y-3">
              {upcomingAppts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-[var(--color-ink)]">{a.doctorName}</p>
                    <p className="text-sm text-[var(--color-ink-muted)]">{a.facilityName}</p>
                    <p className="text-sm font-medium text-[var(--color-teal-primary)] tabular-nums">
                      {a.date} {a.time ? `· ${a.time}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCompleteAppt(a.id)}
                    className="min-h-[44px] rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-sage-tint)] whitespace-nowrap shrink-0"
                  >
                    Mark done
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleSaveAppt} className="space-y-3 border-t border-[var(--color-line)] pt-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink)]">
              <Calendar className="h-4 w-4 text-[var(--color-teal-primary)]" aria-hidden="true" />
              <span>Add appointment reminder</span>
            </div>
            <input
              type="text"
              required
              maxLength={120}
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Doctor name"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              maxLength={160}
              value={facilityName}
              onChange={(e) => setFacilityName(e.target.value)}
              placeholder="Clinic or hospital"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2.5 text-sm"
              />
              <input
                type="time"
                value={apptTime}
                onChange={(e) => setApptTime(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingAppt}
              className="min-h-[44px] w-full rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              {savingAppt ? 'Saving...' : 'Save appointment'}
            </button>
          </form>
        </section>
      </div>

      {/* Daily Wellness Check-in & Contacts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hairline-card space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Daily Wellness Check-In</h2>
          <form onSubmit={handleSaveCheckin} className="space-y-4">
            <div className="space-y-2">
              <span className="text-sm font-medium text-[var(--color-ink)]">How are you feeling today?</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['good', 'okay', 'tired', 'unwell'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-colors ${
                      mood === m
                        ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                        : 'border-[var(--color-line)] bg-white text-[var(--color-ink-muted)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--color-ink)]">
                Energy level: <strong className="tabular-nums">{energyLevel}/5</strong>
              </span>
              <input
                type="range"
                min={1}
                max={5}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-[var(--color-teal-primary)]"
              />
            </label>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                <input
                  type="checkbox"
                  checked={hydrated}
                  onChange={(e) => setHydrated(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-teal-primary)]"
                />
                <span>Had enough water</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                <input
                  type="checkbox"
                  checked={mealsTaken}
                  onChange={(e) => setMealsTaken(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-teal-primary)]"
                />
                <span>Ate regular meals</span>
              </label>
            </div>

            <input
              type="text"
              maxLength={30}
              value={bloodPressure}
              onChange={(e) => setBloodPressure(e.target.value)}
              placeholder="Optional BP reading (e.g. 122/78)"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              maxLength={400}
              value={checkinNotes}
              onChange={(e) => setCheckinNotes(e.target.value)}
              placeholder="Optional note for family or doctor..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
            />

            <button
              type="submit"
              disabled={savingCheckin}
              className="min-h-[44px] w-full rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              {savingCheckin ? 'Saving...' : 'Save daily check-in'}
            </button>
          </form>

          {data.checkins.length > 0 && (
            <div className="border-t border-[var(--color-line)] pt-4">
              <p className="mb-2 text-xs font-medium text-[var(--color-ink-subtle)]">Recent check-ins</p>
              <ul className="divide-y divide-[var(--color-line)] text-sm">
                {data.checkins.slice(0, 4).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <span className="font-medium capitalize text-[var(--color-ink)]">{c.mood}</span>
                      <span className="text-[var(--color-ink-muted)]">
                        {' '}· Energy {c.energyLevel}/5{c.bloodPressure ? ` · BP ${c.bloodPressure}` : ''}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[var(--color-ink-subtle)] tabular-nums">{c.date}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="hairline-card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-[var(--color-teal-primary)]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
              Family, Caregiver & Emergency Contacts
            </h2>
          </div>

          {data.contacts.length === 0 ? (
            <EmptyState
              icon={<Phone className="h-5 w-5" />}
              title="No personal contacts saved"
              description="Add a trusted family member, caregiver, or family doctor below so their number is easy to reach."
            />
          ) : (
            <ul className="space-y-2.5">
              {data.contacts.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-3.5"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-[var(--color-ink)]">
                      {c.name}{' '}
                      <span className="font-sans text-xs font-normal capitalize text-[var(--color-ink-subtle)]">
                        · {c.category}{c.role ? ` (${c.role})` : ''}
                      </span>
                    </p>
                    <a
                      href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}
                      className="font-mono text-base font-medium text-[var(--color-teal-primary)] hover:underline tabular-nums"
                    >
                      {c.phone}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete('contacts', c.id)}
                    className="rounded-lg p-2 text-[var(--color-ink-subtle)] hover:text-[var(--color-status-alert)]"
                    aria-label={`Remove contact ${c.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleSaveContact} className="space-y-3 border-t border-[var(--color-line)] pt-4">
            <h3 className="text-sm font-semibold text-[var(--color-ink)]">Add contact</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                maxLength={100}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                required
                maxLength={30}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={contactCat}
                onChange={(e) => setContactCat(e.target.value as ContactItem['category'])}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2.5 text-sm"
              >
                <option value="caregiver">Family / Caregiver</option>
                <option value="emergency">Emergency contact</option>
                <option value="doctor">Doctor</option>
              </select>
              <input
                type="text"
                maxLength={80}
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                placeholder="Relationship (optional)"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingContact}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{savingContact ? 'Saving...' : 'Save contact'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
