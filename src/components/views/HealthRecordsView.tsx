import React, { useMemo, useState } from 'react';
import { Download, FolderHeart, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { removeUserDoc } from '../../lib/healthDb';
import type { NavRoute } from '../../types/healthcare';
import { EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

type RecordFilter = 'all' | 'labReports' | 'prescriptions' | 'symptoms' | 'appointments' | 'cycles' | 'notes';

interface UnifiedRecord {
  id: string;
  collection: Exclude<RecordFilter, 'all'>;
  label: string;
  title: string;
  date: string;
  detail: string;
  target: NavRoute;
}

export function HealthRecordsView() {
  const { user, data, refreshData, pushToast, signIn, setRoute } = useApp();
  const [filter, setFilter] = useState<RecordFilter>('all');
  const [search, setSearch] = useState('');

  const records = useMemo<UnifiedRecord[]>(() => {
    const list: UnifiedRecord[] = [];
    data.labReports.forEach((r) =>
      list.push({
        id: r.id,
        collection: 'labReports',
        label: 'Lab Report',
        title: r.reportTitle,
        date: r.reportDate || '',
        detail: `${r.tests.length} parameters${r.labName ? ` · ${r.labName}` : ''}`,
        target: 'lab',
      }),
    );
    data.prescriptions.forEach((p) =>
      list.push({
        id: p.id,
        collection: 'prescriptions',
        label: 'Prescription',
        title: p.title,
        date: p.issuedDate || '',
        detail: [p.doctorName, p.clinicName].filter(Boolean).join(' · ') || 'Archived prescription',
        target: 'pharmacy',
      }),
    );
    data.symptoms.forEach((s) =>
      list.push({
        id: s.id,
        collection: 'symptoms',
        label: 'Symptom Log',
        title: s.symptoms.join(', '),
        date: s.date,
        detail: `Severity ${s.severity}/10 · ${s.duration}`,
        target: 'symptoms',
      }),
    );
    data.appointments.forEach((a) =>
      list.push({
        id: a.id,
        collection: 'appointments',
        label: 'Appointment',
        title: `${a.doctorName} (${a.status})`,
        date: a.date,
        detail: `${a.facilityName}${a.time ? ` · ${a.time}` : ''}`,
        target: 'elderly',
      }),
    );
    data.cycles.forEach((c) =>
      list.push({
        id: c.id,
        collection: 'cycles',
        label: 'Cycle Entry',
        title: `Cycle log · ${c.flow} flow`,
        date: c.startDate,
        detail: c.notes || c.mood || 'Private cycle entry',
        target: 'womens',
      }),
    );
    data.notes.forEach((n) =>
      list.push({
        id: n.id,
        collection: 'notes',
        label: n.category === 'womens_health' ? "Women's Note" : 'Health Note',
        title: n.title,
        date: n.date,
        detail: n.body.slice(0, 120),
        target: 'womens',
      }),
    );

    const q = search.trim().toLowerCase();
    return list
      .filter((item) => {
        if (filter !== 'all' && item.collection !== filter) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.detail.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [data, filter, search]);

  const handleDelete = async (collection: string, id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, collection, id);
      await refreshData();
      pushToast('info', 'Record deleted.');
    } catch {
      pushToast('error', 'Could not delete record.');
    }
  };

  const handleExport = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile: data.profile,
        labReports: data.labReports,
        prescriptions: data.prescriptions,
        medicines: data.medicines,
        appointments: data.appointments,
        symptoms: data.symptoms,
        cycles: data.cycles,
        checkins: data.checkins,
        notes: data.notes,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicare360-records-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Your personal health summary was exported.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Personal Vault"
        title="My Health Records"
        description="Search, review, export, or remove any saved report, prescription, appointment, symptom entry, or private note from one chronological timeline."
        actions={
          user && records.length > 0 ? (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-canvas)] whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          ) : undefined
        }
      />

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      <div className="hairline-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-1">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'labReports' as const, label: 'Lab Reports' },
              { id: 'prescriptions' as const, label: 'Prescriptions' },
              { id: 'symptoms' as const, label: 'Symptoms' },
              { id: 'appointments' as const, label: 'Appointments' },
              { id: 'cycles' as const, label: 'Cycles' },
              { id: 'notes' as const, label: 'Notes' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === t.id ? 'bg-white text-[var(--color-teal-primary)] shadow-xs' : 'text-[var(--color-ink-muted)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your records..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white py-2 pr-3 pl-9 text-sm"
            />
          </div>
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={<FolderHeart className="h-5 w-5" />}
            title="No health records match yet"
            description="Records saved in Women's Healthcare, Pharmacy, Elderly Care, Lab Report Scanner, or Symptom Tracker will appear together here."
            actionLabel="Scan a lab report"
            onAction={() => setRoute('lab')}
          />
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {records.map((rec) => (
              <li key={`${rec.collection}-${rec.id}`} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-[var(--color-ink-subtle)]">
                    {rec.label}
                    {rec.date && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{rec.date}</span>
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRoute(rec.target)}
                    className="truncate text-left font-display text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-teal-primary)]"
                  >
                    {rec.title}
                  </button>
                  <p className="truncate text-xs text-[var(--color-ink-muted)]">{rec.detail}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRoute(rec.target)}
                    className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap"
                  >
                    Open module
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(rec.collection, rec.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-status-alert)] hover:underline whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
