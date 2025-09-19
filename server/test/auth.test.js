const chai = require('chai');
const chaiHttp = require('chai-http').default;
const app = require('../index'); // Your Express app
const { Pool } = require('pg');

chai.use(chaiHttp);
const expect = chai.expect;

describe('Auth API', () => {
  let pool;

  before(async () => {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      password: process.env.PGPASSWORD,
    });
  });

  // Clean up database before each test
  beforeEach(async () => {
    await pool.query('DELETE FROM users');
  });

  after(async () => {
    await pool.end();
  });

  // Test user registration
  it('should register a new user successfully', async () => {
    const res = await chai.request(app)
      .post('/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });

    expect(res).to.have.status(200);
    expect(res.body).to.have.property('token');
  });

  it('should not register a user with an existing email', async () => {
    // Register first user
    await chai.request(app)
      .post('/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });

    // Try to register with the same email
    const res = await chai.request(app)
      .post('/auth/register')
      .send({
        email: 'test@example.com',
        password: 'anotherpassword',
      });

    expect(res).to.have.status(500); // Or 400 depending on specific error handling
    expect(res.text).to.include('Server error'); // Check for specific error message
  });

  // Test user login
  it('should log in an existing user successfully', async () => {
    // Register a user first
    await chai.request(app)
      .post('/auth/register')
      .send({
        email: 'login@example.com',
        password: 'password123',
      });

    const res = await chai.request(app)
      .post('/auth/login')
      .send({
        email: 'login@example.com',
        password: 'password123',
      });

    expect(res).to.have.status(200);
    expect(res.body).to.have.property('token');
  });

  it('should not log in with incorrect password', async () => {
    // Register a user first
    await chai.request(app)
      .post('/auth/register')
      .send({
        email: 'wrongpass@example.com',
        password: 'password123',
      });

    const res = await chai.request(app)
      .post('/auth/login')
      .send({
        email: 'wrongpass@example.com',
        password: 'wrongpassword',
      });

    expect(res).to.have.status(400);
    expect(res.body).to.have.property('msg').equal('Invalid credentials');
  });

  it('should not log in with unregistered email', async () => {
    const res = await chai.request(app)
      .post('/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'password123',
      });

    expect(res).to.have.status(400);
    expect(res.body).to.have.property('msg').equal('Invalid credentials');
  });

  // Note: Testing Google OAuth callback directly with chai-http is complex
  // as it involves redirects and external services. This would typically be
  // covered by E2E tests (e.g., Cypress/Playwright) or by mocking the Passport.js strategy.
  // For now, we'll assume the backend Passport.js setup is correct based on unit tests
  // of the strategy itself, and E2E tests will cover the full flow.
});
