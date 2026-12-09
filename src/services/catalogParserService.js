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
    // Format: "D04B01  6.0 x 2.8  1690  5150  33" or "D06101  9.53 x 5.72  3/8 x 7/32  596  1822  21  32"
    const m = line.match(/^(D[0-9A-Z]+)\s+([^\t]+?)\s+([\d,]+(?:\.\d{2})?)(?:\s+[\d,\.]+)*$/i);
    const tabParts = line.split(/\t+/).map((s) => s.trim()).filter(Boolean);
    let part = '';
    let dims = '';
    let price = 0;

    if (tabParts.length >= 3 && /^D[0-9A-Z]+$/i.test(tabParts[0])) {
      part = tabParts[0].toUpperCase();
      const dimParts = [];
      for (let i = 1; i < tabParts.length; i++) {
        const cleanNum = tabParts[i].replace(/,/g, '');
        if (/^\d+(\.\d{1,2})?$/.test(cleanNum)) {
          price = parseFloat(cleanNum);
          break;
        }
        dimParts.push(tabParts[i]);
      }
      dims = dimParts.join(' • ');
    } else if (m) {
      part = m[1].trim().toUpperCase();
      dims = m[2].trim();
      price = parseFloat(m[3].replace(/,/g, ''));
    }

    if (part && price > 0 && !seen.has(part)) {
      seen.add(part);
      const isDuplex = part.endsWith('02') || part.endsWith('2');
      const isTriplex = part.endsWith('03') || part.endsWith('3');
      let subcat = 'Simplex Roller Chains (DIN 8187 / ISO 606)';
      if (isTriplex) subcat = 'Triplex Roller Chains (Heavy Transmission)';
      else if (isDuplex) subcat = 'Duplex Roller Chains (Double Strand)';

      products.push({
        partNumber: part,
        name: `Diamond ${part} Industrial Roller Chain (${dims || 'Standard Pitch'})`,
        brand: 'Diamond',
        categoryName: 'Roller Chains & Sprockets',
        subcategoryName: subcat,
        section: subcat,
        dimensions: dims || part,
        mrp: price,
        discountPercentage: standardDiscount,
        wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
        image: SECTION_IMAGES['diamond-chain'],
        specifications: `Pitch & Width: ${dims || part} • Heat-treated alloy pins with shot-peened plates`,
        inStock: true,
      });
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

  const skipLineRegex =
    /^(Price List|15th April|\+91|MONEY|Gain more|V-Belts|.*JK Transpower|all general|satisfactory|selection|different|l\s|120"|Minimum|Note:|Local Taxes|All prices|HSN Code|Apple Enterprise|PADDY|RUBBER|Ahmedabad:|Bangalore:|Indore:|Jaipur:|Kanpur:|Kochi:|Kolkata:|Ludhiana:|Madurai:|Navi Mumbai:|New Delhi:|Hyderabad:|BRANCHES:|Corporate|Khivraj|480,|Tel:|Email:|Web:|Registered|3,|Kochadai|Fax:|APRIL\/|--\s*\d+\s+of\s+\d+\s*--|0$)/i;

  const classifyFennerItem = (part) => {
    if (/^AX\d/i.test(part)) return { subcat: 'Raw Edge Cogged Belts (AX Section)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-a'] };
    if (/^BX\d/i.test(part)) return { subcat: 'Raw Edge Cogged Belts (BX Section)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-b'] };
    if (/^CX\d/i.test(part)) return { subcat: 'Raw Edge Cogged Belts (CX Section)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-c'] };
    if (/^A\d/i.test(part)) return { subcat: 'Classical Wrapped V-Belts (Section A)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-a'] };
    if (/^B\d/i.test(part)) return { subcat: 'Classical Wrapped V-Belts (Section B)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-b'] };
    if (/^C\d/i.test(part)) return { subcat: 'Classical Wrapped V-Belts (Section C)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-c'] };
    if (/^D\d/i.test(part)) return { subcat: 'Heavy Duty Wrapped V-Belts (Section D)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-d'] };
    if (/^E\d/i.test(part)) return { subcat: 'Giant Drive Wrapped V-Belts (Section E)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-e'] };
    if (/^SPZX/i.test(part)) return { subcat: 'Cogged Narrow Wedge Belts (SPZX)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPAX/i.test(part)) return { subcat: 'Cogged Narrow Wedge Belts (SPAX)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPBX/i.test(part)) return { subcat: 'Cogged Narrow Wedge Belts (SPBX)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPCX/i.test(part)) return { subcat: 'Cogged Narrow Wedge Belts (SPCX)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPZ/i.test(part)) return { subcat: 'Space-Saver Wedge Belts (SPZ)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPA/i.test(part)) return { subcat: 'Space-Saver Wedge Belts (SPA)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPB/i.test(part)) return { subcat: 'Space-Saver Wedge Belts (SPB)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^SPC/i.test(part)) return { subcat: 'Space-Saver Wedge Belts (SPC)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^(3VX|5VX)/i.test(part)) return { subcat: 'Cogged Deep Wedge Belts (3VX / 5VX)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-heavy'] };
    if (/^(3V|5V|8V)/i.test(part)) return { subcat: 'Heavy Deep Wedge Belts (3V / 5V / 8V)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-heavy'] };
    if (/^(AA|BB|CC)/i.test(part)) return { subcat: 'Hexagonal Double V-Belts (AA / BB / CC)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-b'] };
    if (/^(PJ|PK|PL|PM)\b/i.test(part)) return { subcat: 'Poly-V Multi-Ribbed Belts (PJ / PK / PL / PM)', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-wedge'] };
    if (/^(11A|13A|15A|17A|20A|MX|TX)/i.test(part)) return { subcat: 'Automotive & Timing Raw Edge Belts', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-a'] };
    if (/^\d{4}$/i.test(part)) return { subcat: 'FHP Fractional Horsepower Belts', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-a'] };
    if (/^(Q|R|\d+X)/i.test(part)) return { subcat: 'Variable Speed & Special Transmission Belts', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-b'] };
    if (/bush|pulley|f80|hrc|^\d{3}\s*x\s*\d/i.test(part)) return { subcat: 'Taper Lock Pulleys, Bushes & Couplings', catName: 'Bush Pulleys & Couplings', img: SECTION_IMAGES['pulley-taper-bush'] };
    return { subcat: 'JK Fenner Industrial Belts & Drives', catName: 'Power Transmission Belts', img: SECTION_IMAGES['section-b'] };
  };

  for (const line of lines) {
    if (skipLineRegex.test(line)) continue;

    let part = '';
    let dims = '';
    let mrp = 0;

    // 1) 8V multi-column: "8V1000 25N-2540 100.0 2540 4199"
    const m8v = line.match(/^(8V\d+(?:\.\d+)?)\s+(\S+)\s+[\d.]+\s+([\d.]+)\s+(\d+(?:\.\d+)?)$/i);
    if (m8v) {
      part = m8v[1].toUpperCase();
      dims = `${m8v[2]} • Length ${m8v[3]} mm`;
      mrp = parseFloat(m8v[4]);
    }

    // 2) 3-token classical / raw-edge cogged belt: "A18 493 219" (Code, Pitch Length mm, MRP)
    if (!part) {
      const m3 = line.match(/^([ABCDE]X?\d+(?:\.\d+)?)\s+(\d{3,5})\s+(\d+(?:\.\d+)?)$/i);
      if (m3) {
        part = m3[1].toUpperCase();
        dims = `Pitch Length: ${m3[2]} mm`;
        mrp = parseFloat(m3[3]);
      }
    }

    // 3) Space-separated belt code + MRP: "SPA 1450 626", "SPC 2000 2088", "PJ 483 35", "PL 1270 218"
    if (!part) {
      const mSp = line.match(/^((?:SP[ABCZ]X?|P[JKLM]|3VX?|5VX?|8V|[ABCDE]X?)\s+\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/i);
      if (mSp) {
        part = mSp[1].replace(/\s+/g, ' ').toUpperCase();
        dims = `JK Fenner ${part}`;
        mrp = parseFloat(mSp[2]);
      }
    }

    // 4) Single-token code + MRP: "SPZ600 239", "3VX200 208.00", "2170 95", "11A1092 454", "Q1140REL 845"
    if (!part) {
      const m2 = line.match(/^([A-Z0-9][A-Z0-9\.\-\/]{1,20})\s+(\d+(?:\.\d+)?)$/i);
      if (m2) {
        part = m2[1].toUpperCase();
        dims = `JK Fenner Specification ${part}`;
        mrp = parseFloat(m2[2]);
      }
    }

    if (part && mrp > 0 && !seen.has(part)) {
      seen.add(part);
      const { subcat, catName, img } = classifyFennerItem(part);
      const wholesale = Math.round(mrp * (1 - standardDiscount / 100));

      products.push({
        partNumber: `Fenner ${part}`,
        name: `JK Fenner ${part} (${subcat})`,
        brand: 'JK Fenner',
        categoryName: catName,
        subcategoryName: subcat,
        section: subcat,
        dimensions: dims,
        mrp,
        discountPercentage: standardDiscount,
        wholesalePrice: wholesale,
        image: img,
        specifications: `JK Fenner Official Price List • ${subcat} • ${dims}`,
        inStock: true,
      });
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
  const rawPages = String(text || '').split(/--\s*\d+\s+of\s+\d+\s*--/);
  const pages = rawPages.length > 1 ? rawPages.slice(1) : rawPages;
  const seen = new Set();

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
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

  // Fallback for single-line SKF tables (e.g. "6205-2RSH  520.00" or "6205-2RSH  Deep Groove  520")
  if (products.length === 0) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (/^(page|skf|designation|product|mrp|note|total|edition)/i.test(line)) continue;
      const m = line.match(/^([A-Z0-9][A-Z0-9\/\.\-\+]{2,24})\s+(?:.*?\s+)?(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:\/-)?$/i);
      if (m) {
        const part = m[1].trim();
        const price = parseFloat(m[2].replace(/,/g, ''));
        if (part && price >= 20 && !seen.has(part)) {
          seen.add(part);
          products.push({
            partNumber: `SKF ${part}`,
            name: `SKF ${part} Industrial Bearing`,
            brand: 'SKF',
            categoryName: 'Industrial Bearings',
            subcategoryName: 'SKF Explorer Industrial Bearings',
            section: 'SKF Explorer Industrial Bearings',
            dimensions: `SKF Designation ${part}`,
            mrp: price,
            discountPercentage: standardDiscount,
            wholesalePrice: Math.round(price * (1 - standardDiscount / 100)),
            image: SECTION_IMAGES['bearing-deep-groove'],
            specifications: `SKF Authenticate QR Verified Precision Bearing • Designation: ${part}`,
            inStock: true,
          });
        }
      }
    }
  }
  return products;
}

// 8. MOTORS & GEARS EXTRACTOR (Siemens, ABB, Crompton, Bharat Bijlee, Shanthi Gears, Vignesh Gears)
export function extractMotorsAndGears(text, brand, standardDiscount = 48) {
  const products = [];
  // Normalize wrapped decimals like "118,000.0\n0" -> "118,000.00"
  const normalizedText = String(text || '').replace(/(\d[\d,]*\.\d)\s*\r?\n\s*(\d)\b/g, '$1$2');
  const lines = normalizedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();

  const headerPrefixes = /^(STANDARDS:|BRAND:|TAXATION:|DISPATCH:|VERIFICATION:|BALUMUNI|SIEMENS INDUSTRIAL|ABB LTD|CROMPTON GREAVES|BHARAT BIJLEE|SHANTHI GEARS|VIGNESH GEARS|Official |Part Number)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const priceMatch = line.match(/([\d,]+\.\d{2})\s+(\d+%\s+[\d,]+\.\d{2})?/);
    if (priceMatch) {
      const price = parseFloat(priceMatch[1].replace(/,/g, ''));
      if (price >= 500) {
        let partCandidate = '';
        let descCandidate = '';
        for (let j = Math.max(0, i - 14); j < i; j++) {
          const prev = lines[j];
          if (headerPrefixes.test(prev)) continue;
          if (/^(Siemens\s+1LE7|ABB\s+M2BAX|CG\s+[\d\.]+|BB\s+Synchrovert|Shanthi\s+(?:Worm|Helical|Bevel)|Vignesh\s+(?:Spur|Helical|Bevel|Internal))/i.test(prev)) {
            const nextLine = lines[j + 1] || '';
            const isWrappedPart = /^(\d+(?:\.\d+)?kW|[\d\.]+["']|\d+:\d+|\d+T|Bevel-Helical|\d+M)/i.test(nextLine);
            partCandidate = isWrappedPart ? `${prev} ${nextLine}`.trim() : prev;
            const descStart = isWrappedPart ? j + 2 : j + 1;
            descCandidate = lines.slice(descStart, Math.min(descStart + 2, i)).join(' ').trim() || partCandidate;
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
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();
  const stopWords = /^(page|tel|fax|email|web|ref|date|total|gst|taxation|dispatch|hsn|hours|verification|standards|brand|balumuni|ratio|efficiency|frame|speed|sl|no|sr|s\.no|mrp|price|rate|item|product|description|part|code|discount|terms|conditions)$/i;
  const headerLineRegex = /^(sl\.?\s*no|sr\.?\s*no|part\s*(no|number|#)|item\s*(code|name)|product\s*name|description|mrp|price\s*list|page\s*\d+|--\s*\d+\s+of\s+\d+\s*--)/i;

  const pushProduct = (part, name, price, specs = '') => {
    const cleanPart = String(part || '').trim();
    if (!cleanPart || cleanPart.length < 2 || cleanPart.length > 48 || stopWords.test(cleanPart)) return;
    const key = cleanPart.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const mrpVal = Number(price) || 0;
    const wholesale = mrpVal > 0 ? Math.round(mrpVal * (1 - standardDiscount / 100)) : 0;
    products.push({
      partNumber: cleanPart,
      name: name || (brand && brand !== 'General' ? `${brand} ${cleanPart}` : cleanPart),
      brand: brand || 'General',
      categoryName: 'Extracted Industrial Catalog',
      subcategoryName: `${brand && brand !== 'General' ? brand : 'Catalog'} Items`,
      section: `${brand && brand !== 'General' ? brand : 'Catalog'} Items`,
      dimensions: specs || `Extracted from ${originalName}`,
      mrp: mrpVal,
      discountPercentage: standardDiscount,
      wholesalePrice: wholesale,
      image: BRAND_DEFAULT_IMAGES[brand] || SECTION_IMAGES['bearing-timken'],
      specifications: specs || `Manufacturer Part: ${cleanPart} • Extracted from ${originalName}`,
      inStock: true,
    });
  };

  // Pass 1: Structured multi-column / line-end price rows
  for (const line of lines) {
    if (headerLineRegex.test(line)) continue;

    // Split by tabs or 2+ spaces first (preserves table columns)
    const cols = line.split(/\t+|\s{2,}/).map((c) => c.trim()).filter(Boolean);
    if (cols.length >= 2) {
      let priceVal = 0;
      let priceColIdx = -1;
      for (let i = cols.length - 1; i >= 1; i--) {
        const cleaned = cols[i].replace(/^(?:INR|Rs\.?|₹)\s*/i, '').replace(/\s*\/-$/, '').replace(/,/g, '').trim();
        if (/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
          const n = parseFloat(cleaned);
          if (n > 0 && n <= 10000000) {
            priceVal = n;
            priceColIdx = i;
            break;
          }
        }
      }

      if (priceColIdx >= 1 && priceVal > 0) {
        const startIdx = /^\d{1,4}[\.\)]?$/.test(cols[0]) && cols.length >= 3 ? 1 : 0;
        const partToken = cols[startIdx];
        const descCols = cols.slice(startIdx + 1, priceColIdx);
        const descText = descCols.join(' • ');
        const fullName = descText
          ? `${brand && brand !== 'General' ? `${brand} ` : ''}${partToken} - ${descText}`.slice(0, 140)
          : `${brand && brand !== 'General' ? `${brand} ` : ''}${partToken}`;
        pushProduct(partToken, fullName, priceVal, descText);
        continue;
      }
    }

    // Single-line pattern: optional serial #, part code, optional middle text, trailing price
    const lineMatch = line.match(
      /^(?:\d{1,4}[\.\)]\s+)?([A-Z0-9][A-Z0-9\/\.\-\+]{1,28})(?:\s+(.+?))?\s+(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:\/-)?$/i
    );
    if (lineMatch) {
      const part = lineMatch[1].trim();
      const midDesc = (lineMatch[2] || '').trim();
      const price = parseFloat(lineMatch[3].replace(/,/g, ''));
      if (price > 0 && !/^\d+$/.test(part)) {
        const fullName = midDesc
          ? `${brand && brand !== 'General' ? `${brand} ` : ''}${part} - ${midDesc}`.slice(0, 140)
          : `${brand && brand !== 'General' ? `${brand} ` : ''}${part} Industrial Component`;
        pushProduct(part, fullName, price, midDesc);
        continue;
      }
    }

    // Inline multi-pair pattern (e.g. two columns on one PDF line)
    const rowRegex = /\b([A-Z0-9\/\.\-]+(?:[\s\-][A-Z0-9\/\.\-]+)?)\s+(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{2})?)\b/gi;
    let match;
    while ((match = rowRegex.exec(line)) !== null) {
      const part = match[1].trim();
      const price = parseFloat(match[2].replace(/,/g, ''));
      if (part && price > 0) {
        pushProduct(part, `${brand && brand !== 'General' ? `${brand} ` : ''}${part} Industrial Component`, price);
      }
    }
  }

  // Pass 2: If no priced rows matched at all (e.g., technical specification / non-MRP PDF), extract catalog item lines
  if (products.length === 0) {
    for (const line of lines) {
      if (headerLineRegex.test(line) || line.length < 4 || line.length > 160) continue;
      if (/^(note|terms|conditions|copyright|all rights|address|phone|email|http|www\.|gstin|cin)/i.test(line)) continue;
      const tokens = line.split(/\s+/);
      const first = tokens[0];
      if (/[A-Z0-9]/i.test(first) && tokens.length >= 1 && !stopWords.test(first)) {
        const part = first.length >= 2 && /[0-9]/.test(first) ? first : `ITEM-${products.length + 1}`;
        pushProduct(part, line.slice(0, 140), 0, line);
        if (products.length >= 500) break;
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
    case 'PIX':
      mainCategory = 'Power Transmission Belts';
      extractedProducts = extractFennerProducts(rawText, standardDiscount).map((p) => ({
        ...p,
        partNumber: p.partNumber.replace(/^Fenner\s+/i, ''),
        name: p.name.replace(/^JK Fenner\s+/i, 'PIX '),
        brand: 'PIX',
        categoryName: 'Power Transmission Belts',
        specifications: p.specifications.replace(/JK Fenner/gi, 'PIX Transmissions'),
      }));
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
