import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import fs from 'fs';
import { parsePdfCatalogText } from '../src/controllers/pdfCatalogController.js';
import { extractSkfProducts, extractGenericTabularProducts } from '../src/services/catalogParserService.js';

test('PDF Catalog Parser & Categorization Engine', async (t) => {
  await t.test('should parse PDF and extract structured categories, subcategories, products with images', async () => {
    const uploadsDir = path.resolve('public', 'uploads');
    const pdfFiles = fs.existsSync(uploadsDir)
      ? fs.readdirSync(uploadsDir).filter((f) => f.endsWith('.pdf'))
      : [];

    if (pdfFiles.length > 0) {
      const samplePdfPath = path.join(uploadsDir, pdfFiles[0]);
      const result = await parsePdfCatalogText(samplePdfPath, 'PIX Industrial Belts Price List.pdf');

      assert.ok(result, 'Result should exist');
      assert.ok(result.totalCategories > 0, 'Should have extracted categories');
      assert.ok(result.totalProducts > 0, 'Should have extracted products');
      assert.ok(result.categories.length > 0, 'Categories array should not be empty');

      const firstCat = result.categories[0];
      assert.ok(firstCat.name, 'Category must have a name');
      assert.ok(firstCat.subcategories.length > 0, 'Category must have subcategories');

      const firstProduct = firstCat.subcategories[0].products[0];
      assert.ok(firstProduct.partNumber, 'Product must have partNumber');
      assert.ok(firstProduct.name, 'Product must have name');
      assert.ok(firstProduct.mrp >= 0, 'Product must have non-negative MRP');
      assert.ok(firstProduct.image, 'Product must have an image');
      assert.match(firstProduct.image, /^(\/|https?:\/\/)/, 'Product image must be a valid path or URL');
    }
  });

  await t.test('should extract SKF bearings even without hardcoded 68-page markers', () => {
    const sampleText = `
      6205-2RSH  520.00
      6308-2Z  1350.00
    `;
    const products = extractSkfProducts(sampleText, 10);
    assert.strictEqual(products.length, 2);
    assert.strictEqual(products[0].partNumber, 'SKF 6205-2RSH');
    assert.strictEqual(products[0].mrp, 520);
    assert.strictEqual(products[0].wholesalePrice, 468);
  });

  await t.test('should extract generic multi-column and single-line PDF rows cleanly', () => {
    const sampleText = [
      'VALVE-101  High Pressure Ball Valve 1 Inch  1,450.00',
      'PUMP-202  Centrifugal Monoblock Pump  INR 8,500.00',
    ].join('\n');
    const products = extractGenericTabularProducts(sampleText, 'CustomBrand', 40, 'Custom-Catalog.pdf');
    assert.strictEqual(products.length, 2);
    assert.strictEqual(products[0].partNumber, 'VALVE-101');
    assert.strictEqual(products[0].mrp, 1450);
    assert.strictEqual(products[1].partNumber, 'PUMP-202');
    assert.strictEqual(products[1].mrp, 8500);
  });
});
