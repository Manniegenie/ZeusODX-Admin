import { useEffect, useState } from 'react';
import { TwoFAModal } from '@/components/TwoFAModal';
import { cancelTwoFACode, onTwoFARequest, resolveTwoFACode } from '@/core/services/twoFAPrompt';

// Shows the 2FA prompt whenever the server asks for a step-up code
// (see src/core/services/axios.ts). Mounted once in App.
export function TwoFAPromptHost() {
  const [open, setOpen] = useState(false);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => onTwoFARequest(() => {
    setRequestId((n) => n + 1);
    setOpen(true);
  }), []);

  return (
    <TwoFAModal
      key={requestId}
      open={open}
      title="Confirm with 2FA"
      description="Changes need a code from your authenticator app. It stays unlocked for 10 minutes."
      onClose={() => { setOpen(false); cancelTwoFACode(); }}
      onConfirm={(code) => { setOpen(false); resolveTwoFACode(code); }}
    />
  );
}
