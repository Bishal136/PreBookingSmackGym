import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../src/app/AppRouter';
import { GlobalErrorBoundary } from '../../src/app/GlobalErrorBoundary';
import { WaitlistFlowProvider } from '../../src/app/WaitlistFlowContext';
import { useWaitlistFlow } from '../../src/hooks/useWaitlistFlow';
import * as adminSubscribersApi from '../../src/services/api/adminSubscribersApi';
import * as authApi from '../../src/services/api/authApi';
import { ApiError } from '../../src/services/api/httpClient';
import type {
  AdminProfile,
  SubscribersDashboardData,
} from '../../src/types/admin';

const EMPTY_DASHBOARD: SubscribersDashboardData = {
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
};

const MOCK_ADMIN: AdminProfile = {
  id: '675f1a2b3c4d5e6f7a8b9c0d',
  email: 'ops@smackgym.com',
  fullName: 'Bishal Ops',
  initials: 'BO',
  role: 'super_admin',
};

function renderAppAt(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <WaitlistFlowProvider>
        <AppRouter />
      </WaitlistFlowProvider>
    </MemoryRouter>,
  );
}

describe('AppRouter and AdminAuthGuard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders landing route `/` without hitting admin auth endpoint', () => {
    const meSpy = vi.spyOn(authApi, 'getCurrentAdmin');

    renderAppAt(['/']);

    expect(
      screen.getByRole('heading', {
        name: /Train smarter on Android\. Coach & track on Web\./i,
      }),
    ).toBeInTheDocument();
    expect(meSpy).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated `/admin/waitlist` visitor to `/admin/login`', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockRejectedValueOnce(
      new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'),
    );

    renderAppAt(['/admin/waitlist']);

    expect(
      await screen.findByRole('heading', { name: 'Admin sign in' }),
    ).toBeInTheDocument();
  });

  it('renders WaitlistAdminPage when `/admin/waitlist` session is authenticated', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);
    vi.spyOn(adminSubscribersApi, 'listSubscribers').mockResolvedValueOnce(
      EMPTY_DASHBOARD,
    );

    renderAppAt(['/admin/waitlist']);

    expect(
      await screen.findByRole(
        'heading',
        { name: 'Subscribers' },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('ops@smackgym.com')).toBeInTheDocument();
  });

  it('redirects already signed-in visitor from `/admin/login` to `/admin/waitlist`', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);
    vi.spyOn(adminSubscribersApi, 'listSubscribers').mockResolvedValueOnce(
      EMPTY_DASHBOARD,
    );

    renderAppAt(['/admin/login']);

    expect(
      await screen.findByRole(
        'heading',
        { name: 'Subscribers' },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });

  it('renders NotFoundPage on unknown routes with Back to waitlist link', () => {
    renderAppAt(['/unknown-section']);

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument();
    const backLink = screen.getByRole('link', { name: /Back to waitlist/i });
    expect(backLink).toHaveAttribute('href', '/');
  });
});

function WaitlistFlowHarness() {
  const { selectedPlatform, emailInputRef, preselectPlatformAndScroll } =
    useWaitlistFlow();

  return (
    <div>
      <span data-testid="selected-platform">{selectedPlatform}</span>
      <button
        type="button"
        onClick={() => preselectPlatformAndScroll('web')}
      >
        Preselect Web
      </button>
      <input
        ref={emailInputRef}
        id="waitlist-email-input"
        aria-label="Early access email"
      />
    </div>
  );
}

describe('WaitlistFlowContext', () => {
  it('preselects requested platform and focuses waitlist email input', async () => {
    const user = userEvent.setup();
    render(
      <WaitlistFlowProvider>
        <WaitlistFlowHarness />
      </WaitlistFlowProvider>,
    );

    expect(screen.getByTestId('selected-platform')).toHaveTextContent('both');

    await user.click(screen.getByRole('button', { name: 'Preselect Web' }));

    expect(screen.getByTestId('selected-platform')).toHaveTextContent('web');
    expect(screen.getByLabelText('Early access email')).toHaveFocus();
  });
});

function ExplodingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Synthetic render failure');
  }
  return <p>Healthy workspace view</p>;
}

describe('GlobalErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('catches render errors and supports Back to waitlist callback', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onGoHome = vi.fn();
    const user = userEvent.setup();

    render(
      <GlobalErrorBoundary onGoHome={onGoHome}>
        <ExplodingChild shouldThrow />
      </GlobalErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: /SOMETHING INTERRUPTED THIS VIEW/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Synthetic render failure')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to waitlist' }));
    await waitFor(() => {
      expect(onGoHome).toHaveBeenCalledTimes(1);
    });
  });
});
