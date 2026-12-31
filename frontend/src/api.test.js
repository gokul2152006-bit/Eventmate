import { api } from './api';

test('sends the login token and reports booking conflicts', async () => {
  localStorage.setItem('eventmate_token', 'test-token');
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 409, json: async () => ({ detail: 'Seat unavailable' }) });
  await expect(api('/bookings', { method: 'POST', body: '{}' })).rejects.toThrow('Seat unavailable');
  const base = (process.env.REACT_APP_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');
  expect(global.fetch).toHaveBeenCalledWith(base + '/bookings', expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
  }));
  localStorage.removeItem('eventmate_token');
});
