/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary, ToastStack } from './components/ui/SharedUI';
import { DashboardView } from './components/views/DashboardView';
import { ElderlyCareView } from './components/views/ElderlyCareView';
import { HealthRecordsView } from './components/views/HealthRecordsView';
import { LabScannerView } from './components/views/LabScannerView';
import { MedicalAiView } from './components/views/MedicalAiView';
import { PharmacyView } from './components/views/PharmacyView';
import { ProfileSettingsView } from './components/views/ProfileSettingsView';
import { RuralHealthView } from './components/views/RuralHealthView';
import { SymptomTrackerView } from './components/views/SymptomTrackerView';
import { WomensHealthView } from './components/views/WomensHealthView';

function MediCareWorkspace() {
  const { route, toasts, dismissToast } = useApp();

  const renderView = () => {
    switch (route) {
      case 'womens':
        return <WomensHealthView />;
      case 'rural':
        return <RuralHealthView />;
      case 'pharmacy':
        return <PharmacyView />;
      case 'elderly':
        return <ElderlyCareView />;
      case 'ai':
        return <MedicalAiView />;
      case 'lab':
        return <LabScannerView />;
      case 'symptoms':
        return <SymptomTrackerView />;
      case 'records':
        return <HealthRecordsView />;
      case 'profile':
        return <ProfileSettingsView />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>{renderView()}</AppShell>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MediCareWorkspace />
      </AppProvider>
    </ErrorBoundary>
  );
}
