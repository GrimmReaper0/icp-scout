import http from 'node:http';

const SITES = [
  {
    domain: 'sunbirdbotanics.co',
    pages: {
      '/': `<!doctype html><html><head>
        <title>Sunbird Botanics | Skincare made in Singapore</title>
        <meta property="og:site_name" content="Sunbird Botanics">
        <meta name="description" content="An independent Singapore skincare brand making gentle, refillable botanical essentials.">
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"OnlineStore","name":"Sunbird Botanics","url":"https://sunbirdbotanics.co","description":"Independent direct-to-consumer skincare and beauty brand.","address":{"@type":"PostalAddress","addressLocality":"Singapore","addressCountry":"SG"},"telephone":"+65 6123 4567","sameAs":["https://instagram.com/sunbirdbotanics"]}</script>
        <script src="https://cdn.shopify.com/shopifycloud/storefront.js"></script>
        <script src="https://static.klaviyo.com/onsite/js/klaviyo.js"></script>
      </head><body>
        <nav><a href="/about">Our story</a><a href="/contact">Contact</a></nav>
        <main><h1>Small-batch skincare, made for tropical skin.</h1><p>Sunbird Botanics is an independent direct-to-consumer beauty brand based in Singapore. We formulate gentle cleansers, serums, and refillable moisturisers.</p></main>
      </body></html>`,
      '/about': `<!doctype html><html><head><title>Our story | Sunbird Botanics</title></head><body><h1>Born in Singapore</h1><p>We started Sunbird to make evidence-led skincare feel less clinical and less wasteful. Every product ships directly from our Singapore studio.</p><a href="/contact">Talk to us</a></body></html>`,
      '/contact': `<!doctype html><html><head><title>Contact | Sunbird Botanics</title></head><body><h1>Contact</h1><p>Retail and collaboration enquiries: <a href="mailto:hello@sunbirdbotanics.co">hello@sunbirdbotanics.co</a></p></body></html>`,
    },
  },
  {
    domain: 'mossandmirth.sg',
    pages: {
      '/': `<!doctype html><html><head>
        <title>Moss & Mirth — Singapore home rituals</title>
        <meta name="description" content="Singapore-made candles, soaps, and slow-living gifts sold online.">
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Store","name":"Moss & Mirth","address":{"@type":"PostalAddress","addressLocality":"Singapore","addressCountry":"SG"}}</script>
        <script src="https://cdn.shopify.com/s/files/theme.js"></script>
      </head><body><a href="/about">About</a><a href="/contact">Contact</a><h1>Everyday rituals, made slowly.</h1><p>An independent Singapore brand for candles, botanical soaps, and thoughtful home gifts.</p></body></html>`,
      '/about': `<!doctype html><html><head><title>About Moss & Mirth</title></head><body><p>We are a small direct-to-consumer studio in Singapore producing home fragrance and body products.</p></body></html>`,
      '/contact': `<!doctype html><html><head><title>Contact Moss & Mirth</title></head><body><a href="mailto:studio@mossandmirth.sg">studio@mossandmirth.sg</a></body></html>`,
    },
  },
  {
    domain: 'northlinelabs.co.uk',
    pages: {
      '/': `<!doctype html><html><head>
        <title>Northline Labs | Cosmetic formulation partner</title>
        <meta name="description" content="A London laboratory helping established brands formulate cosmetic products.">
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Northline Labs","address":{"@type":"PostalAddress","addressLocality":"London","addressCountry":"GB"}}</script>
        <script src="https://assets-global.website-files.com/webflow.js"></script>
      </head><body><a href="/contact">Contact</a><h1>Cosmetic formulation for established brands.</h1><p>Northline Labs is a B2B product development and testing laboratory in London.</p></body></html>`,
      '/contact': `<!doctype html><html><head><title>Contact Northline Labs</title></head><body><a href="mailto:projects@northlinelabs.co.uk">projects@northlinelabs.co.uk</a></body></html>`,
    },
  },
  {
    domain: 'pixelfoundry.agency',
    pages: {
      '/': `<!doctype html><html><head>
        <title>PixelFoundry | Shopify agency Singapore</title>
        <meta name="description" content="A Singapore ecommerce agency building Shopify stores for beauty brands.">
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"PixelFoundry Agency","address":{"@type":"PostalAddress","addressLocality":"Singapore","addressCountry":"SG"}}</script>
        <script src="https://cdn.shopify.com/shopifycloud/agency-demo.js"></script>
      </head><body><a href="/contact">Contact</a><h1>Shopify design agency for ambitious beauty companies.</h1><p>We are an ecommerce development agency and consultancy based in Singapore.</p></body></html>`,
      '/contact': `<!doctype html><html><head><title>Contact PixelFoundry</title></head><body><a href="mailto:newbusiness@pixelfoundry.agency">newbusiness@pixelfoundry.agency</a></body></html>`,
    },
  },
];

/** @param {Record<string, string>} pages */
function createServer(pages) {
  const server = http.createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://demo.local').pathname;
    if (path === '/robots.txt') {
      response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('User-agent: *\nAllow: /\n');
      return;
    }
    const page = pages[path];
    if (!page) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    response.end(page);
  });
  return server;
}

export async function startDemoSites() {
  const running = [];
  for (const site of SITES) {
    const server = createServer(site.pages);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Could not start demo site.');
    running.push({ server, domain: site.domain, url: `http://127.0.0.1:${address.port}/` });
  }
  return {
    sites: running.map(({ domain, url }) => ({ domain, url })),
    async close() {
      await Promise.all(
        running.map(({ server }) => new Promise((resolve) => server.close(() => resolve()))),
      );
    },
  };
}
