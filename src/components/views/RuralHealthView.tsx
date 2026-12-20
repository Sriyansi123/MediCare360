import React, { useMemo, useState } from 'react';
import { Calendar, MapPin, Phone, Plus, Search, Trash2, WifiOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLINICAL_IMAGES, EMERGENCY_HELPLINES, RURAL_HEALTH_GUIDES } from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import { addAppointmentItem, addSavedFacility, removeUserDoc } from '../../lib/healthDb';
import { ClinicalImage, DisclaimerNote, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

export function RuralHealthView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn, lowBandwidthMode, setLocalLowBandwidth } = useApp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hospital' | 'clinic'>('all');

  // Facility form
  const [name, setName] = useState('');
  const [facilityType, setFacilityType] = useState<'hospital' | 'clinic'>('clinic');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [hours, setHours] = useState('');
  const [savingFac, setSavingFac] = useState(false);

  // Appointment form
  const [doctorName, setDoctorName] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [apptDate, setApptDate] = useState(todayIso());
  const [apptTime, setApptTime] = useState('');
  const [savingAppt, setSavingAppt] = useState(false);

  const facilities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.savedFacilities.filter((f) => {
      if (f.facilityType === 'pharmacy') return false;
      if (typeFilter !== 'all' && f.facilityType !== typeFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.address || '').toLowerCase().includes(q) ||
        (f.phone || '').toLowerCase().includes(q)
      );
    });
  }, [data.savedFacilities, search, typeFilter]);

  const handleAddFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save local hospitals and clinics')) return;
    if (!name.trim()) {
      pushToast('error', 'Please enter the clinic or hospital name.');
      return;
    }
    setSavingFac(true);
    try {
      await addSavedFacility(user!.uid, {
        name,
        facilityType,
        address,
        phone,
        hours,
        notes: '',
      });
      setName('');
      setAddress('');
      setPhone('');
      setHours('');
      await refreshData();
      pushToast('success', 'Healthcare centre saved to your directory.');
    } catch {
      pushToast('error', 'Could not save this facility.');
    } finally {
      setSavingFac(false);
    }
  };

  const handleAddAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save doctor appointment info')) return;
    if (!doctorName.trim() || !facilityName.trim()) {
      pushToast('error', 'Please provide both doctor name and health centre.');
      return;
    }
    setSavingAppt(true);
    try {
      await addAppointmentItem(user!.uid, {
        doctorName,
        specialty: 'Community / General',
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
      pushToast('success', 'Appointment reminder saved.');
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
      pushToast('info', 'Removed from your list.');
    } catch {
      pushToast('error', 'Could not remove item.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 2 · Rural Healthcare"
        title="Rural & Community Care Access"
        description="A calm, low-bandwidth workspace for saving nearby hospitals and primary health centres, reading simple prevention guides, and keeping emergency helplines close at hand."
        actions={
          <button
            type="button"
            onClick={() => setLocalLowBandwidth(!lowBandwidthMode)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              lowBandwidthMode
                ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                : 'border-[var(--color-line-strong)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-canvas)]'
            }`}
          >
            <WifiOff className="h-4 w-4" aria-hidden="true" />
            <span>{lowBandwidthMode ? 'Low-bandwidth: On' : 'Low-bandwidth mode'}</span>
          </button>
        }
      />

      {/* Community Header */}
      {!lowBandwidthMode && (
        <div className="hairline-card overflow-hidden">
          <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
            <div className="flex flex-col justify-center gap-2 p-5 sm:p-6 md:col-span-8">
              <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                Keep verified local centres ready offline or on slow connections
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                Toggle low-bandwidth mode anytime to hide decorative photographs and focus purely on fast, readable text directories and emergency numbers.
              </p>
            </div>
            <div className="relative min-h-[150px] border-t border-[var(--color-line)] md:col-span-4 md:border-t-0 md:border-l">
              <ClinicalImage
                src={CLINICAL_IMAGES.rural}
                alt="Welcoming community primary health clinic surrounded by green trees"
                className="h-full w-full object-cover md:absolute md:inset-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Emergency Helplines */}
      <section className="hairline-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-[var(--color-status-alert)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
            Emergency & Helpline Numbers
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {EMERGENCY_HELPLINES.map((h) => (
            <div
              key={h.label}
              className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-3.5"
            >
              <p className="text-xs text-[var(--color-ink-subtle)]">{h.label}</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[var(--color-ink)] tabular-nums">
                {h.number}
              </p>
              <p className="mt-1 text-xs leading-snug text-[var(--color-ink-muted)]">{h.note}</p>
            </div>
          ))}
        </div>
      </section>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Healthcare Centre Directory */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              My Local Hospitals & Clinics
            </h2>
            <div className="inline-flex rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] p-0.5">
              {(['all', 'hospital', 'clinic'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    typeFilter === t ? 'bg-white text-[var(--color-ink)] shadow-xs' : 'text-[var(--color-ink-muted)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved clinics or hospitals..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white py-2 pr-3 pl-9 text-sm text-[var(--color-ink)]"
            />
          </div>

          {facilities.length === 0 ? (
            <EmptyState
              icon={<MapPin className="h-5 w-5" />}
              title="No local health centres saved yet"
              description="Add verified hospitals, Primary Health Centres (PHCs), or community clinics near you so your family always has their address and phone number."
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {facilities.map((f) => (
                <li key={f.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="space-y-0.5">
                    <p className="font-display text-sm font-semibold text-[var(--color-ink)]">
                      {f.name}{' '}
                      <span className="font-sans text-xs font-normal capitalize text-[var(--color-ink-subtle)]">
                        · {f.facilityType}
                      </span>
                    </p>
                    {f.address && <p className="text-sm text-[var(--color-ink-muted)]">{f.address}</p>}
                    <p className="text-xs text-[var(--color-ink-subtle)] tabular-nums">
                      {[f.phone, f.hours].filter(Boolean).join(' · ') || 'No phone or hours added'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete('savedFacilities', f.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-status-alert)] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <DisclaimerNote>
            For your safety, MediCare360 does not fabricate clinic phone numbers or fake hospital listings. Add the exact verified numbers of your district hospital, PHC, or trusted family clinic using the form.
          </DisclaimerNote>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={handleAddFacility} className="hairline-card space-y-3 p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Add Hospital or Clinic
            </h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Centre name</span>
              <input
                type="text"
                required
                maxLength={140}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. District Primary Health Centre"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Type</span>
                <select
                  value={facilityType}
                  onChange={(e) => setFacilityType(e.target.value as 'hospital' | 'clinic')}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                >
                  <option value="clinic">Clinic / PHC</option>
                  <option value="hospital">Hospital</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Phone</span>
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional phone"
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Address / village landmark</span>
              <input
                type="text"
                maxLength={240}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Road, village, or town"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Opening hours</span>
              <input
                type="text"
                maxLength={80}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="e.g. Mon–Sat, 9 AM – 5 PM"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <button
              type="submit"
              disabled={savingFac}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{savingFac ? 'Saving...' : 'Save health centre'}</span>
            </button>
          </form>

          <form onSubmit={handleAddAppt} className="hairline-card space-y-3 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[var(--color-teal-primary)]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
                Clinic Visit Reminder
              </h3>
            </div>
            <input
              type="text"
              required
              maxLength={120}
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Doctor or health worker name"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <input
              type="text"
              required
              maxLength={160}
              value={facilityName}
              onChange={(e) => setFacilityName(e.target.value)}
              placeholder="Clinic or hospital name"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
              <input
                type="time"
                value={apptTime}
                onChange={(e) => setApptTime(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </div>
            <button
              type="submit"
              disabled={savingAppt}
              className="w-full rounded-lg border border-[var(--color-teal-primary)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-teal-primary)] hover:bg-[var(--color-teal-soft)] disabled:opacity-60"
            >
              {savingAppt ? 'Saving...' : 'Save visit reminder'}
            </button>
          </form>
        </div>
      </section>

      {/* Plain-Language Health Guides */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[var(--color-ink)]">
          Simple Health Awareness Guides
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {RURAL_HEALTH_GUIDES.map((guide) => (
            <article key={guide.id} className="hairline-card space-y-3 p-5">
              <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">{guide.title}</h3>
              <ul className="space-y-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {guide.bullets.map((b, idx) => (
                  <li key={idx}>• {b}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
