"""
Rich extraction methods for all platform extractors.

This module contains the extract_rich() implementation for every platform.
Each function takes url + an extractor instance and returns RichProductData.
"""
from typing import Optional, List, Dict, Any
import re
import json
import logging

logger = logging.getLogger(__name__)


# ══════════════════════════════════════════════════════════════════════════════
# AMAZON
# ══════════════════════════════════════════════════════════════════════════════

def amazon_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Amazon."""
    from models import RichProductData
    soup = extractor.fetch_page(url)
    if not soup:
        raise Exception("Failed to fetch Amazon product page")

    rich = RichProductData(url=url, store="amazon")

    # Title
    rich.title = extractor._extract_title_multi_strategy(soup)
    if not rich.title:
        raise Exception("Could not extract product title")

    # Brand
    brand_elem = (soup.find('a', {'id': 'bylineInfo'}) or
                  soup.find('span', {'class': 'po-brand'}))
    if brand_elem:
        bt = extractor.clean_text(brand_elem.get_text())
        bt = re.sub(r'^(by|brand:|visit the|store)', '', bt, flags=re.IGNORECASE).strip()
        rich.brand = bt or None

    # ASIN
    asin_m = re.search(r'/dp/([A-Z0-9]{10})', url)
    rich.product_id = asin_m.group(1) if asin_m else None
    if not rich.product_id:
        ai = soup.find('input', {'name': 'ASIN'})
        if ai:
            rich.product_id = ai.get('value')

    # Images
    rich.image = extractor._extract_image_multi_strategy(soup)
    rich.all_images = _amazon_all_images(extractor, soup)

    # Pricing
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)
    discounted = rich.discounted_price

    def _valid_original(p):
        """Original must be > discounted and not absurd (e.g. 18,99,900 when current is 29,999)."""
        if p is None or not isinstance(p, (int, float)):
            return False
        if discounted is None:
            return p > 0
        if p <= discounted:
            return False
        # Reject if original is > 15x discounted (likely wrong element, e.g. cart total)
        if p > discounted * 15:
            return False
        return True

    # Original price (MRP) - try multiple Amazon-specific selectors, prefer plausible values
    candidates = []
    mrp_span = soup.find('span', {'class': 'a-price a-text-price'})
    if mrp_span:
        offscreen = mrp_span.find('span', {'class': 'a-offscreen'})
        if offscreen:
            p = extractor.parse_price(offscreen.get_text())
            if _valid_original(p):
                candidates.append(p)
    basis = soup.find('span', {'class': 'a-price a-text-price basisPrice'})
    if basis:
        off = basis.find('span', {'class': 'a-offscreen'})
        if off:
            p = extractor.parse_price(off.get_text())
            if _valid_original(p):
                candidates.append(p)
    for span in soup.find_all('span', {'class': re.compile(r'a-price\s+a-text-price')}):
        off = span.find('span', {'class': 'a-offscreen'})
        if off:
            p = extractor.parse_price(off.get_text())
            if _valid_original(p):
                candidates.append(p)
    jld_offers = (extractor._get_product_jsonld(soup) or {}).get('offers') or {}
    if isinstance(jld_offers, dict) and jld_offers.get('highPrice') is not None:
        try:
            p = float(jld_offers.get('highPrice'))
            if _valid_original(p):
                candidates.append(p)
        except (TypeError, ValueError):
            pass
    if candidates:
        rich.original_price = min(candidates)
    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    if pct:
        rich.discount_percent = pct
        rich.discount_amount = amt
    sav = soup.find('span', {'class': 'savingsPercentage'})
    if sav:
        pm = re.search(r'(\d+)', sav.get_text())
        if pm:
            rich.discount_percent = rich.discount_percent or float(pm.group(1))

    # Offers (exclude placeholder text like "${cardName} not available for the seller that you chose")
    offers_div = soup.find('div', {'id': 'promoPriceBlockMessage_feature_div'})
    if offers_div:
        texts = list(dict.fromkeys([
            extractor.clean_text(o.get_text())
            for o in offers_div.find_all(['span', 'div'])
            if len(extractor.clean_text(o.get_text())) > 5
        ]))
        texts = [t for t in texts if not _is_placeholder_or_junk(t)]
        rich.all_offers = texts or None
        if texts:
            rich.offer_label = texts[0]
        else:
            rich.offer_label = None

    # EMI
    emi_elem = soup.find('div', {'id': 'emi_feature_div'})
    if emi_elem:
        et = extractor.clean_text(emi_elem.get_text())
        if 'emi' in et.lower():
            rich.emi_options = et[:200]

    # Descriptions
    bullets_div = soup.find('div', {'id': 'feature-bullets'})
    if bullets_div:
        bullets = [extractor.clean_text(b.get_text())
                   for b in bullets_div.find_all('span', {'class': 'a-list-item'})
                   if len(extractor.clean_text(b.get_text())) > 3]
        if bullets:
            rich.long_description = "• " + "\n• ".join(bullets)
            rich.short_description = bullets[0]
    pd_div = soup.find('div', {'id': 'productDescription'})
    if pd_div and not rich.long_description:
        rich.long_description = extractor.clean_text(pd_div.get_text())

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'amazon' not in c.lower() and len(c) > 1]
    if cats:
        rich.category = cats[0] if len(cats) > 0 else None
        rich.subcategory = cats[1] if len(cats) > 1 else None
        rich.sub_subcategory = cats[2] if len(cats) > 2 else None

    # Color / size
    for sid, attr_name in [
        ('inline-twister-expanded-dim-title-color_name', 'color'),
        ('variation_color_name', 'color'),
        ('inline-twister-expanded-dim-title-size_name', 'size'),
        ('variation_size_name', 'size'),
        ('variation_configuration_name', 'size'),
    ]:
        elem = soup.find('span', {'id': sid})
        if elem:
            val = extractor.clean_text(elem.get_text())
            val = re.sub(r'^(Color|Size):\s*', '', val, flags=re.IGNORECASE).strip()
            setattr(rich, attr_name, val or None)

    # Ratings
    rating_span = (soup.find('span', {'data-hook': 'rating-out-of-text'}) or
                   soup.find('span', {'class': 'a-icon-alt'}))
    if rating_span:
        rm = re.search(r'([\d.]+)\s*out of', rating_span.get_text())
        if rm:
            rich.average_rating = float(rm.group(1))
    if not rich.average_rating:
        rich.average_rating, _ = extractor._rating_from_jsonld(soup)
    ratings_elem = soup.find('span', {'id': 'acrCustomerReviewText'})
    if ratings_elem:
        cm = re.search(r'([\d,]+)', ratings_elem.get_text())
        if cm:
            rich.total_ratings_count = int(cm.group(1).replace(',', ''))
    rich.total_reviews_count = rich.total_ratings_count

    # Rating breakdown
    hist = soup.find('table', {'id': 'histogramTable'})
    if hist:
        breakdown = {}
        for row in hist.find_all('tr'):
            tds = row.find_all('td')
            if len(tds) >= 2:
                sm = re.search(r'(\d)', tds[0].get_text())
                pm2 = re.search(r'([\d.]+)%?', tds[-1].get_text())
                if sm and pm2:
                    breakdown[sm.group(1)] = float(pm2.group(1))
        if breakdown:
            rich.rating_breakdown = breakdown

    # Top reviews
    positive, critical = None, None
    for rev in soup.find_all('div', {'data-hook': 'review'}):
        rt = rev.find('i', {'data-hook': 'review-star-rating'})
        title_t = rev.find('a', {'data-hook': 'review-title'}) or rev.find('span', {'data-hook': 'review-title'})
        body_t = rev.find('span', {'data-hook': 'review-body'})
        if not (title_t and body_t):
            continue
        rv = 0
        if rt:
            rm3 = re.search(r'([\d.]+)', rt.get_text())
            if rm3:
                rv = float(rm3.group(1))
        rd = {'title': extractor.clean_text(title_t.get_text()), 'body': extractor.clean_text(body_t.get_text())}
        if rv >= 4 and not positive:
            positive = rd
        elif rv <= 2 and not critical:
            critical = rd
        if positive and critical:
            break
    rich.top_positive_review = positive
    rich.top_critical_review = critical

    # Stock / delivery
    avail = soup.find('div', {'id': 'availability'})
    if avail:
        at = extractor.clean_text(avail.get_text()).lower()
        rich.in_stock = 'in stock' in at or 'available' in at
        if 'only' in at and 'left' in at:
            rich.stock_left = extractor.clean_text(avail.get_text())
    else:
        rich.in_stock = True
    delivery_div = (soup.find('div', {'id': 'mir-layout-DELIVERY_BLOCK'}) or
                    soup.find('div', {'id': 'deliveryMessageMirId'}))
    if delivery_div:
        dt = extractor.clean_text(delivery_div.get_text())
        rich.delivery_estimate = dt[:200] if dt else None
        rich.free_delivery = 'free' in dt.lower() if dt else None
    rich.pincode_based_delivery = True

    # Seller
    sel_a = soup.find('a', {'id': 'sellerProfileTriggerId'})
    if sel_a:
        rich.seller_name = extractor.clean_text(sel_a.get_text())
    merch = soup.find('div', {'id': 'merchant-info'})
    if merch:
        rich.sold_by = extractor.clean_text(merch.get_text())[:150]
    if soup.find(string=re.compile(r'Fulfilled by Amazon', re.I)):
        rich.fulfilled_by = "Amazon"

    # Badges (exclude deal-timer placeholder text e.g. NO_OF_HOURS, NO_OF_MINUTES)
    badges: List[str] = []
    for bid in ['acBadge_feature_div', 'bestSellerBadge_feature_div', 'dealBadge_feature_div']:
        el = soup.find(id=bid)
        if el:
            bt3 = extractor.clean_text(el.get_text())
            if bt3 and bt3 not in badges and not _is_placeholder_or_junk(bt3):
                badges.append(bt3)
    rich.badges = badges or None
    rich.sponsored = bool(soup.find(string=re.compile(r'^Sponsored$', re.I)))

    # Specifications
    spec_selectors = [
        ('table', {'id': 'productDetails_techSpec_section_1'}),
        ('table', {'id': 'productDetails_detailBullets_sections1'}),
        ('div', {'id': 'prodDetails'}),
    ]
    rich.full_specifications = extractor._extract_specs_from_table(soup, spec_selectors)
    # Detail bullets
    detail_ul = soup.find('div', {'id': 'detailBullets_feature_div'})
    if detail_ul:
        extra: Dict[str, str] = {}
        for li in detail_ul.find_all('li'):
            spans = li.find_all('span', recursive=False)
            if len(spans) >= 2:
                k = extractor.clean_text(spans[0].get_text()).rstrip(':')
                v = extractor.clean_text(spans[1].get_text())
                if k and v:
                    extra[k] = v
        if extra:
            rich.full_specifications = {**(rich.full_specifications or {}), **extra}

    return _finalize_rich_data(extractor, soup, rich)


def _amazon_all_images(extractor, soup) -> Optional[List[str]]:
    images: List[str] = []
    seen = set()

    def add(url: str):
        u = url.strip()
        if u and u.startswith('http') and u not in seen:
            seen.add(u)
            images.append(u)

    thumb_div = (soup.find('div', {'id': 'altImgTagWrapperId'}) or
                 soup.find('div', {'id': 'imageBlock'}))
    if thumb_div:
        for img in thumb_div.find_all('img'):
            for attr in ('data-old-hires', 'data-a-hires', 'src'):
                v = img.get(attr, '')
                if v and 'http' in v:
                    v = re.sub(r'\._[A-Z0-9_,]+_\.', '._SL1500_.', v)
                    add(v)

    for script in extractor._parse_all_scripts(soup):
        for pat in [r'"hiRes"\s*:\s*"(https?://[^"]+)"', r'"large"\s*:\s*"(https?://[^"]+)"']:
            for m in re.findall(pat, script):
                add(m)

    if not images:
        return extractor._all_images_from_soup(soup)
    return images or None


# ══════════════════════════════════════════════════════════════════════════════
# FLIPKART
# ══════════════════════════════════════════════════════════════════════════════

def flipkart_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Flipkart."""
    from models import RichProductData
    soup = extractor.fetch_page(url)
    if not soup:
        raise Exception("Failed to fetch Flipkart product page")

    rich = RichProductData(url=url, store="flipkart")

    # Title
    rich.title = extractor._extract_title_multi_strategy(soup)
    if not rich.title:
        raise Exception("Could not extract product title")

    # Primary image
    rich.image = extractor._extract_image_multi_strategy(soup)
    if rich.image:
        rich.image = extractor._ensure_https(extractor._upgrade_image_quality(rich.image))

    # All images from carousel
    all_imgs = []
    seen_imgs = set()
    for img in soup.find_all('img', {'class': re.compile(r'_396cs4|q6DClP|_2amPTt')}):
        for attr in ('src', 'data-src'):
            v = img.get(attr, '')
            if v and v.startswith('http') and v not in seen_imgs:
                seen_imgs.add(v)
                all_imgs.append(extractor._ensure_https(extractor._upgrade_image_quality(v)))
    # Also from JSON-LD
    jld_imgs = extractor._all_images_from_soup(soup)
    if jld_imgs:
        for im in jld_imgs:
            if im not in seen_imgs:
                seen_imgs.add(im)
                all_imgs.append(im)
    rich.all_images = all_imgs or None

    # Pricing
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)
    discounted = rich.discounted_price

    def _valid_original(p):
        if p is None or not isinstance(p, (int, float)):
            return False
        if discounted is None:
            return p > 0
        if p <= discounted:
            return False
        if p > discounted * 15:
            return False
        return True

    candidates = []
    mrp_selectors = [
        ('div', {'class': '_3I9_wc _2p6lqe'}),
        ('div', {'class': '_3I9_wc'}),
        ('span', {'class': '_2p6lqe'}),
        ('div', {'class': 'yRaY8j ZYYwLA'}),
    ]
    for tag, attrs in mrp_selectors:
        el = soup.find(tag, attrs)
        if el:
            p = extractor.parse_price(el.get_text())
            if _valid_original(p):
                candidates.append(p)
    if candidates:
        rich.original_price = min(candidates)
    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt
    disc_label = soup.find('div', {'class': '_3Ay6Sb _31Dcoz'}) or soup.find('div', {'class': 'UkUFwK NnrXQv'})
    if disc_label:
        label_text = extractor.clean_text(disc_label.get_text())
        if not _is_placeholder_or_junk(label_text):
            rich.offer_label = label_text

    offers = []
    for offer_div in soup.find_all('div', {'class': 'MOQ__V'}):
        offer_text = extractor.clean_text(offer_div.get_text())
        if offer_text and not _is_placeholder_or_junk(offer_text):
            offers.append(offer_text)
    rich.all_offers = offers or None

    # EMI
    emi_elem = soup.find(string=re.compile(r'EMI', re.I))
    if emi_elem:
        rich.emi_options = extractor.clean_text(str(emi_elem))[:200]

    # Descriptions / highlights
    highlights = soup.find('div', {'class': '_2418kt'})
    if highlights:
        items_list = [extractor.clean_text(li.get_text()) for li in highlights.find_all('li') if extractor.clean_text(li.get_text())]
        if items_list:
            rich.long_description = "• " + "\n• ".join(items_list)
            rich.short_description = items_list[0]

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'flipkart' not in c.lower() and len(c) > 1]
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None
    rich.sub_subcategory = cats[2] if len(cats) > 2 else None

    # Brand
    brand_el = soup.find('span', {'class': '_2b8OU5 _3RGNp5'}) or soup.find('a', {'class': '_2uc0EK'})
    if brand_el:
        rich.brand = extractor.clean_text(brand_el.get_text())

    # Product ID (FSN from URL)
    fsn_m = re.search(r'pid=([A-Z0-9]+)', url)
    if not fsn_m:
        fsn_m = re.search(r'/p/([a-z0-9]+)', url, re.I)
    rich.product_id = fsn_m.group(1) if fsn_m else None

    # Color / size
    color_el = soup.find('li', {'class': '_1ncmq8'})  # active color swatch
    if color_el:
        rich.color = extractor.clean_text(color_el.get('title', '') or color_el.get_text())
    size_el = soup.find('div', {'class': 'PveoM1'})
    if size_el:
        rich.size = extractor.clean_text(size_el.get_text())

    # Ratings
    rating_el = soup.find('div', {'class': '_3LWZlK'})
    if rating_el:
        try:
            rich.average_rating = float(rating_el.get_text().strip())
        except ValueError:
            pass
    if not rich.average_rating:
        rich.average_rating, _ = extractor._rating_from_jsonld(soup)
    count_el = soup.find('span', {'class': '_2_R_DZ'})
    if count_el:
        cm2 = re.search(r'([\d,]+)\s*Ratings', count_el.get_text())
        if cm2:
            rich.total_ratings_count = int(cm2.group(1).replace(',', ''))
        rv_m = re.search(r'([\d,]+)\s*Reviews', count_el.get_text())
        if rv_m:
            rich.total_reviews_count = int(rv_m.group(1).replace(',', ''))

    # Rating breakdown
    breakdown = {}
    for row in soup.find_all('div', {'class': '_3LFziP'}):
        label = row.find('div', {'class': '_2DVremV'})
        pct_bar = row.find('div', {'class': '_1K4TqE'})
        cnt = row.find('div', {'class': '_3pXLvr'})
        if label and cnt:
            key = extractor.clean_text(label.get_text()).replace(' ★', '')
            # pct_bar has style width
            if pct_bar and pct_bar.get('style'):
                pm3 = re.search(r'width:\s*([\d.]+)', pct_bar['style'])
                if pm3:
                    breakdown[key] = float(pm3.group(1))
    rich.rating_breakdown = breakdown or None

    # Stock / delivery
    rich.in_stock = not bool(soup.find(string=re.compile(r'Currently Unavailable|Out of Stock', re.I)))
    delivery_span = soup.find('div', {'class': '_2V4-xX'}) or soup.find('span', {'class': '_3NwdNF'})
    if delivery_span:
        dt = extractor.clean_text(delivery_span.get_text())
        rich.delivery_estimate = dt[:200]
        rich.free_delivery = 'free' in dt.lower()
    rich.pincode_based_delivery = True

    # Seller
    seller_el = soup.find('div', {'class': 'WS7c-W'}) or soup.find('div', {'id': 'sellerName'})
    if seller_el:
        rich.seller_name = extractor.clean_text(seller_el.get_text())
    rating_el2 = soup.find('div', {'class': '_3g0Rpu'})
    if rating_el2:
        rich.seller_rating = extractor.clean_text(rating_el2.get_text())
    rich.sold_by = rich.seller_name

    # Badges
    badges2: List[str] = []
    for bsel in [{'class': '_1Y-a9J'}, {'class': 'ab5l1o'}]:  # Flipkart badge classes
        for el2 in soup.find_all(**bsel):
            bt4 = extractor.clean_text(el2.get_text())
            if bt4 and bt4 not in badges2:
                badges2.append(bt4)
    rich.badges = badges2 or None

    # Specifications
    spec_selectors = [
        ('div', {'class': '_3k-BhJ'}),
        ('div', {'class': '_14cfVK'}),
    ]
    specs: Dict[str, Any] = {}
    for tag, attrs in spec_selectors:
        container = soup.find(tag, attrs)
        if container:
            for row in container.find_all('tr'):
                tds = row.find_all('td')
                if len(tds) >= 2:
                    k = extractor.clean_text(tds[0].get_text())
                    v = extractor.clean_text(tds[1].get_text())
                    if k and v:
                        specs[k] = v
    if not specs:
        specs = extractor._extract_specs_from_table(soup, spec_selectors) or {}
    rich.full_specifications = specs or None

    return _finalize_rich_data(extractor, soup, rich)


# ══════════════════════════════════════════════════════════════════════════════
# MYNTRA
# ══════════════════════════════════════════════════════════════════════════════

def myntra_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Myntra."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch Myntra product page")

    rich = RichProductData(url=url, store="myntra")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")

    # Try JSON embedded data
    product_json = None
    for script in extractor._parse_all_scripts(soup):
        if 'pdpData' in script or 'window.__myx' in script:
            try:
                m = re.search(r'window\.__myx\s*=\s*(\{.+?\});', script, re.DOTALL)
                if m:
                    product_json = json.loads(m.group(1))
            except Exception:
                pass
        if not product_json:
            try:
                m2 = re.search(r'"pdpData"\s*:\s*(\{.+\})', script, re.DOTALL)
                if m2:
                    product_json = json.loads(m2.group(1))
            except Exception:
                pass

    if product_json:
        _parse_myntra_json(extractor, product_json, rich)

    # Fallback HTML pricing
    if not rich.discounted_price:
        rich.discounted_price = extractor._extract_price_multi_strategy(soup)

    # Ratings from page
    if not rich.average_rating:
        rating_el = soup.find('div', {'class': 'index-overallRating'})
        if rating_el:
            try:
                rich.average_rating = float(extractor.clean_text(rating_el.get_text()))
            except ValueError:
                pass
    if not rich.average_rating:
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    # Stock / delivery
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock|Notify Me', re.I)))
    rich.pincode_based_delivery = True

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'myntra' not in c.lower() and len(c) > 1]
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Specs fallback
    if not rich.full_specifications:
        rich.full_specifications = extractor._extract_specs_from_table(soup)

    return _finalize_rich_data(extractor, soup, rich)


def _parse_myntra_json(extractor, data: dict, rich):
    try:
        prices = data.get('price', {}) or {}
        rich.original_price = prices.get('mrp')
        rich.discounted_price = prices.get('discounted') or prices.get('selling')
        pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
        rich.discount_percent = pct
        rich.discount_amount = amt

        style = data.get('style', {}) or {}
        rich.brand = (data.get('brand', {}) or {}).get('name')
        rich.color = style.get('color') or None
        rich.category = style.get('masterCategory') or style.get('category')
        rich.subcategory = style.get('subCategory')
        rich.product_id = str(data.get('id', '') or '')

        images_data = data.get('media', {}).get('albums', []) if data.get('media') else []
        all_imgs = []
        for album in images_data:
            for img in album.get('images', []):
                src = img.get('src', '')
                if src and src.startswith('http'):
                    all_imgs.append(src)
        if all_imgs:
            rich.all_images = all_imgs

        desc_list = data.get('descriptors', []) or []
        for d in desc_list:
            if d.get('displayName') == 'Product Details':
                rich.long_description = extractor.clean_text(d.get('description', ''))
            if d.get('displayName') == 'Size & Fit':
                rich.short_description = extractor.clean_text(d.get('description', ''))

        specs = {}
        for d in desc_list:
            if d.get('displayName') == 'Material & Care':
                specs['Material & Care'] = extractor.clean_text(d.get('description', ''))
        rich.full_specifications = specs or None

        ratings = data.get('ratings', {}) or {}
        if ratings:
            rich.average_rating = ratings.get('averageRating')
            rich.total_ratings_count = ratings.get('totalCount')
            rich.total_reviews_count = ratings.get('totalReviews')
    except Exception as e:
        logger.warning(f"Error parsing Myntra JSON: {e}")


# ══════════════════════════════════════════════════════════════════════════════
# AJIO
# ══════════════════════════════════════════════════════════════════════════════

def _ajio_rich_from_api(extractor, url: str, details: dict, full_data: dict):
    """Build RichProductData from Ajio Mobile API response."""
    from models import RichProductData
    rich = RichProductData(url=url, store="ajio")
    rich.title = (details.get('name') or '').strip()
    if not rich.title:
        return None

    # Price
    price_data = details.get('price') or {}
    if isinstance(price_data, dict):
        rich.discounted_price = _safe_float(price_data.get('discountedPrice') or price_data.get('value') or price_data.get('sellingPrice'))
        rich.original_price = _safe_float(price_data.get('mrp') or price_data.get('originalPrice') or price_data.get('highPrice'))
    else:
        rich.discounted_price = _safe_float(price_data)
    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Brand
    rich.brand = details.get('brandName') or (details.get('brand') or {}).get('name') if isinstance(details.get('brand'), dict) else None
    if isinstance(rich.brand, dict):
        rich.brand = rich.brand.get('name')
    if not rich.brand and isinstance(details.get('brand'), str):
        rich.brand = details.get('brand')

    # Images
    source = full_data if full_data else details
    images_list = source.get('images') or details.get('images') or []
    all_urls = []
    for img in images_list:
        if isinstance(img, dict) and img.get('url'):
            u = (img.get('url') or '').strip()
            if u and u.startswith('http'):
                all_urls.append(extractor._fix_image_quality(u) if hasattr(extractor, '_fix_image_quality') else u)
        elif isinstance(img, str) and img.startswith('http'):
            all_urls.append(extractor._fix_image_quality(img) if hasattr(extractor, '_fix_image_quality') else img)
    if all_urls:
        rich.image = all_urls[0]
        rich.all_images = all_urls
    # Product ID (e.g. for SKU)
    if details.get('id') or details.get('productId'):
        rich.product_id = str(details.get('id') or details.get('productId') or '')
    return rich


def ajio_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Ajio. Uses Mobile API first (reliable), then HTML for extra fields."""
    from models import RichProductData
    rich = None
    details, full_data = getattr(extractor, '_fetch_ajio_api_product', lambda u: (None, None))(url)
    if details and full_data is not None:
        rich = _ajio_rich_from_api(extractor, url, details, full_data)

    soup = extractor.fetch_page_for_rich(url)
    if rich is None:
        # No API data: rely on HTML (may fail if Ajio serves SPA shell)
        if not soup:
            raise Exception("Failed to fetch Ajio product page")
        rich = RichProductData(url=url, store="ajio")
        rich.title = extractor._extract_title_multi_strategy(soup)
        rich.image = extractor._extract_image_multi_strategy(soup)
        _fallback_from_basic_extract(extractor, url, rich)
        if not rich.title:
            raise Exception("Could not extract product title")
        rich.discounted_price = extractor._extract_price_multi_strategy(soup)

        # JSON-LD
        jld = extractor._get_product_jsonld(soup)
        if jld:
            rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else jld.get('brand')
            offers = jld.get('offers', {})
            if isinstance(offers, dict):
                rich.original_price = _safe_float(offers.get('highPrice') or offers.get('price'))
                if not rich.discounted_price:
                    rich.discounted_price = _safe_float(offers.get('lowPrice') or offers.get('price'))
            rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

        pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
        rich.discount_percent = pct
        rich.discount_amount = amt

        # HTML pricing fallback for MRP
        if not rich.original_price:
            mrp_el = soup.find('span', {'class': 'orginal-price'}) or soup.find('div', {'class': 'prod-sp'})
            if mrp_el:
                rich.original_price = extractor.parse_price(mrp_el.get_text())

        # Category
        cats = extractor._breadcrumb_categories(soup)
        rich.category = cats[0] if len(cats) > 0 else None
        rich.subcategory = cats[1] if len(cats) > 1 else None

        # Brand from page
        if not rich.brand:
            brand_el = soup.find('h2', {'class': 'prod-brand'}) or soup.find('div', {'class': 'brand-name'})
            if brand_el:
                rich.brand = extractor.clean_text(brand_el.get_text())

        # Stock
        rich.in_stock = not bool(soup.find(string=re.compile(r'OUT OF STOCK|Notify Me', re.I)))

        # All images
        rich.all_images = extractor._all_images_from_soup(
            soup,
            [('img', {'class': re.compile(r'rilrtl-base-img')})],
        )
        if not rich.all_images and rich.image:
            rich.all_images = [rich.image]

        # Specs
        rich.full_specifications = extractor._extract_specs_from_table(soup)

        # Color
        color_el = soup.find('span', {'class': 'selected-hlgt-text'})
        if color_el:
            rich.color = extractor.clean_text(color_el.get_text())

        return _finalize_rich_data(extractor, soup, rich)

    # We have rich from API; optionally augment from HTML
    if soup:
        if not rich.category:
            cats = extractor._breadcrumb_categories(soup)
            rich.category = cats[0] if len(cats) > 0 else None
            rich.subcategory = cats[1] if len(cats) > 1 else None
        if not rich.full_specifications:
            rich.full_specifications = extractor._extract_specs_from_table(soup)
        desc_el = soup.find('div', {'class': re.compile(r'description|prod-desc', re.I)})
        if desc_el and not rich.long_description:
            rich.long_description = extractor.clean_text(desc_el.get_text())
        return _finalize_rich_data(extractor, soup, rich)

    # No soup: return API-rich without finalize (finalize needs soup)
    if not rich.all_images and rich.image:
        rich.all_images = [rich.image]
    return rich


# ══════════════════════════════════════════════════════════════════════════════
# MEESHO
# ══════════════════════════════════════════════════════════════════════════════

def meesho_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Meesho."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch Meesho product page")

    rich = RichProductData(url=url, store="meesho")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)

    # Parse embedded JSON
    for script in extractor._parse_all_scripts(soup):
        if '__NEXT_DATA__' in script or 'window.__INITIAL_STATE__' in script:
            try:
                data = json.loads(script)
                _parse_meesho_json(extractor, data, rich)
                break
            except Exception:
                pass

    next_tag = soup.find('script', {'id': '__NEXT_DATA__'})
    if next_tag and next_tag.string and not rich.original_price:
        try:
            data = json.loads(next_tag.string)
            _parse_meesho_json(extractor, data, rich)
        except Exception:
            pass

    # JSON-LD fallback
    if not rich.original_price:
        jld = extractor._get_product_jsonld(soup)
        if jld:
            offers = jld.get('offers', {})
            if isinstance(offers, dict):
                rich.original_price = _safe_float(offers.get('price'))
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Stock
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock', re.I)))
    rich.pincode_based_delivery = True

    # Category
    cats = extractor._breadcrumb_categories(soup)
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Images
    if not rich.all_images:
        rich.all_images = extractor._all_images_from_soup(soup)

    return _finalize_rich_data(extractor, soup, rich)


def _parse_meesho_json(extractor, data, rich):
    try:
        def walk(obj):
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if k in ('mrp', 'originalPrice', 'original_price') and isinstance(v, (int, float)):
                        if not rich.original_price:
                            rich.original_price = float(v)
                    if k in ('sellingPrice', 'selling_price', 'price', 'offerPrice') and isinstance(v, (int, float)):
                        if not rich.discounted_price:
                            rich.discounted_price = float(v)
                    if k in ('name', 'productName', 'product_name') and isinstance(v, str) and not rich.title:
                        rich.title = extractor.clean_text(v)
                    if k in ('brand', 'brandName') and isinstance(v, str) and not rich.brand:
                        rich.brand = v
                    if k in ('averageRating', 'rating', 'avg_rating') and isinstance(v, (int, float)):
                        if not rich.average_rating:
                            rich.average_rating = float(v)
                    if k in ('ratingCount', 'totalRatings', 'reviews_count') and isinstance(v, int):
                        if not rich.total_ratings_count:
                            rich.total_ratings_count = v
                    for vv in v.values() if isinstance(v, dict) else (v if isinstance(v, list) else []):
                        walk(vv)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)
        walk(data)
    except Exception as e:
        logger.warning(f"Error parsing Meesho JSON: {e}")


# ══════════════════════════════════════════════════════════════════════════════
# JIOMART
# ══════════════════════════════════════════════════════════════════════════════

def jiomart_extract_rich(extractor, url: str):
    """Extract comprehensive product data from JioMart."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch JioMart product page")

    rich = RichProductData(url=url, store="jiomart")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)

    # MRP
    mrp_el = soup.find('span', {'class': 'jm-body-xs-strikethrough'}) or soup.find('s', {'class': 'line-through'})
    if mrp_el:
        rich.original_price = extractor.parse_price(mrp_el.get_text())

    jld = extractor._get_product_jsonld(soup)
    if jld:
        offers = jld.get('offers', {})
        if isinstance(offers, dict):
            if not rich.original_price:
                rich.original_price = _safe_float(offers.get('highPrice') or offers.get('price'))
        rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else jld.get('brand')
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Availability
    rich.in_stock = not bool(soup.find('div', {'class': 'jm-sold-out-badge'}))
    rich.pincode_based_delivery = True
    delivery_el = soup.find('div', {'class': 'delivery-date'})
    if delivery_el:
        rich.delivery_estimate = extractor.clean_text(delivery_el.get_text())[:200]

    # Category
    cats = extractor._breadcrumb_categories(soup)
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Description
    desc_el = soup.find('div', {'class': 'product-description'})
    if desc_el:
        rich.long_description = extractor.clean_text(desc_el.get_text())

    # Specs
    rich.full_specifications = extractor._extract_specs_from_table(soup)

    # Images
    rich.all_images = extractor._all_images_from_soup(soup)

    return _finalize_rich_data(extractor, soup, rich)


# ══════════════════════════════════════════════════════════════════════════════
# CROMA
# ══════════════════════════════════════════════════════════════════════════════

def _croma_prices_from_initial_data(extractor, soup) -> tuple:
    """Extract (selling_price, mrp) from window.__INITIAL_DATA__ if present. Returns (None, None) on failure."""
    for script_tag in soup.find_all('script'):
        content = script_tag.string or (script_tag.get_text() if hasattr(script_tag, 'get_text') else None)
        if not content or 'window.__INITIAL_DATA__' not in content:
            continue
        data = getattr(extractor, '_parse_window_json', lambda s, m: None)(content, 'window.__INITIAL_DATA__')
        if not isinstance(data, dict):
            continue
        price_state = data.get('pdpPriceReducer', {}).get('pdpPriceData', {})
        if not isinstance(price_state, dict):
            continue
        coerce = getattr(extractor, '_coerce_price', lambda v: _safe_float(v) if isinstance(v, (int, float)) else None)
        selling = None
        for key in ['sellingPrice', 'offerPrice', 'finalPrice', 'price']:
            selling = coerce(price_state.get(key))
            if selling is not None and selling > 0:
                break
        mrp = coerce(price_state.get('mrp') or price_state.get('msp') or price_state.get('highPrice'))
        return (selling, mrp)
    return (None, None)


def _croma_merge_basic_from_soup(extractor, soup, url):
    """Run same candidate extraction as Croma extract() on soup; return merged ProductData or None."""
    candidates = []
    for method_name in ('_extract_from_initial_data', '_extract_from_jsonld', '_extract_from_meta', '_extract_from_scripts'):
        method = getattr(extractor, method_name, None)
        if not callable(method):
            continue
        try:
            data = method(soup, url)
            if data:
                candidates.append(data)
        except Exception:
            continue
    if not candidates:
        return None
    return getattr(extractor, '_merge_candidates', lambda c, u: None)(candidates, url)


def croma_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Croma. Uses same parsing as basic extract for title/image/price."""
    from models import RichProductData
    soup = None
    fetch_impersonation = getattr(extractor, '_fetch_with_impersonation', None)
    if callable(fetch_impersonation):
        try:
            soup = fetch_impersonation(url)
        except Exception:
            pass
    if not soup:
        soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch Croma product page")

    rich = RichProductData(url=url, store="croma")

    # Use same candidate-based extraction as basic extract so we get title, image, price reliably
    basic = _croma_merge_basic_from_soup(extractor, soup, url)
    if basic:
        rich.title = basic.title if getattr(basic, 'title', None) and basic.title != "Croma Product" else None
        rich.image = getattr(basic, 'image', None) or None
        rich.discounted_price = getattr(basic, 'price', None)
    if not rich.title:
        rich.title = extractor._extract_title_multi_strategy(soup)
    if not rich.image:
        rich.image = extractor._extract_image_multi_strategy(soup)
    if not basic:
        _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")

    # Use basic extractor's price as the canonical selling price (same as product cards)
    # Only compute MRP/original separately; never overwrite discounted_price here.
    if rich.discounted_price is None:
        rich.discounted_price = extractor._extract_price_multi_strategy(soup)

    selling_from_data, mrp_from_data = _croma_prices_from_initial_data(extractor, soup)

    def _valid_original(p):
        discounted = rich.discounted_price
        if p is None or not isinstance(p, (int, float)):
            return False
        if discounted is None:
            return p > 0
        if p <= discounted:
            return False
        if p > discounted * 15:
            return False
        return True

    if _valid_original(mrp_from_data):
        rich.original_price = float(mrp_from_data)

    if not rich.original_price:
        mrp_el = soup.find('span', {'class': 'amount old-price'}) or soup.find('span', {'class': 'pdp-price-old'})
        if mrp_el:
            raw = extractor.parse_price(mrp_el.get_text())
            if _valid_original(raw):
                rich.original_price = raw

    jld = extractor._get_product_jsonld(soup)
    if jld:
        offers = jld.get('offers', {})
        if isinstance(offers, dict):
            if not rich.original_price:
                raw_orig = _safe_float(offers.get('highPrice') or offers.get('price'))
                if _valid_original(raw_orig):
                    rich.original_price = raw_orig
            if not rich.discounted_price:
                low = _safe_float(offers.get('lowPrice') or offers.get('price'))
                if low and low > 0:
                    rich.discounted_price = low
        rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else None
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # EMI
    emi_el = soup.find('div', {'class': 'emi-offer'}) or soup.find(string=re.compile(r'EMI', re.I))
    if emi_el:
        rich.emi_options = extractor.clean_text(str(emi_el))[:200]

    # Stock
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock', re.I)))
    rich.pincode_based_delivery = True
    delivery_el = soup.find('div', {'class': 'delivery-info'})
    if delivery_el:
        rich.delivery_estimate = extractor.clean_text(delivery_el.get_text())[:200]

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'croma' not in c.lower() and len(c) > 1]
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Description — try multiple selectors
    desc_el = (
        soup.find('div', {'class': 'product-description-details'}) or
        soup.find('div', {'class': re.compile(r'description|product-desc', re.I)}) or
        soup.find('div', {'itemprop': 'description'})
    )
    if desc_el:
        rich.long_description = extractor.clean_text(desc_el.get_text())

    # Specs — try tables and common Croma containers
    spec_selectors = [
        ('table', {}),
        ('div', {'class': 'product-specs'}),
        ('div', {'class': 'specifications-table'}),
        ('div', {'class': re.compile(r'spec|detail', re.I)}),
    ]
    rich.full_specifications = extractor._extract_specs_from_table(soup, spec_selectors)
    if not rich.full_specifications:
        rich.full_specifications = extractor._extract_specs_from_table(soup)

    # All images
    rich.all_images = extractor._all_images_from_soup(
        soup,
        [('img', {'class': re.compile(r'pdp|product|gallery', re.I)})]
    )
    if not rich.all_images and rich.image:
        rich.all_images = [rich.image]

    return _finalize_rich_data(extractor, soup, rich)


# ══════════════════════════════════════════════════════════════════════════════
# RELIANCE DIGITAL
# ══════════════════════════════════════════════════════════════════════════════

def reliancedigital_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Reliance Digital."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch Reliance Digital product page")

    rich = RichProductData(url=url, store="reliancedigital")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)
    discounted = rich.discounted_price

    def _valid_original(p):
        if p is None or not isinstance(p, (int, float)):
            return False
        if discounted is None:
            return p > 0
        if p <= discounted:
            return False
        if p > discounted * 15:
            return False
        return True

    jld = extractor._get_product_jsonld(soup)
    if jld:
        offers = jld.get('offers', {}) or {}
        if isinstance(offers, dict):
            raw_orig = _safe_float(offers.get('highPrice') or offers.get('price'))
            if _valid_original(raw_orig):
                rich.original_price = raw_orig
        rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else None
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Stock
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock', re.I)))
    rich.pincode_based_delivery = True

    # Category
    cats = extractor._breadcrumb_categories(soup)
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Description
    desc_el = soup.find('div', {'class': 'pdp__description'})
    if desc_el:
        rich.long_description = extractor.clean_text(desc_el.get_text())

    # Specs
    rich.full_specifications = extractor._extract_specs_from_table(soup)

    # All images
    rich.all_images = extractor._all_images_from_soup(soup)

    return _finalize_rich_data(extractor, soup, rich)


# ══════════════════════════════════════════════════════════════════════════════
# TATACLIQ
# ══════════════════════════════════════════════════════════════════════════════

def tatacliq_extract_rich(extractor, url: str):
    """Extract comprehensive product data from TataCliq."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch TataCliq product page")

    rich = RichProductData(url=url, store="tatacliq")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)

    # Parse __NEXT_DATA__
    next_tag = soup.find('script', {'id': '__NEXT_DATA__'})
    if next_tag and next_tag.string:
        try:
            nd = json.loads(next_tag.string)
            _parse_tatacliq_json(extractor, nd, rich)
        except Exception as e:
            logger.warning(f"TataCliq NEXT_DATA parse error: {e}")

    # JSON-LD fallback
    jld = extractor._get_product_jsonld(soup)
    if jld:
        if not rich.brand:
            rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else None
        if not rich.average_rating:
            rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'tata' not in c.lower() and len(c) > 1]
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Stock
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock|Sold Out', re.I)))
    rich.pincode_based_delivery = True

    # Images
    if not rich.all_images:
        rich.all_images = extractor._all_images_from_soup(soup)

    # Specs
    if not rich.full_specifications:
        rich.full_specifications = extractor._extract_specs_from_table(soup)

    return _finalize_rich_data(extractor, soup, rich)


def _parse_tatacliq_json(extractor, nd: dict, rich):
    try:
        def walk(obj):
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if k in ('mrp', 'MRP', 'listPrice') and isinstance(v, (int, float)) and not rich.original_price:
                        rich.original_price = float(v)
                    if k in ('offerPrice', 'sellingPrice', 'discountedPrice', 'price') and isinstance(v, (int, float)) and not rich.discounted_price:
                        rich.discounted_price = float(v)
                    if k in ('brandName', 'brand') and isinstance(v, str) and not rich.brand:
                        rich.brand = v
                    if k == 'color' and isinstance(v, str) and not rich.color:
                        rich.color = v
                    if k in ('averageRating', 'avgRating') and isinstance(v, float) and not rich.average_rating:
                        rich.average_rating = v
                    if k in ('totalReviews', 'reviewCount') and isinstance(v, int):
                        rich.total_reviews_count = v
                    for vv in (v.values() if isinstance(v, dict) else (v if isinstance(v, list) else [])):
                        walk(vv)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)
        walk(nd)
    except Exception as e:
        logger.warning(f"TataCliq JSON parse error: {e}")


# ══════════════════════════════════════════════════════════════════════════════
# NYKAA
# ══════════════════════════════════════════════════════════════════════════════

def nykaa_extract_rich(extractor, url: str):
    """Extract comprehensive product data from Nykaa."""
    from models import RichProductData
    soup = extractor.fetch_page_for_rich(url)
    if not soup:
        raise Exception("Failed to fetch Nykaa product page")

    rich = RichProductData(url=url, store="nykaa")
    rich.title = extractor._extract_title_multi_strategy(soup)
    rich.image = extractor._extract_image_multi_strategy(soup)
    _fallback_from_basic_extract(extractor, url, rich)
    if not rich.title:
        raise Exception("Could not extract product title")
    rich.discounted_price = extractor._extract_price_multi_strategy(soup)
    discounted = rich.discounted_price

    def _valid_original(p):
        if p is None or not isinstance(p, (int, float)):
            return False
        if discounted is None:
            return p > 0
        if p <= discounted:
            return False
        if p > discounted * 15:
            return False
        return True

    candidates = []
    jld = extractor._get_product_jsonld(soup)
    if jld:
        offers = jld.get('offers', {}) or {}
        if isinstance(offers, dict):
            p = _safe_float(offers.get('highPrice') or offers.get('price'))
            if _valid_original(p):
                candidates.append(p)
        rich.brand = jld.get('brand', {}).get('name') if isinstance(jld.get('brand'), dict) else None
        rich.average_rating, rich.total_ratings_count = extractor._rating_from_jsonld(soup)
        rich.long_description = jld.get('description')

    if not candidates:
        mrp_el = soup.find('span', {'class': 'price-strike'}) or soup.find('span', {'class': 'mrp-price'})
        if mrp_el:
            p = extractor.parse_price(mrp_el.get_text())
            if _valid_original(p):
                candidates.append(p)
    if candidates:
        rich.original_price = min(candidates)

    pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
    rich.discount_percent = pct
    rich.discount_amount = amt

    # Stock
    rich.in_stock = not bool(soup.find(string=re.compile(r'Out of Stock|Sold Out', re.I)))
    rich.pincode_based_delivery = True

    # Category
    cats = extractor._breadcrumb_categories(soup)
    cats = [c for c in cats if 'nykaa' not in c.lower() and len(c) > 1]
    rich.category = cats[0] if len(cats) > 0 else None
    rich.subcategory = cats[1] if len(cats) > 1 else None

    # Description fallback
    if not rich.long_description:
        desc_el = soup.find('div', {'class': 'product-description'}) or soup.find('div', {'class': 'description-text'})
        if desc_el:
            rich.long_description = extractor.clean_text(desc_el.get_text())

    # Specs — ingredient list for beauty products
    ing_el = soup.find('div', {'class': 'ingredients-list'})
    specs: Dict[str, Any] = {}
    if ing_el:
        specs['Ingredients'] = extractor.clean_text(ing_el.get_text())
    table_specs = extractor._extract_specs_from_table(soup)
    if table_specs:
        specs.update(table_specs)
    rich.full_specifications = specs or None

    # All images
    rich.all_images = extractor._all_images_from_soup(soup)

    # Color / size variants
    color_el = soup.find('div', {'class': 'sku-description'})
    if color_el:
        rich.color = extractor.clean_text(color_el.get_text())

    # Seller / Store
    rich.seller_name = "Nykaa"
    rich.fulfilled_by = "Nykaa"

    return _finalize_rich_data(extractor, soup, rich)


# ══════════════════════════════════════════════════════════════════════════════
# UTILITY
# ══════════════════════════════════════════════════════════════════════════════

# Placeholder/junk text from deal countdowns (e.g. "NO_OF_HOURS", "NO_OF_MINUTES")
# and card/seller placeholders that should never be shown as badge or offer
_PLACEHOLDER_BADGE_PATTERN = re.compile(
    r"NO_OF_HOURS|NO_OF_MINUTES|NO_OF_SECONDS|NO_OF_DAYS",
    re.IGNORECASE
)
_CARD_SELLER_PLACEHOLDER_PATTERN = re.compile(
    r"\$\{cardName\}|not available for the seller that you chose",
    re.IGNORECASE
)


def _is_placeholder_or_junk(text: Optional[str]) -> bool:
    """True if text is deal-timer placeholder, card/seller placeholder, or repeated template junk (exclude from badges/offers)."""
    if not text or not isinstance(text, str):
        return True
    if _PLACEHOLDER_BADGE_PATTERN.search(text):
        return True
    if _CARD_SELLER_PLACEHOLDER_PATTERN.search(text):
        return True
    # Long repeated "LIMITED TIME DEAL" with no actual numbers
    stripped = text.strip()
    if len(stripped) > 80 and "LIMITED TIME DEAL" in stripped.upper():
        if not re.search(r"\d{1,2}\s*(?:hours?|minutes?|seconds?|days?)", stripped, re.IGNORECASE):
            return True
    return False


def _filter_placeholder_badges_and_offers(badges: Optional[List[str]], offers: Optional[List[str]]) -> tuple:
    """Remove any badge/offer that contains deal-timer placeholders or template junk."""
    out_badges = [b for b in (badges or []) if not _is_placeholder_or_junk(b)]
    out_offers = [o for o in (offers or []) if not _is_placeholder_or_junk(o)]
    return (out_badges if out_badges else None, out_offers if out_offers else None)


def _fallback_from_basic_extract(extractor, url: str, rich):
    """If title or image is missing, try basic extract() and fill."""
    if not url or (rich.title and rich.image):
        return
    try:
        basic = extractor.extract(url)
        if not basic:
            return
        if not rich.title and getattr(basic, 'title', None):
            rich.title = basic.title
        if not rich.image and getattr(basic, 'image', None):
            rich.image = basic.image
        if rich.discounted_price is None and getattr(basic, 'price', None) is not None:
            rich.discounted_price = basic.price
    except Exception:
        pass


def _finalize_rich_data(extractor, soup, rich):
    """
    Fill missing rich fields using generic cross-platform fallbacks.
    Platform-specific extractors set primary values first; this finalizer
    only backfills when fields are still empty.
    """
    try:
        url = getattr(rich, 'url', None)
        if url and (not rich.title or not rich.image):
            _fallback_from_basic_extract(extractor, url, rich)
        jld = extractor._get_product_jsonld(soup) or {}
        page_text = extractor.clean_text(soup.get_text(" ", strip=True))
        page_text_lower = page_text.lower()

        # Identity
        if not rich.title and isinstance(jld.get("name"), str):
            rich.title = extractor.clean_text(jld.get("name"))
        if not rich.brand:
            brand = jld.get("brand")
            if isinstance(brand, dict):
                rich.brand = extractor.clean_text(brand.get("name", ""))
            elif isinstance(brand, str):
                rich.brand = extractor.clean_text(brand)

        # Pricing from JSON-LD offers fallback
        price_from_jld, mrp_from_jld = _extract_prices_from_offers(jld.get("offers"))
        if rich.discounted_price is None:
            rich.discounted_price = price_from_jld
        if rich.original_price is None:
            rich.original_price = mrp_from_jld
        if rich.original_price is not None and rich.discounted_price is not None:
            pct, amt = extractor._compute_discount(rich.original_price, rich.discounted_price)
            if rich.discount_percent is None:
                rich.discount_percent = pct
            if rich.discount_amount is None:
                rich.discount_amount = amt

        # Offers
        offer_texts = _collect_offer_texts(extractor, soup, jld, page_text)
        if rich.all_offers:
            offer_texts = _dedupe_strings(list(rich.all_offers) + offer_texts, limit=25)
        if offer_texts:
            rich.all_offers = offer_texts
            if not rich.offer_label:
                rich.offer_label = offer_texts[0]
        elif rich.offer_label and not rich.all_offers:
            rich.all_offers = [rich.offer_label]

        # EMI
        if not rich.emi_options:
            emi_m = re.search(
                r"(No\s*Cost\s*EMI[^.]{0,80}|EMI[^.]{0,100}(?:/mo|month|per month))",
                page_text,
                flags=re.IGNORECASE,
            )
            if emi_m:
                rich.emi_options = extractor.clean_text(emi_m.group(1))[:200]

        # Media
        images = []
        if rich.all_images:
            images.extend(rich.all_images)
        fallback_images = extractor._all_images_from_soup(soup)
        if fallback_images:
            images.extend(fallback_images)
        images = _dedupe_urls(images)
        if images:
            rich.all_images = images
            if not rich.image:
                rich.image = images[0]
        elif rich.image:
            rich.all_images = [rich.image]
        if not rich.product_video_url:
            rich.product_video_url = _extract_video_url(soup)

        # Description
        if not rich.long_description and isinstance(jld.get("description"), str):
            rich.long_description = extractor.clean_text(jld.get("description"))
        if not rich.short_description:
            rich.short_description = _infer_short_description(extractor, rich.long_description)

        # Categories
        if not (rich.category and rich.subcategory):
            cats = [c for c in extractor._breadcrumb_categories(soup) if c and len(c) > 1]
            if cats:
                rich.category = rich.category or cats[0]
                rich.subcategory = rich.subcategory or (cats[1] if len(cats) > 1 else None)
                rich.sub_subcategory = rich.sub_subcategory or (cats[2] if len(cats) > 2 else None)
        if not rich.category and isinstance(jld.get("category"), str):
            cat_parts = [extractor.clean_text(p) for p in re.split(r">|/|\|", jld.get("category")) if extractor.clean_text(p)]
            if cat_parts:
                rich.category = cat_parts[0]
                if len(cat_parts) > 1 and not rich.subcategory:
                    rich.subcategory = cat_parts[1]
                if len(cat_parts) > 2 and not rich.sub_subcategory:
                    rich.sub_subcategory = cat_parts[2]

        # Product ID / SKU / Model
        if not rich.product_id:
            for key in ("sku", "mpn", "productID", "productId", "asin", "gtin13", "gtin12"):
                if jld.get(key):
                    rich.product_id = str(jld.get(key))
                    break
        if not rich.product_id:
            rich.product_id = _extract_model_id_from_url(url=rich.url or "")

        # Specifications
        specs: Dict[str, Any] = dict(rich.full_specifications or {})
        specs_from_jld = _extract_specs_from_jsonld(jld)
        if specs_from_jld:
            specs.update(specs_from_jld)
        if not specs:
            table_specs = extractor._extract_specs_from_table(soup)
            if table_specs:
                specs.update(table_specs)
        rich.full_specifications = specs or None

        # Derive color/size from specs when missing
        if rich.full_specifications:
            for k, v in rich.full_specifications.items():
                key_l = str(k).lower()
                val_s = str(v)
                if not rich.color and "color" in key_l:
                    rich.color = val_s
                if not rich.size and any(t in key_l for t in ("size", "storage", "capacity", "ram", "rom", "variant")):
                    rich.size = val_s
                if not rich.product_id and any(t in key_l for t in ("model", "sku", "asin", "product id")):
                    rich.product_id = val_s

        # Variants
        if not rich.all_variants:
            rich.all_variants = _extract_all_variants(extractor, soup, jld)
        if rich.all_variants:
            if not rich.color:
                for variant in rich.all_variants:
                    if str(variant.get("name", "")).lower() in ("color", "colour", "shade"):
                        rich.color = str(variant.get("value", "")) or None
                        if rich.color:
                            break
            if not rich.size:
                for variant in rich.all_variants:
                    if str(variant.get("name", "")).lower() in ("size", "storage", "capacity", "ram", "rom"):
                        rich.size = str(variant.get("value", "")) or None
                        if rich.size:
                            break

        # Ratings
        jld_rating, jld_count = extractor._rating_from_jsonld(soup)
        if rich.average_rating is None:
            rich.average_rating = jld_rating
        if rich.total_ratings_count is None:
            rich.total_ratings_count = jld_count
        review_count_jld = _extract_review_count_from_jsonld(jld)
        if rich.total_reviews_count is None:
            rich.total_reviews_count = review_count_jld or rich.total_ratings_count
        if not rich.rating_breakdown:
            rich.rating_breakdown = _extract_rating_breakdown(page_text)
        if not rich.top_positive_review or not rich.top_critical_review:
            top_pos, top_crit = _extract_top_reviews(extractor, soup)
            rich.top_positive_review = rich.top_positive_review or top_pos
            rich.top_critical_review = rich.top_critical_review or top_crit

        # Stock and delivery
        if rich.in_stock is None:
            if re.search(r"out of stock|currently unavailable|sold out|not available", page_text_lower):
                rich.in_stock = False
            elif re.search(r"in stock|available|ready to ship", page_text_lower):
                rich.in_stock = True
        if not rich.stock_left:
            sl_m = re.search(r"(only\s+\d+\s+left[^.,;]*)", page_text, flags=re.IGNORECASE)
            if sl_m:
                rich.stock_left = extractor.clean_text(sl_m.group(1))
        if not rich.delivery_estimate:
            rich.delivery_estimate = _extract_delivery_estimate(extractor, soup, page_text)
        if rich.free_delivery is None:
            if rich.delivery_estimate and "free" in rich.delivery_estimate.lower():
                rich.free_delivery = True
            elif "free delivery" in page_text_lower:
                rich.free_delivery = True
        if rich.delivery_charge is None:
            rich.delivery_charge = _extract_delivery_charge(page_text)
        if rich.free_delivery is None and rich.delivery_charge == 0:
            rich.free_delivery = True
        if rich.pincode_based_delivery is None:
            rich.pincode_based_delivery = bool(
                re.search(r"pincode|pin code|zip code|delivery to", page_text_lower)
            )

        # Seller
        if not rich.seller_name:
            seller_name = _extract_seller_from_jsonld(jld)
            if not seller_name:
                seller_name = _extract_seller_from_text(page_text)
            rich.seller_name = _sanitize_seller_name(seller_name) if seller_name else None
        else:
            rich.seller_name = _sanitize_seller_name(rich.seller_name)
        if not rich.sold_by and rich.seller_name:
            rich.sold_by = rich.seller_name
        else:
            rich.sold_by = _sanitize_seller_name(rich.sold_by) if rich.sold_by else None
        if not rich.fulfilled_by:
            fulfilled_m = re.search(r"Fulfilled by\s+([A-Za-z0-9 .&'-]+)", page_text, flags=re.IGNORECASE)
            if fulfilled_m:
                rich.fulfilled_by = extractor.clean_text(fulfilled_m.group(1))
        if not rich.seller_rating:
            sr_m = re.search(r"seller rating[:\s]*([\d.]+(?:/5)?)", page_text, flags=re.IGNORECASE)
            if sr_m:
                rich.seller_rating = extractor.clean_text(sr_m.group(1))

        # Badges and sponsored
        badges = list(rich.badges or [])
        badges.extend(_extract_badges(soup, page_text))
        rich.badges = _dedupe_strings(badges, limit=12) or None
        # Remove deal-timer placeholder junk (NO_OF_HOURS, NO_OF_MINUTES, etc.)
        b_filtered, o_filtered = _filter_placeholder_badges_and_offers(
            list(rich.badges or []), list(rich.all_offers or [])
        )
        rich.badges = b_filtered
        rich.all_offers = o_filtered
        if rich.offer_label and _is_placeholder_or_junk(rich.offer_label):
            rich.offer_label = None
        if rich.offer_label is None and o_filtered:
            rich.offer_label = o_filtered[0]
        if rich.sponsored is None:
            rich.sponsored = bool(re.search(r"\bsponsored\b", page_text_lower))

        # Tags
        if not rich.tags:
            rich.tags = _extract_keywords(extractor, soup, rich, jld)

        return rich

    except Exception as e:
        logger.warning(f"Finalizer fallback fill error: {e}")
        return rich


def _extract_prices_from_offers(offers_obj) -> tuple:
    discounted = None
    original = None

    offers: List[Dict[str, Any]] = []
    if isinstance(offers_obj, dict):
        offers = [offers_obj]
    elif isinstance(offers_obj, list):
        offers = [o for o in offers_obj if isinstance(o, dict)]

    for offer in offers:
        cand_discounted = _extract_nested_price(offer, ["price", "lowPrice", "offerPrice", "sellingPrice"])
        cand_original = _extract_nested_price(offer, ["highPrice", "mrp", "listPrice", "maxPrice"])
        if discounted is None and cand_discounted is not None:
            discounted = cand_discounted
        if original is None and cand_original is not None:
            original = cand_original

        # priceSpecification object/list fallback
        ps = offer.get("priceSpecification")
        cand_ps_discount = _extract_nested_price(ps, ["price", "minPrice", "value"])
        cand_ps_original = _extract_nested_price(ps, ["maxPrice", "mrp", "listPrice"])
        if discounted is None and cand_ps_discount is not None:
            discounted = cand_ps_discount
        if original is None and cand_ps_original is not None:
            original = cand_ps_original

    return discounted, original


def _extract_nested_price(obj, keys: List[str]) -> Optional[float]:
    if obj is None:
        return None
    if isinstance(obj, (int, float, str)):
        return _safe_float(obj)
    if isinstance(obj, list):
        for item in obj:
            val = _extract_nested_price(item, keys)
            if val is not None:
                return val
        return None
    if isinstance(obj, dict):
        for k in keys:
            if k in obj:
                val = _extract_nested_price(obj.get(k), keys)
                if val is not None:
                    return val
        for value in obj.values():
            val = _extract_nested_price(value, keys)
            if val is not None:
                return val
    return None


def _collect_offer_texts(extractor, soup, jld: Dict[str, Any], page_text: str) -> List[str]:
    offers: List[str] = []

    # JSON-LD offer text
    offers_obj = jld.get("offers")
    if isinstance(offers_obj, dict):
        offers_obj = [offers_obj]
    if isinstance(offers_obj, list):
        for offer in offers_obj:
            if not isinstance(offer, dict):
                continue
            for key in ("name", "description", "category"):
                val = offer.get(key)
                if isinstance(val, str):
                    txt = extractor.clean_text(val)
                    if _is_offer_like_text(txt):
                        offers.append(txt)

    # Offer-looking containers from DOM
    dom_offer_re = re.compile(r"offer|coupon|deal|promo|cashback|bank|card|discount|save", re.I)
    nodes = soup.find_all(["li", "div", "span", "p"])[:1400]
    for node in nodes:
        meta = f"{node.get('id', '')} {' '.join(node.get('class', []))}".strip()
        if not dom_offer_re.search(meta):
            continue
        txt = extractor.clean_text(node.get_text(" ", strip=True))
        if _is_offer_like_text(txt):
            offers.append(txt)

    # Regex fallback on page text
    for match in re.findall(
        r"(Bank Offer[^.]{0,120}|Coupon[^.]{0,120}|Cashback[^.]{0,120}|Deal of the Day[^.]{0,120}|No Cost EMI[^.]{0,120})",
        page_text,
        flags=re.IGNORECASE,
    ):
        txt = extractor.clean_text(match)
        if _is_offer_like_text(txt):
            offers.append(txt)

    return _dedupe_strings(offers, limit=25)


def _is_offer_like_text(text: str) -> bool:
    if not text:
        return False
    if len(text) < 6 or len(text) > 220:
        return False
    return bool(
        re.search(
            r"offer|coupon|deal|cashback|bank|card|save|discount|emi",
            text,
            flags=re.IGNORECASE,
        )
    )


def _extract_video_url(soup) -> Optional[str]:
    # Meta tags
    for key in ("og:video", "og:video:url", "twitter:player:stream"):
        tag = soup.find("meta", {"property": key}) or soup.find("meta", {"name": key})
        if tag and tag.get("content"):
            return tag.get("content")

    # Native video element
    video_tag = soup.find("video")
    if video_tag:
        src = video_tag.get("src")
        if src and src.startswith("http"):
            return src
        source_tag = video_tag.find("source")
        if source_tag and source_tag.get("src"):
            s = source_tag.get("src")
            if s.startswith("http"):
                return s

    # Script fallback
    for script in soup.find_all("script"):
        content = script.string or script.get_text() or ""
        m = re.search(r"https?://[^\s\"']+\.(?:mp4|m3u8)", content, flags=re.IGNORECASE)
        if m:
            return m.group(0)
    return None


def _infer_short_description(extractor, long_description: Optional[str]) -> Optional[str]:
    if not long_description:
        return None
    lines = [extractor.clean_text(x) for x in re.split(r"\n|[.;]", long_description) if extractor.clean_text(x)]
    if not lines:
        return None
    first = lines[0]
    if len(first) > 240:
        return first[:237].rstrip() + "..."
    return first


def _extract_model_id_from_url(url: str) -> Optional[str]:
    if not url:
        return None

    # Common query-param IDs
    query_match = re.search(
        r"(?:[?&](?:pid|sku|asin|product[_-]?id|item[_-]?id|model[_-]?number)=)([A-Za-z0-9_-]+)",
        url,
        flags=re.IGNORECASE,
    )
    if query_match:
        return query_match.group(1)

    # Amazon ASIN path
    asin_match = re.search(r"/dp/([A-Z0-9]{10})", url)
    if asin_match:
        return asin_match.group(1)

    return None


def _extract_specs_from_jsonld(jld: Dict[str, Any]) -> Dict[str, Any]:
    specs: Dict[str, Any] = {}
    if not isinstance(jld, dict):
        return specs

    props = jld.get("additionalProperty") or jld.get("additionalProperties")
    if isinstance(props, dict):
        props = [props]
    if isinstance(props, list):
        for item in props:
            if not isinstance(item, dict):
                continue
            key = item.get("name") or item.get("propertyID")
            val = item.get("value")
            if key and val is not None:
                specs[str(key)] = str(val)

    # Common top-level keys that are often useful as specs
    for key, label in (
        ("material", "Material"),
        ("weight", "Weight"),
        ("mpn", "MPN"),
        ("sku", "SKU"),
        ("color", "Color"),
        ("size", "Size"),
        ("model", "Model"),
    ):
        if jld.get(key) and label not in specs:
            specs[label] = str(jld.get(key))

    return specs


def _extract_all_variants(extractor, soup, jld: Dict[str, Any]) -> Optional[List[Dict[str, Any]]]:
    variants: List[Dict[str, Any]] = []
    variants.extend(_extract_variants_from_jsonld(jld))
    variants.extend(_extract_variants_from_html(extractor, soup))
    variants = _dedupe_variants(variants)
    return variants or None


def _extract_variants_from_jsonld(jld: Dict[str, Any]) -> List[Dict[str, Any]]:
    variants: List[Dict[str, Any]] = []
    offers = jld.get("offers")
    if not isinstance(offers, list):
        return variants

    for offer in offers[:80]:
        if not isinstance(offer, dict):
            continue
        name = offer.get("name") or offer.get("sku") or "variant"
        value_bits = []
        for key in ("color", "colour", "size", "storage", "capacity", "ram", "rom"):
            if offer.get(key):
                value_bits.append(str(offer.get(key)))
        if not value_bits and offer.get("itemOffered"):
            item_offered = offer.get("itemOffered")
            if isinstance(item_offered, dict):
                for key in ("name", "sku", "color", "size"):
                    if item_offered.get(key):
                        value_bits.append(str(item_offered.get(key)))

        variant_value = " / ".join([b for b in value_bits if b]).strip()
        variant_price = _extract_nested_price(offer, ["price", "lowPrice", "offerPrice", "sellingPrice"])

        if not variant_value and not variant_price and name == "variant":
            continue

        variants.append(
            {
                "name": str(name)[:80],
                "value": variant_value[:120] if variant_value else None,
                "price": variant_price,
            }
        )
    return variants


def _extract_variants_from_html(extractor, soup) -> List[Dict[str, Any]]:
    variants: List[Dict[str, Any]] = []
    key_re = re.compile(r"variant|color|colour|size|storage|capacity|ram|rom|shade|flavour|pack", re.I)
    price_re = re.compile(r"(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)", re.I)

    for elem in soup.find_all(["button", "li", "option", "span", "a"])[:2200]:
        own_meta = f"{elem.get('id', '')} {' '.join(elem.get('class', []))}".strip()
        parent = elem.parent
        parent_meta = ""
        if parent:
            parent_meta = f"{parent.get('id', '')} {' '.join(parent.get('class', []))}".strip()
        meta = f"{own_meta} {parent_meta}".strip()
        if not key_re.search(meta):
            continue

        text = extractor.clean_text(
            elem.get("title")
            or elem.get("aria-label")
            or elem.get("data-value")
            or elem.get_text(" ", strip=True)
        )
        if not _looks_like_variant_text(text):
            continue

        name = _normalize_variant_name(meta)
        price = None
        pm = price_re.search(text)
        if pm:
            price = _safe_float(pm.group(1))

        # keep text content clean by removing embedded price
        value = extractor.clean_text(price_re.sub("", text)).strip(" -:")[:120]
        if not value:
            continue

        variants.append({"name": name, "value": value, "price": price})

    return variants


def _normalize_variant_name(meta: str) -> str:
    m = meta.lower()
    if "color" in m or "colour" in m or "shade" in m:
        return "color"
    if "size" in m:
        return "size"
    if "storage" in m or "capacity" in m or "ram" in m or "rom" in m:
        return "storage"
    if "pack" in m:
        return "pack"
    return "variant"


def _looks_like_variant_text(text: str) -> bool:
    if not text:
        return False
    if len(text) < 1 or len(text) > 80:
        return False
    if re.search(r"select|size chart|delivery|wishlist|share|details|review", text, flags=re.IGNORECASE):
        return False
    return True


def _dedupe_variants(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    seen = set()
    out: List[Dict[str, Any]] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip().lower()
        value = str(item.get("value") or "").strip().lower()
        price = item.get("price")
        if isinstance(price, float):
            price = round(price, 2)
        key = (name, value, price)
        if key in seen:
            continue
        seen.add(key)
        out.append(
            {
                "name": item.get("name"),
                "value": item.get("value"),
                "price": item.get("price"),
            }
        )
    return out[:80]


def _extract_rating_breakdown(page_text: str) -> Optional[Dict[str, float]]:
    breakdown: Dict[str, float] = {}

    for star, pct in re.findall(
        r"([1-5])\s*star[s]?\s*[:\-]?\s*([\d.]+)\s*%",
        page_text,
        flags=re.IGNORECASE,
    ):
        breakdown[star] = float(pct)

    for pct, star in re.findall(
        r"([\d.]+)\s*%\s*([1-5])\s*star[s]?",
        page_text,
        flags=re.IGNORECASE,
    ):
        if star not in breakdown:
            breakdown[star] = float(pct)

    if not breakdown:
        return None

    # Normalize impossible values to percentages if needed
    if any(v > 100 for v in breakdown.values()):
        total = sum(breakdown.values())
        if total > 0:
            breakdown = {k: round((v / total) * 100, 2) for k, v in breakdown.items()}

    return breakdown


def _extract_top_reviews(extractor, soup) -> tuple:
    positive = None
    critical = None

    review_blocks = soup.find_all(["div", "article"], attrs={"class": re.compile(r"review|comment", re.I)})[:120]
    for block in review_blocks:
        text = extractor.clean_text(block.get_text(" ", strip=True))
        if len(text) < 20:
            continue

        title = None
        for tag_name in ("h2", "h3", "h4", "strong"):
            title_tag = block.find(tag_name)
            if title_tag:
                title = extractor.clean_text(title_tag.get_text())
                if title:
                    break
        if not title:
            title = text[:90]

        body = None
        for cand in block.find_all(["p", "span", "div"]):
            cand_text = extractor.clean_text(cand.get_text(" ", strip=True))
            if len(cand_text) >= 20 and cand_text != title:
                body = cand_text
                break
        if not body:
            body = text[:400]

        rating = None
        rm = re.search(r"([1-5](?:\.\d)?)\s*(?:out of 5|/5|stars?)", text, flags=re.IGNORECASE)
        if rm:
            rating = _safe_float(rm.group(1))

        review_obj = {"title": title[:160], "body": body[:1000]}

        if rating is not None:
            if rating >= 4 and not positive:
                positive = review_obj
            elif rating <= 2 and not critical:
                critical = review_obj
        elif not positive:
            positive = review_obj

        if positive and critical:
            break

    return positive, critical


def _extract_delivery_estimate(extractor, soup, page_text: str) -> Optional[str]:
    delivery_re = re.compile(r"delivery|deliver|arrive|get it|shipping", re.I)

    for node in soup.find_all(["div", "span", "p"])[:1800]:
        meta = f"{node.get('id', '')} {' '.join(node.get('class', []))}".strip()
        if not delivery_re.search(meta):
            continue
        txt = extractor.clean_text(node.get_text(" ", strip=True))
        if not txt or len(txt) < 8:
            continue
        if delivery_re.search(txt):
            return txt[:220]

    m = re.search(
        r"(Delivered[^.]{0,120}|Delivery[^.]{0,120}|Get it by[^.]{0,120}|Arrives?[^.]{0,120})",
        page_text,
        flags=re.IGNORECASE,
    )
    if m:
        return extractor.clean_text(m.group(1))[:220]
    return None


def _extract_delivery_charge(page_text: str) -> Optional[float]:
    if not page_text:
        return None
    if re.search(r"free delivery|delivery free", page_text, flags=re.IGNORECASE):
        return 0.0
    m = re.search(
        r"(?:delivery|shipping)(?:\s*charges?)?\s*[:\-]?\s*(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)",
        page_text,
        flags=re.IGNORECASE,
    )
    if m:
        return _safe_float(m.group(1))
    return None


def _extract_seller_from_jsonld(jld: Dict[str, Any]) -> Optional[str]:
    offers = jld.get("offers")
    if isinstance(offers, dict):
        offers = [offers]
    if not isinstance(offers, list):
        return None

    for offer in offers:
        if not isinstance(offer, dict):
            continue
        seller = offer.get("seller")
        if isinstance(seller, dict) and seller.get("name"):
            return str(seller.get("name"))
        if isinstance(seller, str):
            return seller
    return None


def _extract_seller_from_text(page_text: str) -> Optional[str]:
    m = re.search(
        r"(?:Sold by|Seller)\s*[:\-]?\s*([A-Za-z0-9 .&'_-]{2,80})",
        page_text,
        flags=re.IGNORECASE,
    )
    if m:
        return _sanitize_seller_name(m.group(1).strip())
    return None


def _sanitize_seller_name(name: Optional[str]) -> Optional[str]:
    """Strip legal/manufacturer boilerplate that sometimes gets scraped with seller name (e.g. Reliance Digital)."""
    if not name or not isinstance(name, str):
        return name
    # Truncate at "Name and address of" or "NA Name and address" (manufacturer/legal text)
    for pattern in [
        r"\s+Name and address of\s+",
        r"\s+NA\s+Name and address",
        r"\s+Name and address of Manufacturer",
    ]:
        parts = re.split(pattern, name, flags=re.IGNORECASE, maxsplit=1)
        if len(parts) > 1:
            name = parts[0].strip()
    return name.strip() or None


def _extract_badges(soup, page_text: str) -> List[str]:
    badges: List[str] = []
    badge_re = re.compile(r"badge|label|tag|ribbon|assured|choice|bestseller|deal|trending", re.I)
    known_badges = [
        "Bestseller",
        "Amazon's Choice",
        "Limited Deal",
        "Trending",
        "Flipkart Assured",
        "Top Rated",
        "New Arrival",
    ]

    for node in soup.find_all(["span", "div", "p"])[:1200]:
        meta = f"{node.get('id', '')} {' '.join(node.get('class', []))}".strip()
        if not badge_re.search(meta):
            continue
        txt = " ".join(node.get_text(" ", strip=True).split())
        if 2 <= len(txt) <= 60 and not _is_placeholder_or_junk(txt):
            badges.append(txt)

    for known in known_badges:
        if re.search(re.escape(known), page_text, flags=re.IGNORECASE):
            badges.append(known)
    # Remove any that look like deal-timer placeholders (e.g. "Limited Deal" block with NO_OF_*)
    badges = [b for b in badges if not _is_placeholder_or_junk(b)]
    return _dedupe_strings(badges, limit=12)


def _extract_keywords(extractor, soup, rich, jld: Dict[str, Any]) -> Optional[List[str]]:
    tags: List[str] = []

    # Meta keywords
    meta_kw = soup.find("meta", {"name": "keywords"})
    if meta_kw and meta_kw.get("content"):
        tags.extend([extractor.clean_text(x) for x in re.split(r",|\|", meta_kw.get("content")) if extractor.clean_text(x)])

    # JSON-LD keywords
    keywords = jld.get("keywords")
    if isinstance(keywords, str):
        tags.extend([extractor.clean_text(x) for x in re.split(r",|\|", keywords) if extractor.clean_text(x)])
    elif isinstance(keywords, list):
        tags.extend([extractor.clean_text(str(x)) for x in keywords if extractor.clean_text(str(x))])

    # Structured tags from known fields
    for val in [rich.brand, rich.category, rich.subcategory, rich.sub_subcategory, rich.color, rich.size]:
        if val:
            tags.append(extractor.clean_text(str(val)))

    # Simple title tokenization fallback
    if rich.title:
        stop = {
            "the",
            "and",
            "with",
            "for",
            "from",
            "pack",
            "inch",
            "in",
            "on",
            "by",
            "of",
        }
        for token in re.findall(r"[A-Za-z0-9][A-Za-z0-9+.-]{2,}", rich.title):
            t = token.lower()
            if t not in stop and not t.isdigit():
                tags.append(token)

    deduped = _dedupe_strings(tags, limit=20)
    return deduped or None


def _extract_review_count_from_jsonld(jld: Dict[str, Any]) -> Optional[int]:
    agg = jld.get("aggregateRating")
    if not isinstance(agg, dict):
        return None
    for key in ("reviewCount", "ratingCount", "userInteractionCount"):
        if agg.get(key) is not None:
            return _safe_int(agg.get(key))
    return None


def _safe_int(val) -> Optional[int]:
    if val is None:
        return None
    try:
        return int(float(str(val).replace(",", "").strip()))
    except (ValueError, TypeError):
        return None


def _dedupe_strings(items: List[str], limit: int = 50) -> List[str]:
    out: List[str] = []
    seen = set()
    for item in items:
        txt = " ".join(str(item).split())
        if not txt:
            continue
        key = txt.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(txt)
        if len(out) >= limit:
            break
    return out


def _dedupe_urls(items: List[str], limit: int = 80) -> List[str]:
    out: List[str] = []
    seen = set()
    for item in items:
        txt = str(item).strip()
        if not txt or not txt.startswith("http"):
            continue
        key = txt.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(txt)
        if len(out) >= limit:
            break
    return out


def _safe_float(val) -> Optional[float]:
    try:
        if val is None:
            return None
        if isinstance(val, (int, float)):
            return float(val)
        cleaned = str(val).replace(",", "").strip()
        cleaned = re.sub(r"[^0-9.]", "", cleaned)
        if not cleaned:
            return None
        # Keep only the first dot if multiple are present.
        if cleaned.count(".") > 1:
            first, *rest = cleaned.split(".")
            cleaned = first + "." + "".join(rest)
        return float(cleaned)
    except (ValueError, TypeError):
        return None
