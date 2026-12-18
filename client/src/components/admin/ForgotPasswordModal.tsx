import { useState, type FormEvent } from 'react';
import { forgotAdminPassword } from '../../services/api/authApi';
import { isApiError } from '../../services/api/httpClient';
import { isValidEmail, normalizeEmail } from '../../utils/validation';
import { Button, InputField, Modal, ToastBanner } from '../ui';

export interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
}

/**
 * Staff password reset modal wired to POST /api/v1/auth/forgot-password.
 */
export function ForgotPasswordModal({
  isOpen,
  onClose,
  defaultEmail = '',
}: ForgotPasswordModalProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setFieldError(null);
    setFeedback(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    if (!isValidEmail(email)) {
      setFieldError('Please enter a valid work email.');
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await forgotAdminPassword(normalizeEmail(email));
      setFeedback({
        tone: 'success',
        message: response.message,
      });
    } catch (error) {
      if (isApiError(error)) {
        setFeedback({
          tone: error.status === 429 ? 'warning' : 'error',
          message:
            error.message ||
            'Unable to send reset instructions right now. Please try again.',
        });
      } else {
        setFeedback({
          tone: 'error',
          message: 'Network error while requesting password reset.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Reset staff password"
      description="Enter your SMACKGYM work email to receive password reset instructions."
      maxWidthClassName="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <InputField
          label="Work email"
          surface="admin"
          type="email"
          autoComplete="email"
          placeholder="ops@smackgym.com"
          value={email}
          error={fieldError ?? undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldError) {
              setFieldError(null);
            }
          }}
        />

        {feedback ? (
          <ToastBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Sending..."
          >
            Send instructions
          </Button>
        </div>
      </form>
    </Modal>
  );
}
