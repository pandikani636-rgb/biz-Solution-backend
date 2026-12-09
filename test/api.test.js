import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { ensureMongoRunning } from '../src/config/mongoLauncher.js';

describe('Backend API Endpoints', () => {
  before(async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/biz_zolution';
    await ensureMongoRunning(uri);
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(uri);
    }
  });

  after(async () => {
    await mongoose.disconnect();
  });

  it('GET /api/v1/health should return status healthy', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'healthy');
  });

  it('GET /api/v1/categories should return category list', async () => {
    const res = await request(app).get('/api/v1/categories');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
  });

  it('GET /api/v1/services should return services pagination', async () => {
    const res = await request(app).get('/api/v1/services');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.pagination);
  });

  it('GET /api/v1/services/brands should return brands with discount rates', async () => {
    const res = await request(app).get('/api/v1/services/brands');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    const skf = res.body.data.find((b) => b.brand === 'SKF');
    if (skf) {
      assert.strictEqual(skf.discountPercentage, 10);
    }
  });

  it('GET /api/v1/services?brand=SKF should return SKF bearings', async () => {
    const res = await request(app).get('/api/v1/services?brand=SKF');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data.length > 0);
    res.body.data.forEach((p) => {
      assert.strictEqual(p.brand, 'SKF');
      assert.strictEqual(p.discountPercentage, 10);
    });
  });

  it('POST /api/v1/enquiries with RFQ type should create RFQ', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .send({
        name: 'Test Procurement Head',
        email: 'test@mill.com',
        subject: 'Bulk RFQ Test',
        message: 'Looking for 50 pcs 6204ZZ',
        enquiryType: 'rfq',
        brand: 'HCH',
        partNumber: '6204zz',
        quantity: 50,
      });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.enquiryType, 'rfq');
  });

  it('POST /api/v1/auth/login with invalid password should fail', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'balumuniandassociates@gmail.com', password: 'WrongPassword' });

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
  });

  it('POST /api/v1/auth/login with legacy default admin credentials should fail', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@bizzolution.com', password: 'Admin@123456' });

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
  });

  it('POST /api/v1/auth/login with valid admin credentials should succeed and allow admin access', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: '  BalumuniAndAssociates@gmail.com ', password: 'balumuni$987654' });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.user.role, 'admin');
    assert.strictEqual(res.body.user.email, 'balumuniandassociates@gmail.com');
    assert.ok(res.body.token);

    const adminRes = await request(app)
      .get('/api/v1/stats/overview')
      .set('Authorization', `Bearer ${res.body.token}`);

    assert.strictEqual(adminRes.status, 200);
    assert.strictEqual(adminRes.body.success, true);
  });

  it('Non-admin customer credentials should not enter admin endpoints', async () => {
    const customerEmail = `nonadmin_${Date.now()}@example.com`;
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Regular Customer', email: customerEmail, password: 'Password123!' });

    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.body.user.role, 'customer');

    const adminRes = await request(app)
      .get('/api/v1/stats/overview')
      .set('Authorization', `Bearer ${regRes.body.token}`);

    assert.strictEqual(adminRes.status, 403);
    assert.strictEqual(adminRes.body.success, false);
  });

  it('GET /api/v1/pdf-catalog?brand=NonExistentBrand should return 0 products and pdfFound=false', async () => {
    const res = await request(app).get('/api/v1/pdf-catalog?brand=NonExistentBrand999');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.totalProducts, 0);
    assert.strictEqual(res.body.data.pdfFound, false);
    assert.deepStrictEqual(res.body.data.categories, []);
  });

  it('GET /api/v1/pdf-catalog?category=non-existent-category should return pdfFound=false', async () => {
    const res = await request(app).get('/api/v1/pdf-catalog?category=non-existent-category-xyz');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.pdfFound, false);
    assert.strictEqual(res.body.data.totalProducts, 0);
    assert.deepStrictEqual(res.body.data.categories, []);
  });

  it('GET /api/v1/pdf-catalog supports full pagination and per-catalog full product loading', async () => {
    const res = await request(app).get('/api/v1/pdf-catalog?page=1&limit=100');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    const catalogs = res.body.data.catalogs || [];
    if (catalogs.length > 0) {
      assert.strictEqual(res.body.data.pdfFound, true);
      assert.ok(res.body.data.pagination);
      assert.ok(res.body.data.returnedProducts <= 100);
      const targetCatalog =
        catalogs.find((c) => (c.totalProducts || 0) > 80 && (c.totalProducts || 0) < 2000) ||
        catalogs.find((c) => (c.totalProducts || 0) > 0) ||
        catalogs[0];
      const catRes = await request(app).get(`/api/v1/pdf-catalog?catalogId=${targetCatalog._id}`);
      assert.strictEqual(catRes.status, 200);
      assert.strictEqual(catRes.body.data.pdfFound, true);
      assert.strictEqual(catRes.body.data.returnedProducts, catRes.body.data.totalProducts);
    }
  });
});
