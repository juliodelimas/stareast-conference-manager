const assert = require('assert');
const request = require('supertest');

const app = require('../src/index');

describe('POST /api/auth/login', () => {
  it('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: 'any-password' });

    assert.strictEqual(res.status, 400);
    assert.deepStrictEqual(res.body, { error: 'email and password are required' });
  });

  it('returns 401 for invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'john@stareast.com', password: 'wrong-password' });

    assert.strictEqual(res.status, 401);
    assert.deepStrictEqual(res.body, { error: 'Invalid email or password' });
  });

  it('returns token and user without password for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'john@stareast.com', password: 'attendee123' });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.body.token === 'string' && res.body.token.length > 0);
    assert.strictEqual(res.body.user.email, 'john@stareast.com');
    assert.strictEqual(res.body.user.role, 'attendee');
    assert.strictEqual(res.body.user.password, undefined);
  });
});
