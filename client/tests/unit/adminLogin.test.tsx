import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../src/app/AppRouter';
import { WaitlistFlowProvider } from '../../src/app/WaitlistFlowContext';
import * as adminSubscribersApi from '../../src/services/api/adminSubscribersApi';
import * as authApi from '../../src/services/api/authApi';
import { ApiError } from '../../src/services/api/httpClient';
import type { AdminProfile } from '../../src/types/admin';

const MOCK_ADMIN: AdminProfile = {
  id: '675f1a2b3c4d5e6f7a8b9c0d',
  email: 'maya@smackgym.co.uk',
  fullName: 'Maya Ops',
  initials: 'MO',
  role: 'super_admin',
};

function renderAdminLoginAt(entry = '/admin/login') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <WaitlistFlowProvider>
        <AppRouter />
      </WaitlistFlowProvider>
    </MemoryRouter>,
  );
}

describe('AdminLoginPage (/admin/login · P04A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates fields, toggles password & keepMeSignedIn, handles auth errors, and navigates on login', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockRejectedValueOnce(
      new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'),
    );
    const loginSpy = vi
      .spyOn(authApi, 'loginAdmin')
      .mockRejectedValueOnce(
        new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'),
      )
      .mockRejectedValueOnce(
        new ApiError(403, 'ACCOUNT_DISABLED', 'Staff account is disabled'),
      )
      .mockRejectedValueOnce(
        new ApiError(429, 'RATE_LIMITED', 'Too many sign-in attempts'),
      )
      .mockResolvedValueOnce(MOCK_ADMIN);

    const user = userEvent.setup();
    renderAdminLoginAt('/admin/login');

    expect(
      await screen.findByRole('heading', { name: 'Admin sign in' }, { timeout: 4000 }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Back to waitlist/i })).toHaveAttribute(
      'href',
      '/',
    );
    expect(
      screen.getByRole('link', { name: /Continue with Google Workspace/i }),
    ).toHaveAttribute('href', '/api/v1/auth/google');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      screen.getByText('Please enter a valid SMACKGYM work email.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();

    const emailInput = screen.getByLabelText('Work email');
    const passwordInput = screen.getByLabelText('Password');

    await user.type(emailInput, '  Maya@SmackGym.CO.UK  ');
    await user.type(passwordInput, 'SuperSecret123!');

    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput).toHaveAttribute('type', 'password');

    const keepSignedInSwitch = screen.getByRole('switch', {
      name: /Keep me signed in/i,
    });
    expect(keepSignedInSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(keepSignedInSwitch);
    expect(keepSignedInSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText('Staff account is disabled'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText('Too many sign-in attempts'),
    ).toBeInTheDocument();

    vi.spyOn(adminSubscribersApi, 'listSubscribers').mockResolvedValueOnce({
      metrics: {
        totalSignups: 0,
        todaySignups: 0,
        waitlistCount: 0,
        partnerCount: 0,
        invitedCount: 0,
      },
      tabCounts: { all: 0, waitlist: 0, partners: 0, invited: 0 },
      pagination: { page: 1, limit: 7, total: 0, totalPages: 1 },
      rows: [],
    });

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(loginSpy).toHaveBeenLastCalledWith({
      email: 'maya@smackgym.co.uk',
      password: 'SuperSecret123!',
      keepMeSignedIn: false,
    });

    expect(
      await screen.findByRole(
        'heading',
        {
          name: 'Subscribers',
        },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });

  it('displays and dismisses Google Workspace ?error=unauthorized banner', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockRejectedValueOnce(
      new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'),
    );

    const user = userEvent.setup();
    renderAdminLoginAt('/admin/login?error=unauthorized');

    const banner = await screen.findByText(
      /Google Workspace access was declined/i,
    );
    expect(banner).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Dismiss notification' }),
    );
    expect(
      screen.queryByText(/Google Workspace access was declined/i),
    ).not.toBeInTheDocument();
  });

  it('supports Forgot password? submission and Need admin access? modal', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockRejectedValueOnce(
      new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'),
    );
    const forgotSpy = vi
      .spyOn(authApi, 'forgotAdminPassword')
      .mockResolvedValueOnce({
        success: true,
        message:
          'If an active staff account exists for that email, reset instructions have been sent.',
      });

    const user = userEvent.setup();
    renderAdminLoginAt('/admin/login');

    await screen.findByRole('heading', { name: 'Admin sign in' });

    await user.type(
      screen.getByLabelText('Work email'),
      'Ops@SmackGym.co.uk',
    );
    await user.click(screen.getByRole('button', { name: 'Forgot password?' }));

    const resetDialog = screen.getByRole('dialog', {
      name: 'Reset staff password',
    });
    expect(within(resetDialog).getByLabelText('Work email')).toHaveValue(
      'Ops@SmackGym.co.uk',
    );

    await user.click(
      within(resetDialog).getByRole('button', { name: 'Send instructions' }),
    );
    expect(forgotSpy).toHaveBeenCalledWith('ops@smackgym.co.uk');
    expect(
      await within(resetDialog).findByText(
        /If an active staff account exists for that email, reset instructions have been sent\./i,
      ),
    ).toBeInTheDocument();

    await user.click(
      within(resetDialog).getByRole('button', { name: 'Close dialog' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Need admin access?' }),
    );
    expect(
      screen.getByRole('dialog', { name: 'Request SMACKGYM staff access' }),
    ).toBeInTheDocument();
  });
});
