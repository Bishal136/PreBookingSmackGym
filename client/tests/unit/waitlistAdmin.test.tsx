import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../src/app/AppRouter';
import { WaitlistFlowProvider } from '../../src/app/WaitlistFlowContext';
import * as adminSubscribersApi from '../../src/services/api/adminSubscribersApi';
import * as authApi from '../../src/services/api/authApi';
import { ApiError } from '../../src/services/api/httpClient';
import type {
  AdminProfile,
  SubscribersDashboardData,
} from '../../src/types/admin';
import * as clipboardUtils from '../../src/utils/clipboard';

const MOCK_ADMIN: AdminProfile = {
  id: '675f1a2b3c4d5e6f7a8b9c0d',
  email: 'bishal@smackgym.co.uk',
  fullName: 'Bishal Ops',
  initials: 'BH',
  role: 'super_admin',
};

const PAGE_ONE_DATA: SubscribersDashboardData = {
  metrics: {
    totalSignups: 1428,
    todaySignups: 34,
    waitlistCount: 1306,
    partnerCount: 122,
    invitedCount: 240,
  },
  tabCounts: {
    all: 1428,
    waitlist: 1306,
    partners: 122,
    invited: 240,
  },
  pagination: {
    page: 1,
    limit: 7,
    total: 1428,
    totalPages: 204,
  },
  rows: [
    {
      id: 'sub_1',
      email: 'daniel.harris@gmail.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      status: 'waiting',
      ukAcDomain: false,
      inviteCount: 0,
      invitedAt: null,
      lastInviteSentAt: null,
      createdAt: '2026-12-17T14:22:00.000Z',
    },
    {
      id: 'sub_2',
      email: 'director@cambridge.ac.uk',
      recordType: 'partner_pilot',
      subscriberType: 'university_pilot',
      accessTarget: '100_plus',
      status: 'invited',
      ukAcDomain: true,
      inviteCount: 1,
      invitedAt: '2026-12-16T16:02:00.000Z',
      lastInviteSentAt: '2026-12-16T16:02:00.000Z',
      createdAt: '2026-12-15T21:50:00.000Z',
    },
  ],
};

function renderAdminDashboard() {
  return render(
    <MemoryRouter initialEntries={['/admin/waitlist']}>
      <WaitlistFlowProvider>
        <AppRouter />
      </WaitlistFlowProvider>
    </MemoryRouter>,
  );
}

describe('WaitlistAdminPage (/admin/waitlist · P04B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders P04B metrics, tab counts, table columns, dates, and pagination', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);
    vi.spyOn(adminSubscribersApi, 'listSubscribers').mockResolvedValueOnce(
      PAGE_ONE_DATA,
    );

    renderAdminDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Subscribers' }, { timeout: 4000 }),
    ).toBeInTheDocument();

    expect(screen.getByText('BH')).toBeInTheDocument();
    expect(screen.getByText('bishal@smackgym.co.uk')).toBeInTheDocument();

    expect(
      await screen.findByText('Total sign-ups', {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('1,428').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('+34 today')).toBeInTheDocument();
    expect(screen.getAllByText('1,306').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('122').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('240').length).toBeGreaterThanOrEqual(2);

    expect(screen.getByText('daniel.harris@gmail.com')).toBeInTheDocument();
    expect(screen.getByText('director@cambridge.ac.uk')).toBeInTheDocument();
    expect(screen.getByText('.ac.uk')).toBeInTheDocument();
    expect(screen.getByText('17 Dec 2026, 14:22')).toBeInTheDocument();
    expect(screen.getByText('Showing 1–7 of 1,428')).toBeInTheDocument();
  });

  it('filters by segment tab, platform select, debounced search, and resets empty state', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);
    const listSpy = vi
      .spyOn(adminSubscribersApi, 'listSubscribers')
      .mockResolvedValueOnce(PAGE_ONE_DATA)
      .mockResolvedValue({
        metrics: PAGE_ONE_DATA.metrics,
        tabCounts: PAGE_ONE_DATA.tabCounts,
        pagination: { page: 1, limit: 7, total: 0, totalPages: 1 },
        rows: [],
      });

    const user = userEvent.setup();
    renderAdminDashboard();

    await screen.findByText('daniel.harris@gmail.com');

    await user.click(screen.getByRole('tab', { name: /Partners/i }));
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ tab: 'partners', platform: 'all', page: 1 }),
        expect.any(AbortSignal),
      );
    });

    await user.selectOptions(
      screen.getByLabelText('Filter by platform or roster size'),
      '100_plus',
    );
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          tab: 'partners',
          platform: '100_plus',
          page: 1,
        }),
        expect.any(AbortSignal),
      );
    });

    await user.type(
      screen.getByLabelText('Search subscriber email'),
      'nonexistent@test.uk',
    );
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          tab: 'partners',
          platform: '100_plus',
          search: 'nonexistent@test.uk',
          page: 1,
        }),
        expect.any(AbortSignal),
      );
    });

    expect(
      await screen.findByText('No subscribers match the current filters'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          tab: 'all',
          platform: 'all',
          search: undefined,
          page: 1,
        }),
        expect.any(AbortSignal),
      );
    });
  });

  it('scopes Copy emails and Export CSV URL to checked rows or active filters', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);
    vi.spyOn(adminSubscribersApi, 'listSubscribers').mockResolvedValue(
      PAGE_ONE_DATA,
    );
    const copyApiSpy = vi
      .spyOn(adminSubscribersApi, 'copySubscriberEmails')
      .mockResolvedValueOnce({
        emails: ['daniel.harris@gmail.com', 'director@cambridge.ac.uk'],
        count: 2,
      })
      .mockResolvedValueOnce({
        emails: ['daniel.harris@gmail.com'],
        count: 1,
      });
    const clipboardSpy = vi
      .spyOn(clipboardUtils, 'copyTextToClipboard')
      .mockResolvedValue(true);

    const user = userEvent.setup();
    renderAdminDashboard();

    await screen.findByText('daniel.harris@gmail.com');

    const exportLink = screen.getByRole('link', { name: /Export CSV/i });
    expect(exportLink).toHaveAttribute(
      'href',
      '/api/v1/admin/subscribers/export?tab=all&platform=all',
    );

    await user.click(screen.getByRole('button', { name: /Copy emails/i }));
    expect(copyApiSpy).toHaveBeenNthCalledWith(1, {
      tab: 'all',
      platform: 'all',
      search: undefined,
    });
    expect(clipboardSpy).toHaveBeenCalledWith(
      'daniel.harris@gmail.com, director@cambridge.ac.uk',
    );
    expect(
      await screen.findByText('Copied 2 emails to clipboard'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByLabelText('Select daniel.harris@gmail.com'),
    );

    expect(screen.getByRole('link', { name: /Export CSV \(1\)/i })).toHaveAttribute(
      'href',
      '/api/v1/admin/subscribers/export?ids=sub_1',
    );

    await user.click(screen.getByRole('button', { name: /Copy emails \(1\)/i }));
    expect(copyApiSpy).toHaveBeenNthCalledWith(2, {
      ids: ['sub_1'],
    });
    expect(
      await screen.findByText('Copied 1 email to clipboard'),
    ).toBeInTheDocument();
  });

  it('promotes Waiting -> Invited on Invite, handles 429 cooldown on Resend, and signs out', async () => {
    vi.spyOn(authApi, 'getCurrentAdmin').mockResolvedValueOnce(MOCK_ADMIN);

    const afterInviteData: SubscribersDashboardData = {
      ...PAGE_ONE_DATA,
      metrics: { ...PAGE_ONE_DATA.metrics, invitedCount: 241 },
      tabCounts: { ...PAGE_ONE_DATA.tabCounts, invited: 241 },
      rows: [
        {
          ...PAGE_ONE_DATA.rows[0],
          status: 'invited',
          inviteCount: 1,
        },
        PAGE_ONE_DATA.rows[1],
      ],
    };

    vi.spyOn(adminSubscribersApi, 'listSubscribers')
      .mockResolvedValueOnce(PAGE_ONE_DATA)
      .mockResolvedValueOnce(afterInviteData);

    const inviteSpy = vi
      .spyOn(adminSubscribersApi, 'inviteSubscriber')
      .mockResolvedValueOnce({
        subscriberId: 'sub_1',
        email: 'daniel.harris@gmail.com',
        status: 'invited',
        inviteCount: 1,
        invitedAt: '2026-12-18T09:30:00.000Z',
        lastInviteSentAt: '2026-12-18T09:30:00.000Z',
        messageId: 'msg_001',
      });

    const resendSpy = vi
      .spyOn(adminSubscribersApi, 'resendSubscriberInvite')
      .mockRejectedValueOnce(
        new ApiError(
          429,
          'RESEND_COOLDOWN',
          'Please wait 10 minutes before resending an invite',
        ),
      );

    const logoutSpy = vi.spyOn(authApi, 'logoutAdmin').mockResolvedValueOnce({
      success: true,
      message: 'Signed out',
    });

    const user = userEvent.setup();
    renderAdminDashboard();

    await screen.findByText('daniel.harris@gmail.com');

    await user.click(
      screen.getByRole('button', { name: 'Invite daniel.harris@gmail.com' }),
    );
    expect(inviteSpy).toHaveBeenCalledWith('sub_1');
    expect(
      await screen.findByText('Invite sent to daniel.harris@gmail.com'),
    ).toBeInTheDocument();

    await waitFor(() => {
      const rowEl = screen.getByText('daniel.harris@gmail.com').closest('tr');
      expect(rowEl).not.toBeNull();
      expect(
        within(rowEl!).getByRole('button', { name: /Resend invite/i }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Resend invite to director@cambridge.ac.uk',
      }),
    );
    expect(resendSpy).toHaveBeenCalledWith('sub_2');
    expect(
      await screen.findByText(
        'Please wait 10 minutes before resending an invite',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole('heading', { name: 'Admin sign in' }),
    ).toBeInTheDocument();
  });
});
