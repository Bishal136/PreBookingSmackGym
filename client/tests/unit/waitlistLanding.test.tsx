import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WaitlistFlowProvider } from '../../src/app/WaitlistFlowContext';
import { WaitlistLandingPage } from '../../src/pages/WaitlistLandingPage';
import { ApiError } from '../../src/services/api/httpClient';
import * as waitlistApi from '../../src/services/api/waitlistApi';

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <WaitlistFlowProvider>
        <WaitlistLandingPage />
      </WaitlistFlowProvider>
    </MemoryRouter>,
  );
}

describe('WaitlistLandingPage (P04 & P04M)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays live queued count once stats exceed 1,420 baseline and keeps navbar navigation slug-free', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 1850,
    });
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    const user = userEvent.setup();
    renderLanding();

    expect(
      await screen.findByText('1,850+', {}, { timeout: 3000 }),
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Primary sections' });
    expect(within(nav).getByAltText('SMACKGYM')).toBeInTheDocument();
    await user.click(within(nav).getByRole('button', { name: 'All Features' }));

    expect(scrollIntoViewMock).toHaveBeenCalled();
    expect(window.location.hash).toBe('');
    expect(
      screen.queryByText(/Batch #01 · Priority invites/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Instant Cross-Platform Sync/i),
    ).not.toBeInTheDocument();
  });

  it('validates Hero waitlist email, submits selected platform, and handles rate limits', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValue({
      queuedCount: 920,
    });
    const subscribeSpy = vi
      .spyOn(waitlistApi, 'subscribeWaitlist')
      .mockResolvedValueOnce({
        success: true,
        message: "You're on the SMACKGYM early access waitlist.",
      })
      .mockRejectedValueOnce(
        new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Try later.'),
      );

    const user = userEvent.setup();
    renderLanding();

    expect(await screen.findByText('1,420+')).toBeInTheDocument();

    const waitlistForm = document.getElementById('waitlist-form');
    expect(waitlistForm).not.toBeNull();
    const emailInput = screen.getByLabelText('Early access email address');
    const joinBtn = within(waitlistForm!).getByRole('button', {
      name: /Join Waitlist/i,
    });

    await user.type(emailInput, 'bad-email');
    await user.click(joinBtn);
    expect(
      screen.getByText('Please enter a valid email address.'),
    ).toBeInTheDocument();
    expect(subscribeSpy).not.toHaveBeenCalled();

    const androidChip = screen
      .getAllByRole('button', { name: /Android/i })
      .find((el) => el.getAttribute('aria-pressed') !== null);
    expect(androidChip).toBeDefined();
    await user.click(androidChip!);

    await user.clear(emailInput);
    await user.type(emailInput, '  Alex@SmackGym.com  ');
    await user.click(joinBtn);

    expect(subscribeSpy).toHaveBeenCalledWith({
      email: 'alex@smackgym.com',
      platform: 'android',
    });
    expect(
      await screen.findByText("You're on the SMACKGYM early access waitlist."),
    ).toBeInTheDocument();
    expect(emailInput).toHaveValue('');

    await user.type(emailInput, 'second@smackgym.com');
    await user.click(joinBtn);
    expect(
      await screen.findByText('Too many attempts. Try later.'),
    ).toBeInTheDocument();
  });

  it('preselects Web platform and focuses waitlist input from Section 03 CTA', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 500,
    });
    Element.prototype.scrollIntoView = vi.fn();

    const user = userEvent.setup();
    renderLanding();

    const prebookWebBtn = screen.getByRole('button', {
      name: /Pre-book Web early access/i,
    });
    await user.click(prebookWebBtn);

    const webChip = screen
      .getAllByRole('button', { name: /Web/i })
      .find((el) => el.getAttribute('aria-pressed') === 'true');
    expect(webChip).toBeDefined();
    expect(screen.getByLabelText('Early access email address')).toHaveFocus();
  });

  it('switches Android Swipe Stack screens and Web Browser Tabs interactively', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 500,
    });
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole('button', { name: 'Daily Fuel' }));
    expect(screen.getByText(/Showing/i)).toHaveTextContent('Showing Daily Fuel');

    const builderTab = screen.getByRole('tab', { name: 'Course Builder' });
    await user.click(builderTab);
    expect(builderTab).toHaveAttribute('aria-selected', 'true');
    expect(
      await screen.findByText('studio.smackgym.co.uk/builder'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('420+ movement library'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Inspect Course Builder full screen' }),
    );
    expect(
      screen.getByRole('dialog', {
        name: /Course Builder · Programme Authoring/i,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
  });

  it('opens full-screen inspector modal from Section 05 Gallery cards with screen details', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 500,
    });
    const user = userEvent.setup();
    renderLanding();

    expect(
      screen.getByText('Coach Video / 3D Loop toggle'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: 'Inspect Android Recovery full screen',
      }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Android Recovery' });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByText('84 Readiness score · Full load cleared'),
    ).toBeInTheDocument();
  });

  it('submits Partner Pilot onboarding form with selected org type and roster size', async () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 500,
    });
    const pilotSpy = vi
      .spyOn(waitlistApi, 'submitPartnerPilot')
      .mockResolvedValueOnce({
        success: true,
        message: 'Partner onboarding request received.',
      });

    const user = userEvent.setup();
    renderLanding();

    const orgGroup = screen.getByRole('group', { name: 'Organisation type' });
    await user.click(
      within(orgGroup).getByRole('button', { name: /UK University/i }),
    );

    const rosterGroup = screen.getByRole('group', {
      name: 'Active athlete roster size',
    });
    await user.click(
      within(rosterGroup).getByRole('button', { name: /100\+ campus/i }),
    );

    await user.type(
      screen.getByLabelText('Partner coach or university email address'),
      'Director@Cambridge.AC.UK',
    );
    await user.click(
      screen.getByRole('button', { name: /Request Partner Onboarding/i }),
    );

    expect(pilotSpy).toHaveBeenCalledWith({
      email: 'director@cambridge.ac.uk',
      organisationType: 'uk_university',
      rosterSize: '100_plus',
    });
    expect(
      await screen.findByText('Partner onboarding request received.'),
    ).toBeInTheDocument();
  });

  it('renders discreet Footer admin portal lock link pointing to /admin/login', () => {
    vi.spyOn(waitlistApi, 'getWaitlistStats').mockResolvedValueOnce({
      queuedCount: 500,
    });
    renderLanding();

    const adminLockLink = screen.getByRole('link', {
      name: 'Staff admin sign in',
    });
    expect(adminLockLink).toHaveAttribute('href', '/admin/login');
  });
});
