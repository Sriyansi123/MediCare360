import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  Calendar,
  FileText,
  HeartPulse,
  MapPin,
  Pill,
  ScanLine,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CLINICAL_IMAGES,
  HEALTH_AWARENESS_ARTICLES,
  SERVICE_MODULES,
} from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import type { NavRoute } from '../../types/healthcare';
import { ClinicalImage, EmptyState, SignInNotice } from '../ui/SharedUI';

const MODULE_ICONS: Record<NavRoute, React.ComponentType<{ className?: string }>> = {
  dashboard: Activity,
  womens: HeartPulse,
  rural: MapPin,
  pharmacy: Pill,
  elderly: Users,
  ai: Bot,
  lab: ScanLine,
  symptoms: Activity,
  records: FileText,
  profile: Users,
};

export function DashboardView() {
  const { user, data, dataLoading, setRoute, signIn, lowBandwidthMode } = useApp();
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);

  const today = todayIso();
  const displayName = data.profile?.displayName || user?.displayName?.split(' ')[0] || '';
  const upcomingAppointments = data.appointments.filter((a) => a.status === 'upcoming' && a.date >= today);
  const activeMedicines = data.medicines.filter((m) => m.active);
  const recentReports = data.labReports.slice(0, 3);
  const recentSymptoms = data.symptoms.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Calm Clinical Welcome Banner */}
      <section className="hairline-card overflow-hidden">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--color-teal-primary)]">
                Smart Healthcare Platform
              </p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-3xl lg:text-4xl">
                {displayName ? `Welcome back, ${displayName}` : 'Calm, accessible care in one place'}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                Organize medicines, track symptoms, understand laboratory reports, explore women&apos;s and rural care resources, and ask general health questions whenever you need clear guidance.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRoute('lab')}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
              >
                <span>Scan Lab Report</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('ai')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-canvas)] whitespace-nowrap shrink-0"
              >
                <span>Ask Medical AI</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[200px] border-t border-[var(--color-line)] lg:col-span-5 lg:border-t-0 lg:border-l">
            <ClinicalImage
              src={CLINICAL_IMAGES.hero}
              alt="Calm modern healthcare lounge with white walls and sage green foliage"
              lowBandwidth={lowBandwidthMode}
              fallbackIcon={<HeartPulse className="h-8 w-8" />}
              fallbackLabel="MediCare360"
              className="h-full w-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Compact Personal Summary Row */}
      <section aria-label="Personal snapshot" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="hairline-card p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--color-ink-subtle)]">Saved lab reports</p>
          <p className="mt-2 font-display text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {dataLoading ? '—' : data.labReports.length}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Structured OCR analyses</p>
        </div>
        <div className="hairline-card p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--color-ink-subtle)]">Active medicines</p>
          <p className="mt-2 font-display text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {dataLoading ? '—' : activeMedicines.length}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Scheduled reminders</p>
        </div>
        <div className="hairline-card p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--color-ink-subtle)]">Upcoming visits</p>
          <p className="mt-2 font-display text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {dataLoading ? '—' : upcomingAppointments.length}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Doctor appointments</p>
        </div>
        <div className="hairline-card p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--color-ink-subtle)]">Symptom entries</p>
          <p className="mt-2 font-display text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {dataLoading ? '—' : data.symptoms.length}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Tracked observations</p>
        </div>
      </section>

      {/* Seven Main Healthcare Service Cards */}
      <section aria-labelledby="services-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="services-heading" className="font-display text-xl font-semibold text-[var(--color-ink)]">
              Healthcare Services
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Choose any module below to open its dedicated workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('records')}
            className="text-sm font-medium text-[var(--color-teal-primary)] hover:text-[var(--color-teal-hover)] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            View all health records
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SERVICE_MODULES.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            return (
              <article
                key={mod.id}
                className="hairline-card-hover flex h-full flex-col justify-between gap-5 p-5"
              >
                <div className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-sage-tint)] text-[var(--color-teal-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-[var(--color-ink-subtle)]">{mod.category}</p>
                    <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
                      {mod.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {mod.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setRoute(mod.id)}
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[var(--color-teal-primary)] transition-colors hover:text-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
                >
                  <span>Explore</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
          {/* Clean 8th tile completing the 4x2 grid linking straight to Personal Health Records */}
          <article className="flex h-full flex-col justify-between gap-5 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-5">
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[var(--color-teal-primary)]">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[var(--color-ink-subtle)]">Personal Vault</p>
                <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
                  My Health Records
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  Review saved reports, prescriptions, cycle logs, and visit history in one timeline.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRoute('records')}
              className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[var(--color-teal-primary)] transition-colors hover:text-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
            >
              <span>Open Records</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>

      {/* Personal Activity Grid (Real Data / Honest Empty States) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Reports */}
        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Recently Uploaded Reports
            </h2>
            <button
              type="button"
              onClick={() => setRoute('lab')}
              className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              Open scanner
            </button>
          </div>
          {recentReports.length === 0 ? (
            <EmptyState
              icon={<ScanLine className="h-5 w-5" />}
              title="No lab reports uploaded yet"
              description="Upload a PDF, JPG, or PNG report to extract test values, see reference ranges, and save summaries here."
              actionLabel="Scan first report"
              onAction={() => setRoute('lab')}
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {recentReports.map((rep) => {
                const flagged = rep.tests.filter((t) => t.status === 'high' || t.status === 'low').length;
                return (
                  <li key={rep.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--color-ink)]">{rep.reportTitle}</p>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {rep.reportDate || 'Date not listed'}
                        <span aria-hidden="true"> · </span>
                        {rep.tests.length} tests
                        {flagged > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-medium text-[var(--color-status-warn)]">
                              {flagged} outside range
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoute('lab')}
                      className="text-xs font-medium text-[var(--color-teal-primary)] whitespace-nowrap shrink-0"
                    >
                      View
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Medicine Reminders */}
        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Medicine Reminders
            </h2>
            <button
              type="button"
              onClick={() => setRoute('pharmacy')}
              className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              Manage schedule
            </button>
          </div>
          {activeMedicines.length === 0 ? (
            <EmptyState
              icon={<Pill className="h-5 w-5" />}
              title="No medicines scheduled"
              description="Add prescribed medicines from your pharmacy label to track daily timing and refill dates."
              actionLabel="Add medicine"
              onAction={() => setRoute('pharmacy')}
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {activeMedicines.slice(0, 4).map((m) => {
                const takenToday = m.lastTakenDate === today;
                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--color-ink)]">{m.name}</p>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {m.dosage} · {m.timeSlot.replace('_', ' ')}
                        {m.refillDate ? ` · Refill ${m.refillDate}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        takenToday ? 'text-[var(--color-status-ok)]' : 'text-[var(--color-status-warn)]'
                      }`}
                    >
                      {takenToday ? 'Taken today' : 'Pending'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Upcoming Appointments */}
        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Upcoming Appointments
            </h2>
            <button
              type="button"
              onClick={() => setRoute('elderly')}
              className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              Add visit
            </button>
          </div>
          {upcomingAppointments.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No upcoming appointments"
              description="Record clinic visits, check-ups, or follow-up dates so reminders appear here."
              actionLabel="Schedule reminder"
              onAction={() => setRoute('elderly')}
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {upcomingAppointments.slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--color-ink)]">{a.doctorName}</p>
                    <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                      {a.facilityName}
                      {a.specialty ? ` · ${a.specialty}` : ''}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[var(--color-ink-muted)] tabular-nums shrink-0">
                    <p className="font-medium text-[var(--color-ink)]">{a.date}</p>
                    {a.time && <p>{a.time}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Symptom Activity */}
        <div className="hairline-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Recent Symptom Activity
            </h2>
            <button
              type="button"
              onClick={() => setRoute('symptoms')}
              className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              Open tracker
            </button>
          </div>
          {recentSymptoms.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No symptom logs recorded"
              description="Track how symptoms evolve over days with duration, severity, and chart trends."
              actionLabel="Log symptoms"
              onAction={() => setRoute('symptoms')}
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {recentSymptoms.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--color-ink)]">
                      {s.symptoms.join(', ')}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                      {s.date} · {s.duration}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[var(--color-teal-primary)] tabular-nums whitespace-nowrap shrink-0">
                    Severity {s.severity}/10
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Health Awareness & Educational Updates */}
      <section aria-labelledby="awareness-heading" className="space-y-4">
        <div>
          <h2 id="awareness-heading" className="font-display text-xl font-semibold text-[var(--color-ink)]">
            Health Awareness & Education
          </h2>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Plain-language preventive reading curated for everyday families.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HEALTH_AWARENESS_ARTICLES.map((article) => {
            const isOpen = expandedArticle === article.id;
            return (
              <article key={article.id} className="hairline-card flex h-full flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <p className="text-xs text-[var(--color-ink-subtle)]">
                    {article.topic}
                    <span aria-hidden="true"> · </span>
                    {article.readTime}
                  </p>
                  <h3 className="font-display text-base font-semibold leading-snug text-[var(--color-ink)]">
                    {article.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">{article.summary}</p>
                  {isOpen && (
                    <ul className="mt-3 space-y-2 border-t border-[var(--color-line)] pt-3 text-sm text-[var(--color-ink)]">
                      {article.points.map((pt, i) => (
                        <li key={i} className="leading-relaxed">
                          • {pt}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedArticle(isOpen ? null : article.id)}
                  className="w-fit text-sm font-medium text-[var(--color-teal-primary)] hover:text-[var(--color-teal-hover)]"
                >
                  {isOpen ? 'Show less' : 'Read key points'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
