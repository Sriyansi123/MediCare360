import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Activity, BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { COMMON_SYMPTOMS } from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import { addSymptomLog, removeUserDoc } from '../../lib/healthDb';
import { DisclaimerNote, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

interface SymptomGuidance {
  overview: string;
  possibleEducationalCauses: { topic: string; description: string }[];
  generalComfortSteps: string[];
  whenToSeeDoctor: string[];
  urgentWarningSigns: string[];
}

export function SymptomTrackerView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn } = useApp();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState('');
  const [duration, setDuration] = useState('1 day');
  const [severity, setSeverity] = useState(4);
  const [date, setDate] = useState(todayIso());
  const [observations, setObservations] = useState('');
  const [saving, setSaving] = useState(false);

  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidance, setGuidance] = useState<SymptomGuidance | null>(null);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);

  const filteredSymptoms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMMON_SYMPTOMS.filter((s) => s.toLowerCase().includes(q));
  }, [search]);

  const toggleSymptom = (sym: string) => {
    setSelected((prev) => {
      if (prev.includes(sym)) return prev.filter((s) => s !== sym);
      if (prev.length >= 15) {
        pushToast('info', 'You can log up to 15 symptoms per entry.');
        return prev;
      }
      return [...prev, sym];
    });
  };

  const addCustom = () => {
    const val = customSymptom.trim();
    if (!val) return;
    if (!selected.includes(val) && selected.length < 15) {
      setSelected((prev) => [...prev, val.slice(0, 80)]);
    }
    setCustomSymptom('');
  };

  const handleGetGuidance = async () => {
    if (selected.length === 0) {
      pushToast('error', 'Select at least one symptom first.');
      return;
    }
    setGuidanceLoading(true);
    setGuidanceError(null);
    try {
      const res = await fetch('/api/ai/symptom-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms: selected, duration, severity, observations }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load educational guidance.');
      setGuidance(json);
    } catch (err) {
      setGuidanceError(err instanceof Error ? err.message : 'Unable to fetch guidance.');
    } finally {
      setGuidanceLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('save symptom history')) return;
    if (selected.length === 0) {
      pushToast('error', 'Please select at least one symptom.');
      return;
    }
    setSaving(true);
    try {
      await addSymptomLog(user!.uid, {
        symptoms: selected,
        duration,
        severity,
        date,
        observations,
        guidanceSummary: guidance?.overview || '',
      });
      setSelected([]);
      setObservations('');
      setGuidance(null);
      await refreshData();
      pushToast('success', 'Symptom entry recorded.');
    } catch {
      pushToast('error', 'Could not save symptom entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, 'symptoms', id);
      await refreshData();
      pushToast('info', 'Symptom entry deleted.');
    } catch {
      pushToast('error', 'Could not delete entry.');
    }
  };

  const severityTrend = useMemo(() => {
    if (data.symptoms.length === 0) return null;
    const sorted = [...data.symptoms].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
    return {
      labels: sorted.map((s) => s.date),
      datasets: [
        {
          label: 'Severity (1–10)',
          data: sorted.map((s) => s.severity),
          borderColor: '#1a6c6a',
          backgroundColor: 'rgba(26, 108, 106, 0.14)',
          borderWidth: 2,
          pointRadius: 4,
          tension: 0.25,
        },
      ],
    };
  }, [data.symptoms]);

  const frequencyData = useMemo(() => {
    if (data.symptoms.length === 0) return null;
    const map = new Map<string, number>();
    data.symptoms.forEach((log) => {
      log.symptoms.forEach((sym) => {
        map.set(sym, (map.get(sym) || 0) + 1);
      });
    });
    const top = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return {
      labels: top.map(([name]) => name),
      datasets: [
        {
          label: 'Times logged',
          data: top.map(([, count]) => count),
          backgroundColor: 'rgba(26, 108, 106, 0.72)',
          borderRadius: 6,
        },
      ],
    };
  }, [data.symptoms]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 7 · Disease & Symptom Tracker"
        title="Symptom Tracking & Trend Charts"
        description="Log symptoms with duration and severity, track patterns over time with Chart.js visualizations, and review cautious educational information on when to consult a doctor."
      />

      <DisclaimerNote>
        Symptom logging and educational summaries are strictly informational and <strong>never constitute a confirmed disease diagnosis</strong>. Seek prompt care from a qualified doctor if symptoms worsen, persist, or worry you.
      </DisclaimerNote>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Logger Form */}
      <form onSubmit={handleSave} className="hairline-card space-y-5 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Log Symptoms</h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter symptom list..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white py-1.5 pr-3 pl-9 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {filteredSymptoms.map((sym) => {
            const active = selected.includes(sym);
            return (
              <button
                key={sym}
                type="button"
                onClick={() => toggleSymptom(sym)}
                aria-pressed={active}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-primary)] text-white'
                    : 'border-[var(--color-line)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)]'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            maxLength={80}
            value={customSymptom}
            onChange={(e) => setCustomSymptom(e.target.value)}
            placeholder="Add another symptom not listed above..."
            className="flex-1 rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={addCustom}
            className="rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-canvas)] whitespace-nowrap shrink-0"
          >
            Add symptom
          </button>
        </div>

        {selected.length > 0 && (
          <p className="text-xs text-[var(--color-ink-muted)]">
            Selected ({selected.length}): <strong className="text-[var(--color-ink)]">{selected.join(', ')}</strong>
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">Date</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">Duration</span>
            <input
              type="text"
              required
              maxLength={80}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 2 days, 6 hours"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">
              Severity: <strong className="tabular-nums text-[var(--color-ink)]">{severity}/10</strong>
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={severity}
              onChange={(e) => setSeverity(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--color-teal-primary)]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--color-ink-muted)]">Daily observations (optional)</span>
          <textarea
            rows={2}
            maxLength={600}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Triggers, temperature readings, rest/hydration notes..."
            className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving || selected.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save symptom log'}</span>
          </button>
          <button
            type="button"
            disabled={guidanceLoading || selected.length === 0}
            onClick={() => void handleGetGuidance()}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-teal-primary)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-teal-primary)] hover:bg-[var(--color-teal-soft)] disabled:opacity-50"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{guidanceLoading ? 'Loading info...' : 'View educational guidance'}</span>
          </button>
        </div>
      </form>

      {guidanceError && <DisclaimerNote variant="urgent">{guidanceError}</DisclaimerNote>}

      {guidance && (
        <section className="hairline-card space-y-4 p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-[var(--color-teal-primary)]">Educational overview · Not a diagnosis</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink)]">{guidance.overview}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4">
              <h3 className="font-display text-sm font-semibold text-[var(--color-ink)]">
                General Topics to Discuss With a Doctor
              </h3>
              <ul className="mt-2 space-y-2 text-sm text-[var(--color-ink-muted)]">
                {guidance.possibleEducationalCauses.map((c, idx) => (
                  <li key={idx}>
                    <strong className="text-[var(--color-ink)]">{c.topic}:</strong> {c.description}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4">
              <h3 className="font-display text-sm font-semibold text-[var(--color-ink)]">
                General Comfort & Care Steps
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[var(--color-ink-muted)]">
                {guidance.generalComfortSteps.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#d3e2ec] bg-[var(--color-sky-tint)] p-4 text-sm text-[#1f4d69]">
              <h4 className="font-display font-semibold">When to schedule a medical visit</h4>
              <ul className="mt-1.5 space-y-1">
                {guidance.whenToSeeDoctor.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#eccaca] bg-[var(--color-status-alert-bg)] p-4 text-sm text-[#6d2222]">
              <h4 className="font-display font-semibold">Urgent warning signs</h4>
              <ul className="mt-1.5 space-y-1">
                {guidance.urgentWarningSigns.map((u, idx) => (
                  <li key={idx}>• {u}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Severity Trend Over Time</h2>
          {!severityTrend ? (
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No chart data yet"
              description="Save symptom entries above to plot severity trends over time."
            />
          ) : (
            <div className="h-64 w-full">
              <Line
                data={severityTrend}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { min: 0, max: 10, ticks: { stepSize: 2 } } },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          )}
        </div>

        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Most Logged Symptoms</h2>
          {!frequencyData ? (
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No symptom frequency yet"
              description="Logged symptoms will appear ranked here to help you share patterns with your clinician."
            />
          ) : (
            <div className="h-64 w-full">
              <Bar
                data={frequencyData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Symptom History */}
      <section className="hairline-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Symptom History</h2>
        {data.symptoms.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)]">No symptom logs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-xs font-medium text-[var(--color-ink-subtle)]">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Symptoms</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">Severity</th>
                  <th className="py-2 pr-4">Observations</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {data.symptoms.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--color-canvas)]">
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums whitespace-nowrap">{s.date}</td>
                    <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{s.symptoms.join(', ')}</td>
                    <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{s.duration}</td>
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums">{s.severity}/10</td>
                    <td className="py-3 pr-4 text-xs text-[var(--color-ink-muted)]">{s.observations || '—'}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(s.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-status-alert)] hover:underline"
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
      </section>
    </div>
  );
}
