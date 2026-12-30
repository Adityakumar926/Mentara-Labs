import { useState, useCallback } from 'react';
import AuthSurferShell from '@/components/auth/AuthSurferShell';
import OnboardingWizard from '@/components/auth/OnboardingWizard';

export default function OnboardingPage() {
  const [statusBadge, setStatusBadge] = useState('Step 1 of 4 · Choose Role');

  const handleStepChange = useCallback((badge) => {
    if (badge) setStatusBadge(badge);
  }, []);

  return (
    <AuthSurferShell statusBadge={statusBadge} maxWidth={488}>
      <OnboardingWizard onStepChange={handleStepChange} />
    </AuthSurferShell>
  );
}
