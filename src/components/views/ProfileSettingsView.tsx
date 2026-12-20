import React, { useEffect, useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { saveUserProfile } from '../../lib/healthDb';
import type { UserProfile } from '../../types/healthcare';
import { SectionHeader, SignInNotice } from '../ui/SharedUI';

export function ProfileSettingsView() {
  const {
    user,
    data,
    refreshData,
    pushToast,
    signIn,
    signOut,
    textScale,
    setLocalTextScale,
    lowBandwidthMode,
    setLocalLowBandwidth,
  } = useApp();

  const [displayName, setDisplayName] = useState('');
  const [ageGroup, setAgeGroup] = useState<NonNullable<UserProfile['ageGroup']>>('prefer_not_to_say');
  const [bloodGroup, setBloodGroup] = useState<NonNullable<UserProfile['bloodGroup']>>('');
  const [allergies, setAllergies] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data.profile) {
      setDisplayName(data.profile.displayName || user?.displayName || '');
      setAgeGroup(data.profile.ageGroup || 'prefer_not_to_say');
      setBloodGroup(data.profile.bloodGroup || '');
      setAllergies(data.profile.allergies || '');
      setEmergencyName(data.profile.emergencyName || '');
      setEmergencyPhone(data.profile.emergencyPhone || '');
    } else if (user) {
      setDisplayName(user.displayName || '');
    }
  }, [data.profile, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      pushToast('info', 'Please sign in with Google to save profile details.');
      return;
    }
    setSaving(true);
    try {
      await saveUserProfile(user.uid, Boolean(data.profile), {
        displayName: displayName.trim() || user.displayName || 'User',
        ageGroup,
        bloodGroup,
        allergies,
        emergencyName,
        emergencyPhone,
        textScale,
        lowBandwidthMode,
      });
      await refreshData();
      pushToast('success', 'Profile and accessibility preferences saved.');
    } catch {
      pushToast('error', 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Account & Accessibility"
        title="Profile & Settings"
        description="Manage your personal healthcare profile, emergency contact summary, accessible text sizing, and low-bandwidth display preferences."
      />

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-8">
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Personal Health Profile</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Display name</span>
              <input
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Age group</span>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as NonNullable<UserProfile['ageGroup']>)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="18-29">18–29</option>
                <option value="30-44">30–44</option>
                <option value="45-59">45–59</option>
                <option value="60+">60+</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Blood group</span>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as NonNullable<UserProfile['bloodGroup']>)}
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
              >
                <option value="">Not specified</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">Emergency contact name</span>
              <input
                type="text"
                maxLength={100}
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                placeholder="Family member or caregiver"
                className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">Emergency phone</span>
            <input
              type="tel"
              maxLength={30}
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="Direct phone number"
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm sm:max-w-xs"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">Known allergies</span>
            <textarea
              rows={3}
              maxLength={500}
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="List medicine, food, or environmental allergies to share with doctors..."
              className="w-full rounded-lg border border-[var(--color-line)] bg-white px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={saving || !user}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save profile'}</span>
          </button>
        </form>

        <div className="space-y-6 lg:col-span-4">
          <section className="hairline-card space-y-4 p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Display & Accessibility</h2>
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--color-ink-muted)]">Reading text size</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLocalTextScale('standard')}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    textScale === 'standard'
                      ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink-muted)]'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setLocalTextScale('large')}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    textScale === 'large'
                      ? 'border-[var(--color-teal-primary)] bg-[var(--color-teal-soft)] text-[var(--color-teal-primary)]'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink-muted)]'
                  }`}
                >
                  Larger text
                </button>
              </div>
              <p className="text-xs text-[var(--color-ink-subtle)]">
                The Elderly Care section always uses larger text automatically.
              </p>
            </div>

            <label className="flex items-start gap-3 border-t border-[var(--color-line)] pt-4">
              <input
                type="checkbox"
                checked={lowBandwidthMode}
                onChange={(e) => setLocalLowBandwidth(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--color-teal-primary)]"
              />
              <div>
                <p className="text-sm font-medium text-[var(--color-ink)]">Low-bandwidth mode</p>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Replaces decorative photographs with lightweight icons for faster loading on slower connections.
                </p>
              </div>
            </label>
          </section>

          <section className="hairline-card space-y-3 p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Account Session</h2>
            {user ? (
              <>
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Signed in as <strong className="text-[var(--color-ink)]">{user.email}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-canvas)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <p className="text-sm text-[var(--color-ink-muted)]">
                You are browsing in guest mode. Sign in with Google anytime to save and sync your personal health data privately.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
