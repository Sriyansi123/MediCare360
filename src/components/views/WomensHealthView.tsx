import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, HeartPulse, Lock, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLINICAL_IMAGES, WOMENS_HEALTH_GUIDES } from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import { addCycleEntry, addPrivateNote, removeUserDoc } from '../../lib/healthDb';
import type { CycleEntry } from '../../types/healthcare';
import { ClinicalImage, DisclaimerNote, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

type TabId = 'tracker' | 'education' | 'notes';

export function WomensHealthView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn, lowBandwidthMode } = useApp();
  const [tab, setTab] = useState<TabId>('tracker');
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedGuide, setSelectedGuide] = useState(WOMENS_HEALTH_GUIDES[0].id);

  // Cycle form
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState('');
  const [flow, setFlow] = useState<CycleEntry['flow']>('medium');
  const [mood, setMood] = useState('');
  const [notes, setNotes] = useState('');
  const [savingCycle, setSavingCycle] = useState(false);

  // Private note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteDate, setNoteDate] = useState(todayIso());
  const [savingNote, setSavingNote] = useState(false);

  const womensNotes = useMemo(
    () => data.notes.filter((n) => n.category === 'womens_health'),
    [data.notes],
  );

  // Compute average cycle length strictly from real user entries
  const avgCycleDays = useMemo(() => {
    const sorted = [...data.cycles].sort((a, b) => a.startDate.localeCompare(b.startDate));
    if (sorted.length < 2) return null;
    let total = 0;
    let count = 0;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].startDate + 'T00:00:00').getTime();
      const curr = new Date(sorted[i].startDate + 'T00:00:00').getTime();
      const days = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (days >= 14 && days <= 90) {
        total += days;
        count += 1;
      }
    }
    return count > 0 ? Math.round(total / count) : null;
  }, [data.cycles]);

  // Period calendar grid days
  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const loggedDates = new Set<string>();
    data.cycles.forEach((entry) => {
      const s = new Date(entry.startDate + 'T00:00:00');
      const e = entry.endDate ? new Date(entry.endDate + 'T00:00:00') : s;
      const cur = new Date(s);
      let guard = 0;
      while (cur <= e && guard < 15) {
        const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
        loggedDates.add(iso);
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
    });

    const cells: { day: number | null; iso: string; isLogged: boolean; isToday: boolean }[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: null, iso: `empty-${i}`, isLogged: false, isToday: false });
    }
    const today = todayIso();
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, isLogged: loggedDates.has(iso), isToday: iso === today });
    }
    return cells;
  }, [monthCursor, data.cycles]);

  const handleCycleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('log menstrual cycle entries')) return;
    if (!startDate) {
      pushToast('error', 'Please choose a cycle start date.');
      return;
    }
    if (endDate && endDate < startDate) {
      pushToast('error', 'End date cannot be earlier than start date.');
      return;
    }
    setSavingCycle(true);
    try {
      await addCycleEntry(user!.uid, { startDate, endDate, flow, mood, notes });
      setEndDate('');
      setMood('');
      setNotes('');
      await refreshData();
      pushToast('success', 'Cycle entry saved privately.');
    } catch {
      pushToast('error', 'Could not save cycle entry. Please try again.');
    } finally {
      setSavingCycle(false);
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save private health notes')) return;
    if (!noteTitle.trim() || !noteBody.trim()) {
      pushToast('error', 'Please enter both a title and note.');
      return;
    }
    setSavingNote(true);
    try {
      await addPrivateNote(user!.uid, {
        category: 'womens_health',
        title: noteTitle,
        body: noteBody,
        date: noteDate,
      });
      setNoteTitle('');
      setNoteBody('');
      await refreshData();
      pushToast('success', 'Private note saved.');
    } catch {
      pushToast('error', 'Could not save your note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async (collectionName: string, id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, collectionName, id);
      await refreshData();
      pushToast('info', 'Entry removed.');
    } catch {
      pushToast('error', 'Could not delete entry.');
    }
  };

  const monthLabel = monthCursor.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const activeGuide = WOMENS_HEALTH_GUIDES.find((g) => g.id === selectedGuide) || WOMENS_HEALTH_GUIDES[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 1 · Women's Healthcare"
        title="Women's Wellness & Cycle Care"
        description="Track menstrual cycles, view educational guides on reproductive health, pregnancy wellness, and PCOS/PCOD, and keep private personal health notes."
      />

      {/* Feature Header Card */}
      <div className="hairline-card overflow-hidden">
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-8">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--color-teal-primary)]">Private & owner-only</p>
              <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                Your cycle calendar and personal wellness records
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                Cycle logs and private notes are visible only to your signed-in account. Average cycle estimates appear automatically once you log at least two cycles.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 border-t border-[var(--color-line)] pt-4 text-sm">
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)]">Logged cycles</p>
                <p className="font-display text-lg font-semibold text-[var(--color-ink)] tabular-nums">
                  {data.cycles.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)]">Average cycle</p>
                <p className="font-display text-lg font-semibold text-[var(--color-ink)] tabular-nums">
                  {avgCycleDays ? `${avgCycleDays} days` : 'Needs 2+ logs'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)]">Private notes</p>
                <p className="font-display text-lg font-semibold text-[var(--color-ink)] tabular-nums">
                  {womensNotes.length}
                </p>
              </div>
            </div>
          </div>
          <div className="relative min-h-[160px] border-t border-[var(--color-line)] md:col-span-4 md:border-t-0 md:border-l">
            <ClinicalImage
              src={CLINICAL_IMAGES.womens}
              alt="Calm still life with chamomile tea, blank journal, and eucalyptus sprig"
              lowBandwidth={lowBandwidthMode}
              fallbackIcon={<HeartPulse className="h-7 w-7" />}
              fallbackLabel="Women's Wellness"
              className="h-full w-full object-cover md:absolute md:inset-0"
            />
          </div>
        </div>
      </div>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--color-line)] bg-white p-1" role="tablist">
        {[
          { id: 'tracker' as const, label: 'Cycle Tracker & Calendar' },
          { id: 'education' as const, label: 'Health Guides & PCOS' },
          { id: 'notes' as const, label: 'Private Notes' },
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

      {tab === 'tracker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Period Calendar */}
          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">{monthLabel}</h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas)]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas)]"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[var(--color-ink-subtle)]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell) =>
                cell.day === null ? (
                  <div key={cell.iso} className="h-10" />
                ) : (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setStartDate(cell.iso)}
                    className={`flex h-10 items-center justify-center rounded-lg text-sm tabular-nums transition-colors ${
                      cell.isLogged
                        ? 'bg-[var(--color-teal-primary)] font-semibold text-white'
                        : cell.isToday
                          ? 'border border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)] font-semibold text-[var(--color-teal-primary)]'
                          : 'border border-transparent bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)]'
                    }`}
                    aria-label={`${cell.iso}${cell.isLogged ? ', logged cycle day' : ''}`}
                  >
                    {cell.day}
                  </button>
                ),
              )}
            </div>

            <p className="text-xs text-[var(--color-ink-muted)]">
              Shaded teal dates mark logged cycle days. Click any date to select it as your start date in the form.
            </p>
          </div>

          {/* Log Entry Form */}
          <form onSubmit={handleCycleSubmit} className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-5">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Log Cycle Entry</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Start date</span>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">End date (optional)</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Flow intensity</span>
              <select
                value={flow}
                onChange={(e) => setFlow(e.target.value as CycleEntry['flow'])}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              >
                <option value="spotting">Spotting</option>
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="heavy">Heavy</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Mood / physical note (optional)</span>
              <input
                type="text"
                maxLength={80}
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="e.g. mild cramps, steady energy"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Notes (optional)</span>
              <textarea
                rows={3}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Private details to remember for your next check-up..."
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>

            <button
              type="submit"
              disabled={savingCycle}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{savingCycle ? 'Saving...' : 'Save cycle entry'}</span>
            </button>
          </form>

          {/* Cycle History */}
          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-12">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Cycle History</h3>
            {data.cycles.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No cycle entries yet"
                description="Log your first start date above to populate the calendar and start building your private history."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-xs font-medium text-[var(--color-ink-subtle)]">
                      <th className="py-2 pr-4">Start date</th>
                      <th className="py-2 pr-4">End date</th>
                      <th className="py-2 pr-4">Flow</th>
                      <th className="py-2 pr-4">Mood / Notes</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]">
                    {data.cycles.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[var(--color-canvas)]">
                        <td className="py-3 pr-4 font-mono text-xs tabular-nums">{entry.startDate}</td>
                        <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[var(--color-ink-muted)]">
                          {entry.endDate || '—'}
                        </td>
                        <td className="py-3 pr-4 capitalize">{entry.flow}</td>
                        <td className="py-3 pr-4 text-[var(--color-ink-muted)]">
                          {[entry.mood, entry.notes].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDelete('cycles', entry.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-status-alert)] hover:underline"
                            aria-label={`Delete cycle entry ${entry.startDate}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'education' && (
        <div className="space-y-4">
          <DisclaimerNote>
            These educational guides provide general wellness information for reproductive health, pregnancy care, and PCOS/PCOD awareness. Please consult a gynecologist or healthcare professional for personal evaluation or diagnosis.
          </DisclaimerNote>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              {WOMENS_HEALTH_GUIDES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGuide(g.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    activeGuide.id === g.id
                      ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)]'
                      : 'border-[var(--color-line)] bg-white hover:border-[var(--color-line-strong)]'
                  }`}
                >
                  <p className="font-display text-sm font-semibold text-[var(--color-ink)]">{g.title}</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{g.subtitle}</p>
                </button>
              ))}
            </div>

            <article className="hairline-card space-y-5 p-6 lg:col-span-8">
              <div>
                <h3 className="font-display text-xl font-semibold text-[var(--color-ink)]">
                  {activeGuide.title}
                </h3>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{activeGuide.subtitle}</p>
              </div>
              <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink)]">
                {activeGuide.body.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4">
                <h4 className="font-display text-sm font-semibold text-[var(--color-ink)]">
                  When to consult a healthcare professional
                </h4>
                <ul className="mt-2 space-y-1.5 text-sm text-[var(--color-ink-muted)]">
                  {activeGuide.whenToConsult.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            </article>
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleNoteSubmit} className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[var(--color-teal-primary)]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
                Add Private Health Note
              </h3>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Title</span>
              <input
                type="text"
                required
                maxLength={140}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="e.g. Questions for next check-up"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Date</span>
              <input
                type="date"
                required
                value={noteDate}
                onChange={(e) => setNoteDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Note</span>
              <textarea
                rows={4}
                required
                maxLength={2000}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Record symptoms, screening dates, or questions privately..."
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm text-[var(--color-ink)]"
              />
            </label>
            <button
              type="submit"
              disabled={savingNote}
              className="w-full rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] disabled:opacity-60"
            >
              {savingNote ? 'Saving...' : 'Save private note'}
            </button>
          </form>

          <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-7">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Saved Private Notes</h3>
            {womensNotes.length === 0 ? (
              <EmptyState
                icon={<Lock className="h-5 w-5" />}
                title="No private notes saved"
                description="Keep personal reproductive wellness notes, screening reminders, and doctor questions here securely."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {womensNotes.map((n) => (
                  <li key={n.id} className="space-y-1.5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--color-ink)]">{n.title}</p>
                        <p className="text-xs text-[var(--color-ink-subtle)] tabular-nums">{n.date}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDelete('notes', n.id)}
                        className="text-xs font-medium text-[var(--color-status-alert)] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {n.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
