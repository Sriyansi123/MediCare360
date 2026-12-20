import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  ChevronRight,
  FolderHeart,
  HeartPulse,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Pill,
  ScanLine,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  HEALTH_AWARENESS_ARTICLES,
  RURAL_HEALTH_GUIDES,
  SERVICE_MODULES,
  WOMENS_HEALTH_GUIDES,
} from '../../data/referenceContent';
import { todayIso } from '../../lib/firebase';
import type { NavRoute } from '../../types/healthcare';

export const NAV_ITEMS: { id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'womens', label: "Women's Healthcare", icon: HeartPulse },
  { id: 'rural', label: 'Rural Healthcare', icon: MapPin },
  { id: 'pharmacy', label: 'Medicine & Pharmacy', icon: Pill },
  { id: 'elderly', label: 'Elderly Care', icon: Users },
  { id: 'ai', label: 'Medical AI', icon: Bot },
  { id: 'lab', label: 'Lab Report Scanner', icon: ScanLine },
  { id: 'symptoms', label: 'Symptom Tracker', icon: Activity },
  { id: 'records', label: 'My Health Records', icon: FolderHeart },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, setRoute, user, data, signIn, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remindersOpen, setRemindersOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === route) || NAV_ITEMS[0];
  const today = todayIso();

  const reminders = useMemo(() => {
    const items: { id: string; title: string; detail: string; target: NavRoute }[] = [];
    data.medicines
      .filter((m) => m.active && m.lastTakenDate !== today)
      .slice(0, 5)
      .forEach((m) => {
        items.push({
          id: `med-${m.id}`,
          title: `Medicine: ${m.name}`,
          detail: `${m.dosage} · ${m.timeSlot.replace('_', ' ')}`,
          target: 'pharmacy',
        });
      });

    data.medicines
      .filter((m) => m.active && m.refillDate)
      .forEach((m) => {
        const diffDays = Math.ceil(
          (new Date(m.refillDate + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) /
            (1000 * 60 * 60 * 24),
        );
        if (diffDays <= 7 && diffDays >= -2) {
          items.push({
            id: `refill-${m.id}`,
            title: `Refill soon: ${m.name}`,
            detail: diffDays < 0 ? `Overdue since ${m.refillDate}` : `Due ${m.refillDate}`,
            target: 'pharmacy',
          });
        }
      });

    data.appointments
      .filter((a) => a.status === 'upcoming' && a.date >= today)
      .slice(0, 4)
      .forEach((a) => {
        items.push({
          id: `appt-${a.id}`,
          title: `Appointment: ${a.doctorName}`,
          detail: `${a.date}${a.time ? ` · ${a.time}` : ''} · ${a.facilityName}`,
          target: 'records',
        });
      });

    return items;
  }, [data.medicines, data.appointments, today]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; title: string; subtitle: string; category: string; target: NavRoute }[] = [];

    SERVICE_MODULES.forEach((mod) => {
      if (mod.title.toLowerCase().includes(q) || mod.description.toLowerCase().includes(q)) {
        results.push({
          id: `mod-${mod.id}`,
          title: mod.title,
          subtitle: mod.description,
          category: 'Module',
          target: mod.id,
        });
      }
    });

    HEALTH_AWARENESS_ARTICLES.forEach((a) => {
      if (a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)) {
        results.push({
          id: `art-${a.id}`,
          title: a.title,
          subtitle: a.topic,
          category: 'Article',
          target: 'dashboard',
        });
      }
    });

    WOMENS_HEALTH_GUIDES.forEach((g) => {
      if (g.title.toLowerCase().includes(q) || g.subtitle.toLowerCase().includes(q)) {
        results.push({
          id: `wg-${g.id}`,
          title: g.title,
          subtitle: g.subtitle,
          category: "Women's Care",
          target: 'womens',
        });
      }
    });

    RURAL_HEALTH_GUIDES.forEach((g) => {
      if (g.title.toLowerCase().includes(q)) {
        results.push({
          id: `rg-${g.id}`,
          title: g.title,
          subtitle: 'Simple rural care guide',
          category: 'Rural Care',
          target: 'rural',
        });
      }
    });

    data.labReports.forEach((r) => {
      if (r.reportTitle.toLowerCase().includes(q) || (r.labName || '').toLowerCase().includes(q)) {
        results.push({
          id: `lab-${r.id}`,
          title: r.reportTitle,
          subtitle: `${r.reportDate || 'Saved report'} · ${r.tests.length} tests`,
          category: 'Lab Report',
          target: 'lab',
        });
      }
    });

    data.medicines.forEach((m) => {
      if (m.name.toLowerCase().includes(q)) {
        results.push({
          id: `med-${m.id}`,
          title: m.name,
          subtitle: `${m.dosage} · ${m.schedule}`,
          category: 'Medicine',
          target: 'pharmacy',
        });
      }
    });

    data.symptoms.forEach((s) => {
      if (s.symptoms.some((x) => x.toLowerCase().includes(q)) || (s.observations || '').toLowerCase().includes(q)) {
        results.push({
          id: `sym-${s.id}`,
          title: s.symptoms.join(', '),
          subtitle: `${s.date} · Severity ${s.severity}/10`,
          category: 'Symptom Log',
          target: 'symptoms',
        });
      }
    });

    data.savedFacilities.forEach((f) => {
      if (f.name.toLowerCase().includes(q) || (f.address || '').toLowerCase().includes(q)) {
        results.push({
          id: `fac-${f.id}`,
          title: f.name,
          subtitle: `${f.facilityType} · ${f.phone || f.address || 'Saved location'}`,
          category: 'Saved Facility',
          target: f.facilityType === 'pharmacy' ? 'pharmacy' : 'rural',
        });
      }
    });

    return results.slice(0, 12);
  }, [searchQuery, data]);

  const navigate = (next: NavRoute) => {
    setRoute(next);
    setMobileOpen(false);
    setSearchOpen(false);
    setRemindersOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = data.profile?.displayName || user?.displayName || 'Guest visitor';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[var(--color-line)] px-5">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0"
        >
          MediCare360
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas)] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = route === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                      : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-[var(--color-line)] p-4">
        {user ? (
          <div className="space-y-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--color-ink)]">{displayName}</p>
              <p className="truncate text-xs text-[var(--color-ink-subtle)]">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--color-line)] px-3 py-2 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Sign in with Google to save reports, reminders, and personal records securely.
            </p>
            <button
              type="button"
              onClick={() => void signIn()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--color-line)] lg:block lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#162a29]/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[var(--color-line)] shadow-lg">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--color-line)] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[var(--color-ink-subtle)] sm:inline">MediCare360</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-[var(--color-ink-subtle)] sm:inline" aria-hidden="true" />
              <span className="truncate font-display font-semibold text-[var(--color-ink)]">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] px-3 text-sm text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)] whitespace-nowrap shrink-0"
              aria-label="Search across modules"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Search</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setRemindersOpen((v) => !v)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-line)] bg-white text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
                aria-label="View reminders"
                aria-expanded={remindersOpen}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {reminders.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-teal-primary)] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {reminders.length}
                  </span>
                )}
              </button>

              {remindersOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--color-line)] bg-white p-3 shadow-md">
                  <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-2">
                    <span className="font-display text-sm font-semibold text-[var(--color-ink)]">Reminders</span>
                    <button
                      type="button"
                      onClick={() => setRemindersOpen(false)}
                      className="text-xs text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
                    >
                      Close
                    </button>
                  </div>
                  {reminders.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--color-ink-muted)]">
                      {user
                        ? 'No pending medicine or appointment reminders.'
                        : 'Sign in to track daily medicine and appointment reminders.'}
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-72 divide-y divide-[var(--color-line)] overflow-y-auto">
                      {reminders.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => navigate(r.target)}
                            className="w-full py-2.5 text-left hover:bg-[var(--color-canvas)]"
                          >
                            <p className="text-sm font-medium text-[var(--color-ink)]">{r.title}</p>
                            <p className="text-xs text-[var(--color-ink-muted)]">{r.detail}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--color-line)] bg-white px-3 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-line-strong)] whitespace-nowrap shrink-0"
              >
                <span className="max-w-[120px] truncate">{displayName.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signIn()}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
              >
                <span>Sign in</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-[var(--color-line)] bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 text-xs text-[var(--color-ink-subtle)] sm:flex-row sm:items-center sm:justify-between">
            <span>MediCare360 · Educational health information & personal record management</span>
            <span>Not a substitute for professional medical diagnosis or emergency care</span>
          </div>
        </footer>
      </div>

      {/* Global Search Dialog */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#162a29]/30 p-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Search MediCare360"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[var(--color-line)] bg-white shadow-lg">
            <div className="flex items-center gap-3 border-b border-[var(--color-line)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--color-ink-subtle)]" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules, guides, lab reports, medicines, symptoms..."
                className="w-full bg-transparent text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-md p-1 text-[var(--color-ink-subtle)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <div className="space-y-2 p-2">
                  <p className="text-xs font-medium text-[var(--color-ink-subtle)]">Quick jump</p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {SERVICE_MODULES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => navigate(m.id)}
                        className="rounded-lg border border-[var(--color-line)] px-3 py-2 text-left text-sm text-[var(--color-ink)] hover:bg-[var(--color-canvas)]"
                      >
                        {m.title}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--color-ink-muted)]">
                  No matches found for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)]">
                  {searchResults.map((res) => (
                    <li key={res.id}>
                      <button
                        type="button"
                        onClick={() => navigate(res.target)}
                        className="flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--color-canvas)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--color-ink)]">{res.title}</p>
                          <p className="truncate text-xs text-[var(--color-ink-muted)]">{res.subtitle}</p>
                        </div>
                        <span className="shrink-0 text-xs text-[var(--color-ink-subtle)]">{res.category}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
