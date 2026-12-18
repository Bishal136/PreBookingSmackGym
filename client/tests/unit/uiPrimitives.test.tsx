import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  InputField,
  Modal,
  PillChip,
  StatusDot,
  ToastBanner,
} from '../../src/components/ui';

describe('Button primitive', () => {
  it('renders primary CTA label and handles clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Get early access</Button>);
    const btn = screen.getByRole('button', { name: 'Get early access' });

    expect(btn).toBeEnabled();
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('disables interaction and shows loadingText when loading', () => {
    render(
      <Button loading loadingText="Submitting...">
        Get early access
      </Button>,
    );

    const btn = screen.getByRole('button', { name: 'Submitting...' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });
});

describe('InputField primitive', () => {
  it('connects label and sets aria-invalid with error alert message', () => {
    render(
      <InputField
        label="Work Email"
        placeholder="name@smackgym.com"
        error="Please enter a valid work email"
      />,
    );

    const input = screen.getByLabelText('Work Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Please enter a valid work email');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
  });

  it('renders optional rightSlot control alongside input', async () => {
    const user = userEvent.setup();
    const toggleSpy = vi.fn();

    render(
      <InputField
        label="Password"
        type="password"
        rightSlot={
          <button type="button" onClick={toggleSpy}>
            Show
          </button>
        }
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(toggleSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Modal primitive', () => {
  it('does not render when closed', () => {
    render(
      <Modal isOpen={false} onClose={vi.fn()} title="Send early access invite">
        <p>Body</p>
      </Modal>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on Escape key and backdrop click while ignoring interior clicks', () => {
    const onClose = vi.fn();

    render(
      <Modal
        isOpen
        onClose={onClose}
        title="Reset password"
        description="Enter your admin email"
      >
        <p>Modal content</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Reset password' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    fireEvent.click(screen.getByText('Modal content'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('PillChip, StatusDot and ToastBanner primitives', () => {
  it('exposes aria-pressed state on PillChip', () => {
    render(
      <PillChip variant="active-white" pressed>
        Android
      </PillChip>,
    );

    const chip = screen.getByRole('button', { name: 'Android' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders StatusDot label and dismissible ToastBanner', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <>
        <StatusDot tone="invited" label="Invited" />
        <ToastBanner
          tone="success"
          message="Invite sent to coach@warwick.ac.uk"
          onDismiss={onDismiss}
        />
      </>,
    );

    expect(screen.getByText('Invited')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Invite sent to coach@warwick.ac.uk',
    );

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
