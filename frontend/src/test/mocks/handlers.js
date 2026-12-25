import { http, HttpResponse } from 'msw';

const API = '/api/v1';
const CREATED_AT = '2026-01-15T10:00:00';

const readyDataset = {
    id: 7,
    name: 'support-chats',
    original_filename: 'support-chats.jsonl',
    status: 'ready',
    created_at: CREATED_AT,
    validation_report: { total_rows: 1500, invalid_format_count: 0, duplicate_count: 0, is_passed: true, error_message: '' },
};

const tunedModel = {
    id: 3,
    job_id: 1,
    name: 'Fine-tuned HuggingFaceTB/SmolLM-135M',
    base_model: 'HuggingFaceTB/SmolLM-135M',
    s3_key: 'adapters/1/1',
    created_at: CREATED_AT,
};

export const handlers = [
    http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ access_token: 'fake-token', refresh_token: 'fake-refresh', token_type: 'bearer' })),
    http.get(`${API}/auth/me`, () =>
        HttpResponse.json({ id: 1, email: 'test@selftune.app', is_active: true, created_at: CREATED_AT })),
    http.get(`${API}/datasets/`, () => HttpResponse.json([readyDataset])),
    http.get(`${API}/models/`, () => HttpResponse.json([tunedModel])),
    http.get(`${API}/jobs/`, () => HttpResponse.json([])),
    http.post(`${API}/jobs/`, async ({ request }) => {
        const body = await request.json();
        return HttpResponse.json(
            { id: 101, user_id: 1, status: 'queued', error_message: null, created_at: CREATED_AT, completed_at: null, ...body },
            { status: 201 },
        );
    }),
];
