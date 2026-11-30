import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { hashPassword, verifyPassword } from '../src/auth.ts';
import { setup } from './helpers.ts';

describe('auth', () => {
  it('hashes passwords with a random salt', () => {
    const a = hashPassword('secret');
    assert.notEqual(a, hashPassword('secret'));
    assert.ok(verifyPassword('secret', a));
    assert.ok(!verifyPassword('Secret', a));
    assert.ok(!verifyPassword('secret', 'garbage'));
  });

  it('logs in with the demo account (matricule is case-insensitive)', async () => {
    const { request } = setup();
    const res = await request('POST', '/auth/login', {
      body: { matricule: ' ch-1042 ', password: 'busdriver' },
    });
    assert.equal(res.status, 200);
    assert.ok(res.json.token.length > 30);
    assert.equal(res.json.driver.firstName, 'Youssef');
    assert.equal(res.json.driver.depot.name, 'Dépôt Centre');
    assert.equal(res.json.driver.passwordHash, undefined);
  });

  it('rejects wrong credentials with the same message', async () => {
    const { request } = setup();
    const wrongPassword = await request('POST', '/auth/login', {
      body: { matricule: 'CH-1042', password: 'nope' },
    });
    const unknown = await request('POST', '/auth/login', {
      body: { matricule: 'CH-9999', password: 'busdriver' },
    });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrongPassword.json.error.message, unknown.json.error.message);
  });

  it('validates the body', async () => {
    const { request } = setup();
    const res = await request('POST', '/auth/login', { body: { matricule: '', password: 'x' } });
    assert.equal(res.status, 400);
    assert.equal(res.json.error.message, 'Entrez votre matricule.');
  });

  it('locks a matricule after 5 failed attempts', async () => {
    const { request } = setup();
    for (let i = 0; i < 5; i++) {
      await request('POST', '/auth/login', { body: { matricule: 'CH-1042', password: 'bad' } });
    }
    const res = await request('POST', '/auth/login', {
      body: { matricule: 'CH-1042', password: 'busdriver' },
    });
    assert.equal(res.status, 429);
  });

  it('protects private routes and invalidates the token on logout', async () => {
    const { request, login } = setup();
    assert.equal((await request('GET', '/me')).status, 401);
    assert.equal((await request('GET', '/me', { token: 'forged' })).status, 401);

    const token = await login();
    assert.equal((await request('GET', '/me', { token })).status, 200);
    assert.equal((await request('POST', '/auth/logout', { token })).status, 204);
    assert.equal((await request('GET', '/me', { token })).status, 401);
  });

  it('updates the notification setting', async () => {
    const { request, login } = setup();
    const token = await login();
    const res = await request('PATCH', '/me/settings', {
      token,
      body: { notificationsEnabled: false },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.notificationsEnabled, false);
    assert.equal((await request('GET', '/me', { token })).json.notificationsEnabled, false);
  });
});
