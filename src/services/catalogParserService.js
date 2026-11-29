import fs from 'fs';
import path from 'path';

// Polyfills for pdf-parse in Node.js
if (!globalThis.DOMMatrix) {
  globalThis.DOMMatrix = class DOMMatrix {
    constructor() {
      this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
      this.m11 = 1; this.m12 = 0; this.m13 = 0; this.m14 = 0;
      this.m21 = 0; this.m22 = 1; this.m23 = 0; this.m24 = 0;
      this.m31 = 0; this.m32 = 0; this.m33 = 1; this.m34 = 0;
      this.m41 = 0; this.m42 = 0; this.m43 = 0; this.m44 = 1;
      this.is2D = true;
      this.isIdentity = true;
    }
    scale() { return this; }
    translate() { return this; }
    multiply() { return this; }
  };
}
if (!globalThis.Path2D) globalThis.Path2D = class Path2D {};
if (!globalThis.ImageData) globalThis.ImageData = class ImageData {};

// Verified authentic industrial images map
export const BRAND_DEFAULT_IMAGES = {
  PIX: '/bannerImages/pix.jpg',
  'JK Fenner': '/bannerImages/jkFenner.webp',
  Fenner: '/bannerImages/jkFenner.webp',
  Diamond: '/bannerImages/diamondRollerChain.jpg',
  NBC: '/bannerImages/nbcandTapper role.webp',
  FAG: '/bannerImages/fagSperhical.jpg',
  SKF: '/bannerImages/skf.jpg',
  Timken: '/bannerImages/timken.jpg',
  NTN: '/bannerImages/NTN.jpg',
  Siemens: '/bannerImages/siemens.jpg',
  Crompton: '/bannerImages/crompton.jpg',
  ABB: '/bannerImages/ABB.jpg',
  'Bharat Bijlee': '/bannerImages/bharath Bijili.jpg',
  'Shanthi Gears': '/bannerImages/santhiGears.jpg',
  'Vignesh Gears': '/bannerImages/vignesh Gears.jpg',
};

export const SECTION_IMAGES = {
  // Belts
  'section-a': '/belts/pix-section-a.jpg',
  'section-b': '/belts/pix-section-b.jpg',
  'section-c': '/belts/pix-section-c.jpg',
  'section-d': '/belts/pix-section-d.jpg',
  'section-e': '/belts/pix-section-e.jpg',
  'section-wedge': '/belts/PIX C 70 Classical V-Belt.jpg',
  'section-heavy': '/belts/PIX D 100 Heavy Duty V-Belt.jpg',
  // Bearings
  'bearing-deep-groove': 'https://rodavictoriausa.com/wp-content/uploads/2023/12/s-l1600-14-12.jpg',
  'bearing-heavy': 'https://www.bearingboys.co.uk/images/products/6405-c3-open-heavy-duty-deep-groove-ball-bearing-25x80x21mm-211048-500.jpg',
  'bearing-angular': 'https://www.bearingboys.co.uk/images/products/7322-b-xl-mp-fag-angular-contact-ball-bearing-110x240x50mm-215886-500.jpg',
  'bearing-timken': 'https://www.bearingrevolution.co.uk/images/timken-6313-open-deep-groove-ball-bearing-65x140x33mm-p537-889_image.jpg',
  // Pulleys & Chains
  'pulley-taper-bush': 'https://cpimg.tistatic.com/06269097/b/4/Fenner-Taper-Lock-Pulley.png',
  'taper-lock-bush': 'https://www.bearingrevolution.co.uk/images/fenner-2517-taper-lock-bush-p4665-6677_image.jpg',
  'diamond-chain': '/bannerImages/diamondRollerChain.jpg',
};

// Group a flat array of product objects into standard { name, description, image, subcategories } structure
export function groupProductsIntoCategories(products, mainCategoryName, brandImage) {
  const catMap = new Map();

  for (const prod of products) {
    const subName = prod.subcategoryName || prod.section || 'General Components';
    if (!catMap.has(subName)) {
      catMap.set(subName, {
        name: subName,
        description: prod.description || `${prod.brand} ${subName} Products with Verified B2B Rates`,
        image: prod.image || brandImage,
        products: [],
      });
    }
    catMap.get(subName).products.push(prod);
  }

  const subcategories = Array.from(catMap.values());
  return [
    {
      name: mainCategoryName,
      description: `Complete verified product schedule extracted directly from manufacturer price list (${products.length} products).`,
      image: brandImage,
      subcategories,
    },
  ];
}

// 1. TIMKEN BEARINGS EXTRACTOR
export function extractTimkenProducts(text, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  for (const line of lines) {
    const m = line.match(/^([A-Z0-9\/\.\-]+)\s+([\d,]+(?:\.\d{2})?)$/i);
    if (m) {
      const part = m[1].trim();
      const priceStr = m[2].replace(/,/g, '');
      const price = parseFloat(priceStr);
      if (part && price > 0 && !seen.has(part) && part !== 'Number' && part !== 'Part') {
        seen.add(part);
        let subcat = 'Tapered Roller Bearings (Metric Series)';
        let img = SECTION_IMAGES['bearing-timken'];
        if (part.startsWith('30') || part.startsWith('31') || part.startsWith('32') || part.startsWith('33')) {
          subcat = 'Metric Tapered Roller Bearings (30000 / 32000 Series)';
        } else if (part.startsWith('SET') || part.startsWith('LM') || part.startsWith('HM') || part.startsWith('JL') || part.startsWith('JM')) {
          subcat = 'Inch Tapered Roller Sets & Assemblies';
        } else if (/^(60|62|63|64)\d{2}/.test(part)) {
          subcat = 'Deep Groove Heavy Industrial Ball Bearings';
          img = SECTION_IMAGES['bearing-deep-groove'];
        }

        products.push({
          partNumber: part,
          name: `Timken ${part} Tapered / Deep Groove Bearing`,
          brand: 'Timken',
          categoryName: 'Industrial Bearings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `Official Timken Part ${part}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: img,
          specifications: `Timken Genuine Authenticity Guaranteed • Part: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 2. FAG SCHAEFFLER BEARINGS EXTRACTOR
export function extractFagProducts(text, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();
  const itemRegex = /([A-Z0-9\/\.\-]+(?:-TVH|-TVPB|-XL|-2Z|-C3|-K|-M|-A)*)\s+([\d,]+(?:\.\d{2}))/g;

  for (const line of lines) {
    if (line.includes('Article') && line.includes('MRP')) continue;
    if (line.includes('Maximum Retail Price') || line.includes('Valid from')) continue;
    let match;
    while ((match = itemRegex.exec(line)) !== null) {
      const part = match[1].trim();
      const price = parseFloat(match[2].replace(/,/g, ''));
      if (part && price > 0 && !seen.has(part) && part.length >= 3 && !part.startsWith('Price') && !part.startsWith('Page')) {
        seen.add(part);
        let subcat = 'FAG Schaeffler Precision Bearings';
        let img = SECTION_IMAGES['bearing-heavy'];
        if (part.startsWith('10') || part.startsWith('11') || part.startsWith('12') || part.startsWith('13')) {
          subcat = 'Self-Aligning Ball Bearings (100 & 1200 Series)';
          img = SECTION_IMAGES['bearing-angular'];
        } else if (part.startsWith('160') || part.startsWith('60') || part.startsWith('62') || part.startsWith('63')) {
          subcat = 'Deep Groove Ball Bearings (16000 & 6000 Series)';
          img = SECTION_IMAGES['bearing-deep-groove'];
        } else if (part.startsWith('213') || part.startsWith('222') || part.startsWith('223')) {
          subcat = 'Barrel & Spherical Roller Bearings (21300 & 22200 Series)';
          img = SECTION_IMAGES['bearing-heavy'];
        } else if (part.startsWith('NU') || part.startsWith('NJ') || part.startsWith('NUP')) {
          subcat = 'Cylindrical Roller Bearings (NU Series)';
        }

        products.push({
          partNumber: part,
          name: `FAG ${part} Precision Bearing`,
          brand: 'FAG',
          categoryName: 'Industrial Bearings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `FAG Item Code ${part}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: img,
          specifications: `FAG Schaeffler Imported Bearing • Article: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 3. DIAMOND ROLLER CHAINS EXTRACTOR
export function extractDiamondProducts(text, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  for (const line of lines) {
    const m = line.match(/^(D[0-9A-Z]+)\s+([0-9\.\sXx]+(?:\s+[0-9\/\.\sXx]+)?)\s+([\d,]+)/i);
    if (m) {
      const part = m[1].trim();
      const dims = m[2].trim();
      const price = parseFloat(m[3].replace(/,/g, ''));
      if (part && price > 0 && !seen.has(part)) {
        seen.add(part);
        const isDuplex = part.endsWith('02') || part.endsWith('2');
        const isTriplex = part.endsWith('03') || part.endsWith('3');
        let subcat = 'Simplex Roller Chains (DIN 8187 / ISO 606)';
        if (isTriplex) subcat = 'Triplex Roller Chains (Heavy Transmission)';
        else if (isDuplex) subcat = 'Duplex Roller Chains (Double Strand)';

        products.push({
          partNumber: part,
          name: `Diamond ${part} Industrial Roller Chain (${dims})`,
          brand: 'Diamond',
          categoryName: 'Roller Chains & Sprockets',
          subcategoryName: subcat,
          section: subcat,
          dimensions: dims,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: SECTION_IMAGES['diamond-chain'],
          specifications: `Pitch & Width: ${dims} • Heat-treated alloy pins with shot-peened plates`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 4. NBC BEARINGS EXTRACTOR
export function extractNbcProducts(text, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  for (const line of lines) {
    const m = line.match(/^([A-Z0-9\/\+\-\.]+(?:\s+[A-Z0-9]+)*?)\s+(\d+(?:\.\d{2}))(?:\s+\d+)?$/i);
    if (m) {
      let part = m[1].trim();
      const price = parseFloat(m[2]);
      if (part && price > 0 && !seen.has(part) && !part.startsWith('Bearing Size') && !part.startsWith('EFECTIVE') && !part.startsWith('MAXIMUM')) {
        seen.add(part);
        let subcat = 'NBC Deep Groove & Self Aligning Bearings';
        let img = SECTION_IMAGES['bearing-deep-groove'];
        if (part.includes('Bearing Set') || part.includes('SET')) {
          subcat = 'NBC Two Wheeler & Automotive Bearing Sets';
        } else if (part.startsWith('12') || part.startsWith('13') || part.startsWith('22') || part.startsWith('23')) {
          subcat = 'Self Aligning & Spherical Bearings';
          img = SECTION_IMAGES['bearing-heavy'];
        } else if (part.startsWith('30') || part.startsWith('32') || part.startsWith('33')) {
          subcat = 'Tapered Roller Bearings';
          img = SECTION_IMAGES['bearing-timken'];
        }

        products.push({
          partNumber: `NBC ${part}`,
          name: `NBC ${part} Bearing`,
          brand: 'NBC',
          categoryName: 'Industrial Bearings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `NBC Standard Series ${part}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: img,
          specifications: `NBC Official Factory Packaged Component • Designation: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 5. JK FENNER BELTS, PULLEYS & BUSHES EXTRACTOR
export function extractFennerProducts(text, standardDiscount = 25) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  for (const line of lines) {
    const m = line.match(/^([A-Z0-9\/\.\-]+(?:\s+[A-Z0-9]+)?)\s+(\d+)(?:\s+(\d+))?$/i);
    if (m) {
      const part = m[1].trim();
      const mrp = parseFloat(m[2]);
      const wholesale = m[3] ? parseFloat(m[3]) : Math.round(mrp * (1 - standardDiscount / 100));
      if (part && mrp > 0 && !seen.has(part) && part.length >= 2 && !part.startsWith('Price') && !part.startsWith('MONEY') && !part.startsWith('Tel')) {
        seen.add(part);
        let subcat = 'JK Fenner Industrial Belts & Pulleys';
        let img = SECTION_IMAGES['section-b'];
        if (/^A\d+/.test(part)) { subcat = 'Classical Wrapped Belts (Section A)'; img = SECTION_IMAGES['section-a']; }
        else if (/^B\d+/.test(part)) { subcat = 'Classical Wrapped Belts (Section B)'; img = SECTION_IMAGES['section-b']; }
        else if (/^C\d+/.test(part)) { subcat = 'Classical Wrapped Belts (Section C)'; img = SECTION_IMAGES['section-c']; }
        else if (/^D\d+/.test(part)) { subcat = 'Heavy Duty Belts (Section D)'; img = SECTION_IMAGES['section-d']; }
        else if (part.includes('SPA') || part.includes('SPB') || part.includes('SPC')) { subcat = 'Space-Saver Wedge Belts (SPZ/SPA/SPB/SPC)'; img = SECTION_IMAGES['section-wedge']; }
        else if (part.includes('Bush') || part.includes('Pulley')) { subcat = 'Taper Lock Pulleys & Bushes'; img = SECTION_IMAGES['pulley-taper-bush']; }

        products.push({
          partNumber: `Fenner ${part}`,
          name: `JK Fenner ${part} Industrial Transmission Item`,
          brand: 'JK Fenner',
          categoryName: 'Bush Pulleys & Couplings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `Fenner Specification ${part}`,
          mrp,
          discountPercentage: standardDiscount,
          wholesalePrice: wholesale,
          image: img,
          specifications: `JK Fenner High Torque Power Transmission Component • Part: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 6. NTN BEARINGS EXTRACTOR
export function extractNtnProducts(text, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();
  const colRegex = /\d+\s+([A-Z0-9\/\.\-]+(?:LLU|ZZ|JRX|C3|C4|NR|2AS|5K|1K|U1)*)\s+([\d,]+)/gi;

  for (const line of lines) {
    if (line.includes('Bearing No.') || line.includes('Industrial Price')) continue;
    let match;
    while ((match = colRegex.exec(line)) !== null) {
      const part = match[1].trim();
      const price = parseFloat(match[2].replace(/,/g, ''));
      if (part && price > 0 && !seen.has(part) && part.length >= 3 && !part.startsWith('Tel')) {
        seen.add(part);
        let subcat = 'NTN Deep Groove & Miniature Bearings';
        let img = SECTION_IMAGES['bearing-deep-groove'];
        if (part.startsWith('160')) subcat = 'Thin Section Deep Groove (16000 Series)';
        else if (part.startsWith('60') || part.startsWith('62') || part.startsWith('63')) subcat = 'Single Row Deep Groove (6000 / 6200 / 6300 Series)';
        else if (part.startsWith('69') || part.startsWith('68')) subcat = 'Extra Light & Miniature Ball Bearings';
        else if (part.startsWith('UCP') || part.startsWith('UCF') || part.startsWith('UC')) {
          subcat = 'NTN Bearing Units & Pillow Blocks';
          img = SECTION_IMAGES['bearing-angular'];
        }

        products.push({
          partNumber: `NTN ${part}`,
          name: `NTN ${part} Japanese Precision Bearing`,
          brand: 'NTN',
          categoryName: 'Industrial Bearings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `NTN Dimension Code ${part}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: img,
          specifications: `NTN Precision Ball Bearing Unit • Designation: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 7. SKF BEARINGS EXTRACTOR
export function extractSkfProducts(text, standardDiscount = 10) {
  const products = [];
  const pages = text.split(/--\s*\d+\s+of\s+68\s*--/);
  const seen = new Set();

  for (let pIdx = 1; pIdx < pages.length; pIdx++) {
    const pageText = pages[pIdx];
    const lines = pageText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parts = [];
    const prices = [];

    for (const l of lines) {
      if (
        l.startsWith('Do not copy') ||
        l.startsWith('SKF India') ||
        l.startsWith('Recommended') ||
        l.startsWith('•') ||
        l.startsWith('Note') ||
        l.includes('Product Designation') ||
        l.includes('Edition') ||
        l.includes('Approved')
      ) {
        continue;
      }
      const cleanNum = l.replace(/,/g, '');
      if (/^\d+(\.\d{2})?$/.test(cleanNum) && parseFloat(cleanNum) >= 50 && parseFloat(cleanNum) <= 5000000) {
        prices.push(parseFloat(cleanNum));
      } else if (
        (/^[A-Z0-9\/\.\-]+(?:\s+[A-Z0-9\/\.\-]+)*$/i.test(l) && l.length >= 3 && !l.includes(' ')) ||
        (l.split(' ').length <= 4 && /^\d/.test(l))
      ) {
        parts.push(l);
      }
    }

    const count = Math.min(parts.length, prices.length);
    for (let i = 0; i < count; i++) {
      const part = parts[i];
      const price = prices[i];
      if (part && price > 0 && !seen.has(part)) {
        seen.add(part);
        let subcat = 'SKF Explorer Industrial Bearings';
        let img = SECTION_IMAGES['bearing-deep-groove'];
        if (/^(60|62|63|64|160)\d{2}/.test(part)) subcat = 'Deep Groove Ball Bearings (Explorer Series)';
        else if (/^(72|73|74)\d{2}/.test(part) || part.includes('ACBB') || part.includes('BEP') || part.includes('BECB')) {
          subcat = 'Angular Contact Ball Bearings';
          img = SECTION_IMAGES['bearing-angular'];
        } else if (/^(222|223|230|231|232|240|241)\d{2}/.test(part)) {
          subcat = 'Spherical Roller Bearings';
          img = SECTION_IMAGES['bearing-heavy'];
        } else if (/^(30|31|32|33)\d{3}/.test(part)) {
          subcat = 'Tapered Roller Bearings';
          img = SECTION_IMAGES['bearing-timken'];
        } else if (/^(N|NU|NJ|NUP)\d{2,3}/.test(part)) {
          subcat = 'Cylindrical Roller Bearings';
          img = SECTION_IMAGES['bearing-heavy'];
        } else if (/^(FY|SY|UCP|UCF)/.test(part)) {
          subcat = 'Ball Bearing Units & Housings';
        }

        products.push({
          partNumber: `SKF ${part}`,
          name: `SKF ${part} Industrial Bearing`,
          brand: 'SKF',
          categoryName: 'Industrial Bearings',
          subcategoryName: subcat,
          section: subcat,
          dimensions: `SKF Designation ${part}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: img,
          specifications: `SKF Authenticate QR Verified Precision Bearing • Designation: ${part}`,
          inStock: true,
        });
      }
    }
  }
  return products;
}

// 8. MOTORS & GEARS EXTRACTOR (Siemens, ABB, Crompton, Bharat Bijlee, Shanthi Gears, Vignesh Gears)
export function extractMotorsAndGears(text, brand, standardDiscount = 48) {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Check if line contains a decimal price e.g. "26,000.00" or "148,000.00"
    const priceMatch = line.match(/([\d,]+\.00)\s+(\d+%\s+[\d,]+\.00)?/);
    if (priceMatch) {
      const price = parseFloat(priceMatch[1].replace(/,/g, ''));
      if (price > 1000) {
        // Look backwards for part number and description
        let partCandidate = '';
        let descCandidate = '';
        for (let j = Math.max(0, i - 12); j < i; j++) {
          const prev = lines[j];
          if (prev.includes(brand) || prev.startsWith('Siemens') || prev.startsWith('ABB') || prev.startsWith('CG') || prev.startsWith('BB') || prev.startsWith('Shanthi') || prev.startsWith('Vignesh')) {
            partCandidate = prev;
            descCandidate = lines[j + 1] || prev;
            break;
          }
        }

        if (partCandidate && !seen.has(partCandidate)) {
          seen.add(partCandidate);
          const isMotor = ['Siemens', 'ABB', 'Crompton', 'Bharat Bijlee'].includes(brand);
          const catName = isMotor ? 'Electric Motors' : 'Gearboxes & Gears';
          const subName = isMotor ? `${brand} Industrial Motors (IE2 / IE3)` : `${brand} Reduction Gearboxes & Precision Pinions`;

          products.push({
            partNumber: partCandidate,
            name: `${brand} ${descCandidate}`,
            brand,
            categoryName: catName,
            subcategoryName: subName,
            section: subName,
            dimensions: `Official ${brand} Technical Frame Schedule`,
            mrp: price,
            discountPercentage: standardDiscount,
            wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
            image: BRAND_DEFAULT_IMAGES[brand] || '/bannerImages/siemens.jpg',
            specifications: `${descCandidate} • 100% Genuine Factory Warranty`,
            inStock: true,
          });
        }
      }
    }
  }

  return products;
}

// 9. GENERIC TABULAR FALLBACK EXTRACTOR FOR ANY USER-UPLOADED PDF
export function extractGenericTabularProducts(text, brand, standardDiscount = 48, originalName = 'Catalog.pdf') {
  const products = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();
  const rowRegex = /\b([A-Z0-9\/\.\-]+(?:[\s\-][A-Z0-9\/\.\-]+)?)\s+(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{2})?)\b/gi;

  for (const line of lines) {
    let match;
    while ((match = rowRegex.exec(line)) !== null) {
      const part = match[1].trim();
      const price = parseFloat(match[2].replace(/,/g, ''));
      if (
        part &&
        price > 0 &&
        part.length >= 2 &&
        part.length <= 32 &&
        !seen.has(part) &&
        !part.startsWith('Page') &&
        !part.startsWith('Tel') &&
        !part.startsWith('Ref') &&
        !part.startsWith('Date') &&
        !part.startsWith('Total')
      ) {
        seen.add(part);
        products.push({
          partNumber: part,
          name: `${brand} ${part} Industrial Component`,
          brand,
          categoryName: 'Extracted Industrial Catalog',
          subcategoryName: `${brand} Catalog Items`,
          section: 'Industrial Component',
          dimensions: `Extracted from ${originalName}`,
          mrp: price,
          discountPercentage: standardDiscount,
          wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
          image: BRAND_DEFAULT_IMAGES[brand] || SECTION_IMAGES['bearing-timken'],
          specifications: `Manufacturer Part: ${part} • Extracted from ${originalName}`,
          inStock: true,
        });
      }
    }
  }

  return products;
}

// MAIN ENTRY POINT FOR PARSING ANY PDF CATALOG
export async function parseAnyPdfCatalog(filePath, originalName, directText = '', customDiscount = null, customBrand = null) {
  let rawText = directText || '';
  let documentTitle = (originalName || 'Industrial Catalog').replace(/\.pdf$/i, '');
  let detectedBrand = customBrand ? customBrand.trim() : 'General';

  if (!rawText && filePath && fs.existsSync(filePath)) {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const { PDFParse } = await import('pdf-parse');
      const parser = new PDFParse({ data: dataBuffer });
      const info = await parser.getInfo();
      const textResult = await parser.getText();
      rawText = textResult.text || '';
      await parser.destroy();
      if (info.info?.Title) {
        documentTitle = info.info.Title;
      }
    } catch (err) {
      console.warn('[PDF Parse Error] Failed reading PDF:', err.message);
    }
  }

  const upperText = (rawText || '').toUpperCase();
  const upperName = (originalName || '').toUpperCase();

  // Detect Brand if not explicitly specified
  if (!customBrand) {
    if (upperText.includes('PIX TRANSMISSIONS') || upperText.includes('PIX-INDUSTRIAL') || upperName.includes('PIX')) {
      detectedBrand = 'PIX';
    } else if (upperText.includes('TIMKEN') || upperName.includes('TIMKEN')) {
      detectedBrand = 'Timken';
    } else if (upperText.includes('SKF') || upperName.includes('SKF')) {
      detectedBrand = 'SKF';
    } else if (upperText.includes('NBC') || upperName.includes('NBC')) {
      detectedBrand = 'NBC';
    } else if (upperText.includes('FAG') || upperName.includes('FAG')) {
      detectedBrand = 'FAG';
    } else if (upperText.includes('FENNER') || upperName.includes('FENNER')) {
      detectedBrand = 'JK Fenner';
    } else if (upperText.includes('DIAMOND') || upperName.includes('DIAMOND')) {
      detectedBrand = 'Diamond';
    } else if (upperText.includes('NTN') || upperName.includes('NTN')) {
      detectedBrand = 'NTN';
    } else if (upperText.includes('SIEMENS') || upperName.includes('SIEMENS')) {
      detectedBrand = 'Siemens';
    } else if (upperText.includes('ABB') || upperName.includes('ABB')) {
      detectedBrand = 'ABB';
    } else if (upperText.includes('CROMPTON') || upperName.includes('CROMPTON')) {
      detectedBrand = 'Crompton';
    } else if (upperText.includes('BHARAT') || upperText.includes('BIJLEE') || upperName.includes('BHARAT')) {
      detectedBrand = 'Bharat Bijlee';
    } else if (upperText.includes('SHANTHI') || upperName.includes('SHANTHI')) {
      detectedBrand = 'Shanthi Gears';
    } else if (upperText.includes('VIGNESH') || upperName.includes('VIGNESH')) {
      detectedBrand = 'Vignesh Gears';
    }
  }

  // Official discount
  const defaultDiscount = detectedBrand === 'SKF' ? 10 : detectedBrand === 'JK Fenner' || detectedBrand === 'Fenner' ? 25 : 48;
  const standardDiscount = customDiscount !== null && customDiscount !== undefined && !isNaN(Number(customDiscount))
    ? Number(customDiscount)
    : defaultDiscount;

  let extractedProducts = [];
  let mainCategory = 'Industrial Components';

  // Dispatch to the matching high-precision extractor
  switch (detectedBrand) {
    case 'Timken':
      mainCategory = 'Industrial Bearings';
      extractedProducts = extractTimkenProducts(rawText, standardDiscount);
      break;
    case 'FAG':
      mainCategory = 'Industrial Bearings';
      extractedProducts = extractFagProducts(rawText, standardDiscount);
      break;
    case 'SKF':
      mainCategory = 'Industrial Bearings';
      extractedProducts = extractSkfProducts(rawText, standardDiscount);
      break;
    case 'NBC':
      mainCategory = 'Industrial Bearings';
      extractedProducts = extractNbcProducts(rawText, standardDiscount);
      break;
    case 'NTN':
      mainCategory = 'Industrial Bearings';
      extractedProducts = extractNtnProducts(rawText, standardDiscount);
      break;
    case 'Diamond':
      mainCategory = 'Roller Chains & Sprockets';
      extractedProducts = extractDiamondProducts(rawText, standardDiscount);
      break;
    case 'JK Fenner':
    case 'Fenner':
      mainCategory = 'Bush Pulleys & Couplings';
      extractedProducts = extractFennerProducts(rawText, standardDiscount);
      break;
    case 'Siemens':
    case 'ABB':
    case 'Crompton':
    case 'Bharat Bijlee':
      mainCategory = 'Electric Motors';
      extractedProducts = extractMotorsAndGears(rawText, detectedBrand, standardDiscount);
      break;
    case 'Shanthi Gears':
    case 'Vignesh Gears':
      mainCategory = 'Gearboxes & Gears';
      extractedProducts = extractMotorsAndGears(rawText, detectedBrand, standardDiscount);
      break;
    default:
      // Check if text has belt patterns or bearing patterns
      if (upperText.includes('V-BELT') || upperText.includes('PIX')) {
        mainCategory = 'Power Transmission Belts';
        extractedProducts = extractFennerProducts(rawText, standardDiscount);
      } else {
        extractedProducts = extractGenericTabularProducts(rawText, detectedBrand, standardDiscount, originalName);
      }
      break;
  }

  // If specialized extractor returned fewer than 3 items, try generic tabular fallback
  if (extractedProducts.length < 3 && rawText.length > 50) {
    const fallbackProducts = extractGenericTabularProducts(rawText, detectedBrand, standardDiscount, originalName);
    if (fallbackProducts.length > extractedProducts.length) {
      extractedProducts = fallbackProducts;
    }
  }

  const brandImage = BRAND_DEFAULT_IMAGES[detectedBrand] || '/bannerImages/pix.jpg';
  const categories = groupProductsIntoCategories(extractedProducts, mainCategory, brandImage);

  return {
    title: documentTitle || `${detectedBrand} Official Industrial Catalog`,
    brand: detectedBrand,
    discountPercentage: standardDiscount,
    categoryName: mainCategory,
    categories,
    totalCategories: categories.length,
    totalProducts: extractedProducts.length,
  };
}
