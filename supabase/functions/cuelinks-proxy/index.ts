import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const CUELINKS_API_TOKEN = 'bGljVjEjxry3whmc2-6BfBBItyfGLcyMkK96umS-o0A';
const SCRAPER_API_KEY = '84efaffc6b1d8cda5bf9ae97e0bf9e17';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } })
  }

  try {
    const { url, platform } = await req.json()

    if (!url) {
      throw new Error('Missing URL')
    }

    // 1. Get Affiliate Link
    const cuelinksUrl = `https://www.cuelinks.com/api/v2/links.json?url=${encodeURIComponent(url)}&api_token=${CUELINKS_API_TOKEN}`;
    let shortUrl = '';

    try {
      const response = await fetch(cuelinksUrl);
      if (response.ok) {
        const data = await response.json();
        shortUrl = data.short_url || data.redirect_url || '';
      }
    } catch (e) {
      console.warn('Cuelinks API Error', e);
    }

    if (!shortUrl) shortUrl = url;

    // 2. Metadata Extraction
    let meta = {
      title: '',
      image_url: '',
      price: ''
    };

    // --- AMAZON SPECIFIC LOGIC (Preserving HD Images) ---
    if (url.includes('amazon')) {
      const asinMatch = url.match(/(?:dp\/|gp\/product\/|image\/|site\/)([A-Z0-9]{10})/);
      const asin = asinMatch ? asinMatch[1] : null;

      if (asin) {
        meta.image_url = `https://images-na.ssl-images-amazon.com/images/P/${asin}.01._SL1500_.jpg`;
      }
    }

    // --- SCRAPING LOGIC (Using ScraperAPI for Flipkart & Others) ---
    try {
      let pageRes;

      // Use ScraperAPI for non-Amazon sites (Flipkart, Myntra, etc.)
      if (!url.includes('amazon')) {
        console.log('Using ScraperAPI for:', url);
        // Enable JavaScript rendering for dynamic sites like Flipkart
        const scraperUrl = `http://api.scraperapi.com?api_key=${SCRAPER_API_KEY}&url=${encodeURIComponent(url)}&render=true`;
        pageRes = await fetch(scraperUrl);
        console.log('ScraperAPI response status:', pageRes.status);
      } else {
        // Direct fetch for Amazon (we already have image from ASIN)
        pageRes = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          }
        });
      }

      if (pageRes.ok) {
        const html = await pageRes.text();

        // JSON-LD Parsing
        const jsonLdRegex = /<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi;
        let match;
        while ((match = jsonLdRegex.exec(html)) !== null) {
          try {
            const json = JSON.parse(match[1]);
            const items = Array.isArray(json) ? json : [json];
            for (const item of items) {
              if (item['@type'] === 'Product' || item['@type'] === 'http://schema.org/Product') {
                if (!meta.title && item.name) meta.title = item.name;

                // Only use JSON-LD image if we don't have ASIN one (Amazon)
                if (!meta.image_url && item.image) {
                  const img = Array.isArray(item.image) ? item.image[0] : item.image;
                  if (img) meta.image_url = img;
                }

                if (!meta.price && item.offers) {
                  const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
                  if (offer && offer.price) meta.price = '₹' + offer.price;
                }
              }
            }
          } catch (e) { }
        }

        // Open Graph Fallback
        const getMeta = (prop: string) => {
          const m = html.match(new RegExp(`<meta\\s+(?:name|property)=["'](?:og:)?${prop}["']\\s+content=["']([^"']+)["']`, 'i'));
          return m ? m[1] : null;
        };

        if (!meta.title) meta.title = getMeta('title') || '';
        if (!meta.image_url) meta.image_url = getMeta('image') || '';

        // Flipkart Specific CSS Selectors
        if (url.includes('flipkart') && !meta.price) {
          const fkPrice = html.match(/<div[^>]*class=["'][^"']*_30jeq3[^"']*["'][^>]*>([^<]+)<\/div>/);
          if (fkPrice) meta.price = fkPrice[1];
        }

        // Meesho Specific Selectors
        if (url.includes('meesho') && !meta.price) {
          const meeshoPrice = html.match(/<span[^>]*class=["'][^"']*sc-[^"']*["'][^>]*>₹\s*([\d,]+)<\/span>/)
            || html.match(/<h4[^>]*>₹\s*([\d,]+)<\/h4>/)
            || html.match(/₹\s*([\d,]+)/);
          if (meeshoPrice) meta.price = '₹' + meeshoPrice[1].replace(/,/g, '');
        }

        // Amazon Price Regex
        if (url.includes('amazon') && !meta.price) {
          const azPrice = html.match(/class=["']a-price-whole["'][^>]*>([\d.,]+)</);
          if (azPrice) meta.price = '₹' + azPrice[1].replace(/\.$/, '');
        }
      }
    } catch (e) {
      console.error("Scraping failed:", e);
    }

    // --- FINAL FALLBACKS ---
    if (!meta.title) {
      const u = new URL(url);
      const parts = u.pathname.split('/');
      const slug = parts.sort((a, b) => b.length - a.length)[0];
      if (slug && slug.length > 5) meta.title = slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      else meta.title = 'New Deal';
    }

    if (!meta.image_url) {
      if (platform === 'flipkart') meta.image_url = 'https://logos-world.net/wp-content/uploads/2020/11/Flipkart-Logo.png';
      else if (platform === 'amazon') meta.image_url = 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg';
      else meta.image_url = 'https://placehold.co/600x400/png?text=No+Image';
    }

    if (!meta.price) meta.price = 'Check Price';

    return new Response(
      JSON.stringify({
        short_url: shortUrl,
        original_url: url,
        platform: platform,
        title: meta.title,
        image_url: meta.image_url,
        price: meta.price
      }),
      { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    )

  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    })
  }
})
