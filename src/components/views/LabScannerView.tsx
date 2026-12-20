import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { FileUp, Save, ScanLine, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { addLabReport, removeUserDoc } from '../../lib/healthDb';
import type { LabReport, LabTestResult } from '../../types/healthcare';
import { DisclaimerNote, EmptyState, SectionHeader, SignInNotice } from '../ui/SharedUI';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

interface ScannedResult {
  fileName: string;
  reportTitle: string;
  labName: string;
  reportDate: string;
  rawTextExcerpt: string;
  summary: string;
  tests: LabTestResult[];
  glossary: { term: string; simpleExplanation: string }[];
  doctorQuestions: string[];
}

function StatusLabel({ status }: { status: LabTestResult['status'] }) {
  if (status === 'high') {
    return (
      <span className="inline-flex items-center rounded-md bg-[var(--color-status-alert-bg)] px-2 py-0.5 text-xs font-medium text-[var(--color-status-alert)] whitespace-nowrap">
        High
      </span>
    );
  }
  if (status === 'low') {
    return (
      <span className="inline-flex items-center rounded-md bg-[var(--color-status-warn-bg)] px-2 py-0.5 text-xs font-medium text-[var(--color-status-warn)] whitespace-nowrap">
        Low
      </span>
    );
  }
  if (status === 'normal') {
    return (
      <span className="inline-flex items-center rounded-md bg-[var(--color-status-ok-bg)] px-2 py-0.5 text-xs font-medium text-[var(--color-status-ok)] whitespace-nowrap">
        Within range
      </span>
    );
  }
  return <span className="text-xs text-[var(--color-ink-subtle)]">Verify range</span>;
}

export function LabScannerView() {
  const { user, data, refreshData, pushToast, requireAuth, signIn } = useApp();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [activeScan, setActiveScan] = useState<ScannedResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [showRawText, setShowRawText] = useState(false);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);
  const [compareMetric, setCompareMetric] = useState<string>('');

  const handleFileChange = (file: File | null) => {
    setScanError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setScanError('Please upload a PDF, JPG, or PNG file.');
      setSelectedFile(null);
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setScanError('File size must be 8 MB or smaller.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleScan = async () => {
    if (!selectedFile) return;
    setScanning(true);
    setScanError(null);
    setActiveScan(null);
    setSelectedSavedId(null);

    try {
      const form = new FormData();
      form.append('file', selectedFile);
      const res = await fetch('/api/ai/lab-scan', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to analyze this lab report.');
      setActiveScan(json as ScannedResult);
      pushToast('success', 'Report extracted. Please verify every number against your original copy.');
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Report scanning failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleSaveReport = async () => {
    if (!activeScan) return;
    if (!requireAuth('save laboratory reports to your history')) return;
    setSaving(true);
    try {
      await addLabReport(user!.uid, {
        reportTitle: activeScan.reportTitle,
        labName: activeScan.labName,
        reportDate: activeScan.reportDate,
        fileName: activeScan.fileName,
        summary: activeScan.summary,
        rawTextExcerpt: activeScan.rawTextExcerpt,
        tests: activeScan.tests,
      });
      await refreshData();
      pushToast('success', 'Lab report saved to your account.');
    } catch {
      pushToast('error', 'Could not save report.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!user) return;
    try {
      await removeUserDoc(user.uid, 'labReports', id);
      if (selectedSavedId === id) setSelectedSavedId(null);
      await refreshData();
      pushToast('info', 'Report deleted.');
    } catch {
      pushToast('error', 'Could not delete report.');
    }
  };

  // Determine which numeric biomarkers appear across multiple saved reports
  const comparableMetrics = useMemo(() => {
    const counts = new Map<string, number>();
    data.labReports.forEach((rep) => {
      const seen = new Set<string>();
      rep.tests.forEach((t) => {
        if (typeof t.numericValue === 'number' && Number.isFinite(t.numericValue)) {
          const key = t.name.trim();
          if (!seen.has(key)) {
            seen.add(key);
            counts.set(key, (counts.get(key) || 0) + 1);
          }
        }
      });
    });
    return Array.from(counts.entries())
      .filter(([, count]) => count >= 2)
      .map(([name]) => name);
  }, [data.labReports]);

  const activeMetric = compareMetric && comparableMetrics.includes(compareMetric)
    ? compareMetric
    : comparableMetrics[0] || '';

  const comparisonChart = useMemo(() => {
    if (!activeMetric) return null;
    const points: { label: string; value: number; unit: string }[] = [];
    const sorted = [...data.labReports].sort((a, b) => (a.reportDate || '').localeCompare(b.reportDate || ''));
    sorted.forEach((rep, idx) => {
      const match = rep.tests.find(
        (t) => t.name.trim().toLowerCase() === activeMetric.toLowerCase() && typeof t.numericValue === 'number',
      );
      if (match && typeof match.numericValue === 'number') {
        points.push({
          label: rep.reportDate || `Report ${idx + 1}`,
          value: match.numericValue,
          unit: match.unit || '',
        });
      }
    });
    if (points.length < 2) return null;
    return {
      unit: points[0].unit,
      data: {
        labels: points.map((p) => p.label),
        datasets: [
          {
            label: `${activeMetric}${points[0].unit ? ` (${points[0].unit})` : ''}`,
            data: points.map((p) => p.value),
            borderColor: '#1a6c6a',
            backgroundColor: 'rgba(26, 108, 106, 0.12)',
            borderWidth: 2,
            pointRadius: 4,
            tension: 0.25,
          },
        ],
      },
    };
  }, [activeMetric, data.labReports]);

  const inspectedSaved: LabReport | null = selectedSavedId
    ? data.labReports.find((r) => r.id === selectedSavedId) || null
    : null;

  const displayReport = activeScan || inspectedSaved;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 6 · Lab Report Scanner"
        title="Laboratory Report OCR & Analysis"
        description="Upload a PDF, JPG, or PNG lab report to extract test names, measured values, units, and printed reference ranges with plain-language explanations."
      />

      <DisclaimerNote variant="urgent">
        <strong>Verification required:</strong> Automated OCR extraction and interpretation may contain errors or misread blurred text. Always verify values directly against your official laboratory report and discuss results with a qualified healthcare professional.
      </DisclaimerNote>

      {!user && <SignInNotice onSignIn={() => void signIn()} />}

      {/* Upload Dropzone Card */}
      <section className="hairline-card space-y-4 p-5 sm:p-6">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFileChange(e.dataTransfer.files?.[0] || null);
          }}
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-line-strong)] bg-[var(--color-canvas)] px-6 py-10 text-center"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-sage-tint)] text-[var(--color-teal-primary)]">
            <FileUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
            {selectedFile ? selectedFile.name : 'Upload PDF, JPG, or PNG lab report'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-[var(--color-ink-muted)]">
            Drag and drop here or browse from your device (max 8 MB). Only structured extracted test results are saved—raw images are never stored in the database.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer rounded-lg border border-[var(--color-line-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-sage-tint)]">
              Choose file
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              disabled={!selectedFile || scanning}
              onClick={() => void handleScan()}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-50"
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              <span>{scanning ? 'Extracting & analyzing...' : 'Analyze report'}</span>
            </button>
          </div>
        </div>
        {scanError && <DisclaimerNote variant="urgent">{scanError}</DisclaimerNote>}
      </section>

      {/* Extracted / Selected Report Details */}
      {displayReport && (
        <section className="hairline-card space-y-6 p-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-[var(--color-line)] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--color-ink)]">
                {displayReport.reportTitle}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-ink-subtle)]">
                {[displayReport.labName, displayReport.reportDate, displayReport.fileName].filter(Boolean).join(' · ') ||
                  'Uploaded laboratory report'}
              </p>
            </div>
            {activeScan && (
              <button
                type="button"
                onClick={() => void handleSaveReport()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save to My Records'}</span>
              </button>
            )}
          </div>

          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4">
            <h3 className="font-display text-sm font-semibold text-[var(--color-ink)]">Plain-Language Summary</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink)]">{displayReport.summary}</p>
          </div>

          {/* Results Table */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">Extracted Parameters</h3>
            {displayReport.tests.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-muted)]">
                No individual test rows were detected cleanly. Try uploading a sharper, full-page image or PDF.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-xs font-medium text-[var(--color-ink-subtle)]">
                      <th className="py-2 pr-4">Test name</th>
                      <th className="py-2 pr-4">Value</th>
                      <th className="py-2 pr-4">Unit</th>
                      <th className="py-2 pr-4">Lab ref. range</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Simple explanation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]">
                    {displayReport.tests.map((t, idx) => (
                      <tr key={idx} className="align-top hover:bg-[var(--color-canvas)]">
                        <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{t.name}</td>
                        <td className="py-3 pr-4 font-mono text-xs font-medium tabular-nums text-[var(--color-ink)]">
                          {t.value || '—'}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-[var(--color-ink-muted)]">{t.unit || '—'}</td>
                        <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[var(--color-ink-muted)]">
                          {t.refRange || 'Not stated'}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusLabel status={t.status} />
                        </td>
                        <td className="py-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                          {t.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Glossary & Questions (on fresh scan) */}
          {activeScan && (activeScan.glossary.length > 0 || activeScan.doctorQuestions.length > 0) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeScan.glossary.length > 0 && (
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4">
                  <h4 className="font-display text-sm font-semibold text-[var(--color-ink)]">Medical Terms Explained</h4>
                  <dl className="mt-2 space-y-2 text-sm">
                    {activeScan.glossary.map((g, i) => (
                      <div key={i}>
                        <dt className="font-medium text-[var(--color-ink)]">{g.term}</dt>
                        <dd className="text-xs text-[var(--color-ink-muted)]">{g.simpleExplanation}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {activeScan.doctorQuestions.length > 0 && (
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4">
                  <h4 className="font-display text-sm font-semibold text-[var(--color-ink)]">
                    Questions to Ask Your Doctor
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-[var(--color-ink-muted)]">
                    {activeScan.doctorQuestions.map((q, i) => (
                      <li key={i}>• {q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {displayReport.rawTextExcerpt && (
            <div>
              <button
                type="button"
                onClick={() => setShowRawText((v) => !v)}
                className="text-xs font-medium text-[var(--color-teal-primary)] hover:underline"
              >
                {showRawText ? 'Hide raw OCR text excerpt' : 'Show raw OCR text excerpt'}
              </button>
              {showRawText && (
                <pre className="mt-2 max-h-60 overflow-auto rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] p-3 font-mono text-xs whitespace-pre-wrap text-[var(--color-ink-muted)]">
                  {displayReport.rawTextExcerpt}
                </pre>
              )}
            </div>
          )}
        </section>
      )}

      {/* Saved Reports & Historical Comparison Chart */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-6">
          <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">Previously Saved Reports</h2>
          {data.labReports.length === 0 ? (
            <EmptyState
              icon={<ScanLine className="h-5 w-5" />}
              title="No saved lab reports yet"
              description="After analyzing a report above, click Save to My Records to build your historical archive."
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {data.labReports.map((rep) => (
                <li key={rep.id} className="flex items-center justify-between gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScan(null);
                      setSelectedSavedId(rep.id);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-teal-primary)]">
                      {rep.reportTitle}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {rep.reportDate || 'No date'} · {rep.tests.length} parameters
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSaved(rep.id)}
                    className="rounded-lg p-1.5 text-[var(--color-ink-subtle)] hover:text-[var(--color-status-alert)]"
                    aria-label={`Delete ${rep.reportTitle}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="hairline-card space-y-4 p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Historical Trend Comparison
            </h2>
            {comparableMetrics.length > 0 && (
              <select
                value={activeMetric}
                onChange={(e) => setCompareMetric(e.target.value)}
                aria-label="Select test to compare"
                className="rounded-lg border border-[var(--color-line)] bg-white px-3 py-1.5 text-xs text-[var(--color-ink)]"
              >
                {comparableMetrics.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!comparisonChart ? (
            <EmptyState
              icon={<ScanLine className="h-5 w-5" />}
              title="Need 2+ reports with matching tests"
              description="Once you save two or more lab reports containing the same numeric biomarker (such as Hemoglobin or Fasting Glucose), a comparison chart appears automatically."
            />
          ) : (
            <div className="h-64 w-full">
              <Line
                data={comparisonChart.data}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: true, position: 'bottom' } },
                  scales: { y: { beginAtZero: false } },
                }}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
