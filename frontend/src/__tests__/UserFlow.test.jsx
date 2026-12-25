import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeEach } from 'vitest';
import App from '../App';
import { server } from '../test/mocks/server';

const openTab = (user, name) => user.click(screen.getByRole('button', { name }));

describe('User flow against the real API shapes', () => {
    beforeEach(() => localStorage.clear());

    it('logs in, starts a job with the fields the API expects, and shows the model', async () => {
        const user = userEvent.setup();
        let sentJob;
        server.events.on('request:start', async ({ request }) => {
            if (request.method === 'POST' && request.url.endsWith('/jobs/')) sentJob = await request.clone().json();
        });
        render(<App />);

        await user.type(await screen.findByPlaceholderText(/you@email.com/i), 'test@selftune.app');
        await user.type(screen.getByPlaceholderText(/••••••••/), 'password123');
        await user.click(screen.getByRole('button', { name: /Sign In/i }));
        await screen.findByText(/Active Training Jobs/i);

        await openTab(user, /^Fine-Tune$/);
        await user.click(screen.getByRole('button', { name: /Continue/ }));
        await user.click(await screen.findByText('support-chats'));
        const continueButton = screen.getByRole('button', { name: /Continue/ });
        await user.click(continueButton);
        const submitButton = screen.getByRole('button', { name: /Submit Training Job/ });
        // A reused button turns into "submit" mid-click in real browsers and skips this step.
        expect(submitButton).not.toBe(continueButton);
        await user.click(submitButton);

        expect((await screen.findAllByText('Job #101')).length).toBeGreaterThan(0);
        expect(sentJob).toEqual({ dataset_id: 7, base_model: 'HuggingFaceTB/SmolLM-135M', learning_rate: 0.0002, num_epochs: 3 });

        await openTab(user, /Model Registry/);
        expect(await screen.findByDisplayValue('adapters/1/1')).toBeInTheDocument();
        expect(screen.getByText(/Base: HuggingFaceTB\/SmolLM-135M/)).toBeInTheDocument();
    }, 30000);

    it('shows the error message the API sends', async () => {
        server.use(http.post('/api/v1/auth/login', () =>
            HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })));
        const user = userEvent.setup();
        render(<App />);

        await user.type(await screen.findByPlaceholderText(/you@email.com/i), 'test@selftune.app');
        await user.type(screen.getByPlaceholderText(/••••••••/), 'wrong-password');
        await user.click(screen.getByRole('button', { name: /Sign In/i }));

        expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument();
    });
});
