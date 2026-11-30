import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { setup } from './helpers.ts';

describe('incidents', () => {
  it('lists the demo incidents, newest first', async () => {
    const { request, login } = setup();
    const token = await login();
    const res = await request('GET', '/incidents', { token });
    assert.equal(res.status, 200);
    assert.equal(res.json.length, 4);
    assert.equal(res.json[0].type, 'breakdown');
    assert.equal(res.json[0].status, 'open');
    assert.equal(res.json[0].depotReply, 'Un mécanicien vous attend au terminus.');
    const dates = res.json.map((i: { createdAt: string }) => i.createdAt);
    assert.deepEqual(dates, [...dates].sort().reverse());
  });

  it('creates an incident with its position and posts it in the conversation', async () => {
    const { request, login } = setup();
    const token = await login();
    const res = await request('POST', '/incidents', {
      token,
      body: {
        type: 'accident',
        description: '  Accrochage léger  ',
        location: {
          label: 'Près de la Place du Marché',
          coords: { latitude: 33.58, longitude: -7.6 },
        },
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.type, 'accident');
    assert.equal(res.json.status, 'open');
    assert.equal(res.json.description, 'Accrochage léger');
    assert.equal(res.json.location.coords.latitude, 33.58);
    assert.ok(res.json.line.length > 0);

    const messages = (await request('GET', '/messages', { token })).json;
    assert.equal(messages[messages.length - 1].incidentId, res.json.id);
    assert.equal((await request('GET', '/incidents', { token })).json.length, 5);
  });

  it('rejects unknown types and foreign services', async () => {
    const { request, login } = setup();
    const token = await login();
    const badType = await request('POST', '/incidents', { token, body: { type: 'fire' } });
    assert.equal(badType.status, 400);
    assert.equal(badType.json.error.message, 'Choisissez un type d’incident.');
    const badService = await request('POST', '/incidents', {
      token,
      body: { type: 'other', serviceId: 'nope' },
    });
    assert.equal(badService.status, 404);
  });

  it('keeps drivers data separate', async () => {
    const { request, login } = setup();
    const youssef = await login();
    const karim = await login('CH-2077');
    await request('POST', '/incidents', { token: youssef, body: { type: 'other' } });
    const karimIncidents = (await request('GET', '/incidents', { token: karim })).json;
    assert.equal(karimIncidents.length, 4);
  });
});

describe('messages', () => {
  it('counts unread depot messages and marks them read', async () => {
    const { request, login } = setup();
    const token = await login();
    assert.equal((await request('GET', '/messages/unread-count', { token })).json.count, 2);
    assert.equal((await request('POST', '/messages/read', { token })).status, 204);
    assert.equal((await request('GET', '/messages/unread-count', { token })).json.count, 0);
  });

  it('sends a message', async () => {
    const { request, login } = setup();
    const token = await login();
    const res = await request('POST', '/messages', { token, body: { text: ' Bien reçu ' } });
    assert.equal(res.status, 201);
    assert.equal(res.json.author, 'driver');
    assert.equal(res.json.text, 'Bien reçu');
    const list = (await request('GET', '/messages', { token })).json;
    assert.equal(list[list.length - 1].id, res.json.id);
  });

  it('rejects empty or too long messages', async () => {
    const { request, login } = setup();
    const token = await login();
    assert.equal(
      (await request('POST', '/messages', { token, body: { text: '   ' } })).status,
      400
    );
    assert.equal(
      (await request('POST', '/messages', { token, body: { text: 'x'.repeat(1001) } })).status,
      400
    );
  });

  it('answers 400 to malformed JSON and 404 to unknown routes', async () => {
    const { app, login } = setup();
    const token = await login();
    const res = await app.request('/api/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: '{oops',
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'invalid_request');
    const missing = await app.request('/api/nope', {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(missing.status, 404);
  });
});
