import { ApiError, request, setAuthToken, setUnauthorizedHandler } from '../http';

jest.mock('../config', () => ({ API_URL: 'http://api.test/api' }));

const mockFetch = jest.fn();
globalThis.fetch = mockFetch as unknown as typeof fetch;

function respond(status: number, body?: unknown) {
  mockFetch.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (body === undefined) throw new SyntaxError('no body');
      return body;
    },
  });
}

afterEach(() => {
  mockFetch.mockReset();
  setAuthToken(null);
  setUnauthorizedHandler(null);
});

describe('http.request', () => {
  it('sends JSON with the bearer token', async () => {
    setAuthToken('abc');
    respond(200, { ok: true });
    await expect(request('POST', '/messages', { text: 'Salut' })).resolves.toEqual({ ok: true });

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('http://api.test/api/messages');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer abc');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"text":"Salut"}');
  });

  it('returns undefined on 204', async () => {
    respond(204);
    await expect(request('POST', '/messages/read')).resolves.toBeUndefined();
  });

  it('throws the server French message', async () => {
    respond(422, { error: { code: 'check_incomplete', message: 'Encore 2 points à vérifier.' } });
    const error = await request<never>('POST', '/x').catch((e: ApiError) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('check_incomplete');
    expect(error.message).toBe('Encore 2 points à vérifier.');
  });

  it('turns network failures into a readable error', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
    const error = await request<never>('GET', '/me').catch((e: ApiError) => e);
    expect(error.code).toBe('network');
    expect(error.message).toMatch(/Connexion au serveur impossible/);
  });

  it('calls the unauthorized handler on 401 when logged in only', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);

    respond(401, {
      error: { code: 'invalid_credentials', message: 'Matricule ou mot de passe incorrect.' },
    });
    await expect(request('POST', '/auth/login', {})).rejects.toThrow('Matricule');
    expect(handler).not.toHaveBeenCalled();

    setAuthToken('expired');
    respond(401, { error: { code: 'unauthorized', message: 'Session expirée.' } });
    await expect(request('GET', '/me')).rejects.toThrow('Session expirée.');
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
