import { ShieldCheck } from 'lucide-react';
import { Button, Modal } from '../ui';

export interface AdminAccessHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Explains Google Workspace @smackgym.co.uk staff allowlist and onboarding steps.
 */
export function AdminAccessHelpModal({
  isOpen,
  onClose,
}: AdminAccessHelpModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Request SMACKGYM staff access"
      description="This console is restricted to active internal operations and founding team members."
      maxWidthClassName="max-w-md"
      footer={
        <Button type="button" variant="primary" onClick={onClose}>
          Got it
        </Button>
      }
    >
      <div className="space-y-4 text-sm leading-relaxed text-muted">
        <div className="flex items-start gap-3 rounded-xl border border-line bg-[#141818] p-4">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-live"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-primary-soft">
              Google Workspace SSO (@smackgym.co.uk)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Only verified corporate Google Workspace emails explicitly
              provisioned with an active staff profile can authenticate.
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-subtle">
          Need an ops or invite-management seat? Contact the SMACKGYM London HQ
          administrator or operations lead at{' '}
          <span className="font-medium text-primary-soft">
            ops@smackgym.co.uk
          </span>{' '}
          to activate your work email and assigned role (`ops_admin` or
          `super_admin`).
        </p>
      </div>
    </Modal>
  );
}
