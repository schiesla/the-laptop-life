import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EmailSignup from './EmailSignup';

const create = vi.hoisted(() => vi.fn());
vi.mock('aws-amplify/data', () => ({
  generateClient: () => ({ models: { EmailSubscriber: { create } } }),
}));

beforeEach(() => {
  create.mockReset();
  create.mockResolvedValue({ data: {}, errors: undefined });
});

async function submit(email = 'reader@example.com') {
  await userEvent.type(screen.getByRole('textbox', { name: 'Email address' }), email);
  await userEvent.click(screen.getByRole('button', { name: 'Get Free Guides' }));
}

describe('EmailSignup', () => {
  it('saves the email with its source and a timestamp, then shows success', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'));
    render(<EmailSignup source="blog-post" />);
    await submit();

    expect(await screen.findByText(/you're in/i)).toBeInTheDocument();
    expect(create).toHaveBeenCalledWith({
      email: 'reader@example.com',
      source: 'blog-post',
      subscribedAt: '2026-12-14T10:00:00.000Z',
    });
    vi.useRealTimers();
  });

  it("defaults the source to 'unknown'", async () => {
    render(<EmailSignup />);
    await submit();
    await screen.findByText(/you're in/i);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ source: 'unknown' }));
  });

  it('disables the button while saving', async () => {
    let resolve!: () => void;
    create.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    render(<EmailSignup />);
    await submit();

    expect(screen.getByRole('button', { name: 'Joining…' })).toBeDisabled();
    resolve();
    expect(await screen.findByText(/you're in/i)).toBeInTheDocument();
  });

  it('shows a retryable error when the save fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    create.mockRejectedValue(new Error('500 Internal'));
    render(<EmailSignup />);
    await submit();

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Get Free Guides' })).toBeEnabled();
    expect(console.error).toHaveBeenCalled();
  });

  it('explains how to run the sandbox when there is no backend', async () => {
    create.mockRejectedValue(new Error('No current user'));
    render(<EmailSignup />);
    await submit();

    expect(await screen.findByText(/backend not deployed yet/i)).toBeInTheDocument();
  });

  it('does not submit an invalid email', async () => {
    render(<EmailSignup />);
    await submit('not-an-email');
    expect(create).not.toHaveBeenCalled();
  });
});
