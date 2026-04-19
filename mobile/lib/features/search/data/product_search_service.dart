import 'dart:async';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:html/dom.dart' as dom;
import 'package:html/parser.dart' as html_parser;
import 'package:http/http.dart' as http;
import 'package:mobile/core/config/app_config.dart';
import 'package:mobile/core/data/app_seed_data.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

final productSearchServiceProvider = Provider<ProductSearchService>((ref) {
  return ProductSearchService();
});

class ProductSearchExecution {
  const ProductSearchExecution({
    required this.query,
    required this.results,
    required this.source,
    required this.usedWebFallback,
    required this.isUrlSearch,
    this.note,
  });

  final String query;
  final List<Deal> results;
  final String source;
  final bool usedWebFallback;
  final bool isUrlSearch;
  final String? note;
}

class ProductSearchService {
  ProductSearchService({http.Client? client})
    : _client = client ?? http.Client();

  final http.Client _client;

  static const Map<String, String> _browserHeaders = <String, String>{
    'User-Agent':
        'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 '
            '(KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Cache-Control': 'no-cache',
  };

  static const List<String> _preferredDomains = <String>[
    'amazon.in',
    'flipkart.com',
    'reliancedigital.in',
    'jiomart.com',
    'croma.com',
    'tatacliq.com',
    'nykaa.com',
    'myntra.com',
    'ajio.com',
  ];

  Future<ProductSearchExecution> searchInput(
    String input, {
    int limit = 8,
  }) async {
    final query = input.trim();
    if (query.isEmpty) {
      return const ProductSearchExecution(
        query: '',
        results: <Deal>[],
        source: 'empty',
        usedWebFallback: false,
        isUrlSearch: false,
      );
    }

    if (_looksLikeUrl(query)) {
      final preview = await previewUrl(query);
      final relatedQuery = preview == null ? query : _simplifyQuery(preview.title);
      final localResults = await searchDealDrop(relatedQuery, limit: limit);
      final webResults = localResults.length >= limit
          ? <Deal>[]
          : await searchWeb(relatedQuery, limit: limit);

      final combined = _dedupeDeals(<Deal>[
        if (preview != null) preview,
        ...localResults,
        ...webResults,
      ]).take(limit).toList();

      return ProductSearchExecution(
        query: relatedQuery,
        results: combined,
        source: preview != null ? 'Direct product' : 'Web',
        usedWebFallback: webResults.isNotEmpty,
        isUrlSearch: true,
        note: preview == null
            ? 'Could not parse the exact product page, so showing matching results.'
            : 'Previewed your link and pulled similar offers to compare.',
      );
    }

    final localResults = await searchDealDrop(query, limit: limit);
    final shouldFetchWeb = localResults.length < 3;
    final webResults = shouldFetchWeb ? await searchWeb(query, limit: limit) : <Deal>[];
    final combined = _dedupeDeals(<Deal>[...localResults, ...webResults])
        .take(limit)
        .toList();

    return ProductSearchExecution(
      query: query,
      results: combined,
      source: localResults.isNotEmpty
          ? (webResults.isNotEmpty ? 'DealDrop + Web' : 'DealDrop')
          : 'Web',
      usedWebFallback: webResults.isNotEmpty,
      isUrlSearch: false,
      note: combined.isEmpty
          ? 'No live matches found right now. Try a shorter name or brand.'
          : webResults.isNotEmpty
          ? 'Showing live web matches because local results were limited.'
          : 'Showing the best matches from DealDrop.',
    );
  }

  Future<List<Deal>> searchDealDrop(String query, {int limit = 8}) async {
    final fallback = _rankDeals(AppSeedData.featuredDeals, query, limit: limit);

    try {
      final response = await Supabase.instance.client
          .from('deals')
          .select()
          .order('created_at', ascending: false)
          .limit(60);

      final deals = (response as List<dynamic>)
          .map((dynamic item) => Deal.fromMap(Map<String, dynamic>.from(item)))
          .toList();
      final ranked = _rankDeals(<Deal>[...deals, ...AppSeedData.featuredDeals], query, limit: limit);
      return ranked.isEmpty ? fallback : ranked;
    } catch (_) {
      return fallback;
    }
  }

  Future<List<Deal>> searchWeb(String query, {int limit = 8}) async {
    final backendResults = await _fetchBackendComparison(query);
    if (backendResults.isNotEmpty) {
      return backendResults.take(limit).toList();
    }

    try {
      final searchUri = Uri.parse(
        'https://duckduckgo.com/html/',
      ).replace(queryParameters: <String, String>{
        'q': _buildShoppingQuery(query),
        'kl': 'in-en',
      });

      final response = await _client
          .get(searchUri, headers: _browserHeaders)
          .timeout(const Duration(seconds: 45));

      if (response.statusCode != 200) {
        return <Deal>[];
      }

      final document = html_parser.parse(response.body);
      final hits = _parseDuckDuckGoResults(document);
      if (hits.isEmpty) {
        return <Deal>[];
      }

      final hydratedCount = hits.length >= 4 ? 4 : hits.length;
      final hydrated = await Future.wait<Deal?>(
        hits.take(hydratedCount).map(_hydrateSearchHit),
      );

      final remaining = hits
          .skip(hydratedCount)
          .map(_hitToDeal)
          .toList();

      return _dedupeDeals(<Deal>[
        ...hydrated.whereType<Deal>(),
        ...remaining,
      ]).take(limit).toList();
    } catch (_) {
      return <Deal>[];
    }
  }

  Future<Deal?> previewUrl(String url) async {
    final backendPreview = await _fetchBackendPreview(url);
    if (backendPreview != null) {
      return backendPreview;
    }

    return _previewDirect(url);
  }

  Future<List<Deal>> _fetchBackendComparison(String query) async {
    try {
      final response = await _client
          .post(
            Uri.parse('${AppConfig.baseUrl}/compare/'),
            headers: const <String, String>{'Content-Type': 'application/json'},
            body: jsonEncode(<String, String>{'query': query}),
          )
          .timeout(const Duration(seconds: 45));

      if (response.statusCode != 200) {
        return <Deal>[];
      }

      final body = jsonDecode(response.body);
      if (body is! List<dynamic>) {
        return <Deal>[];
      }

      return body
          .map((dynamic item) {
            final map = item is Map
                ? Map<String, dynamic>.from(item)
                : <String, dynamic>{};
            final title = map['title']?.toString().trim() ?? '';
            if (title.isEmpty) {
              return null;
            }

            final url = map['url']?.toString().trim() ?? '';
            final platform = map['store']?.toString().trim() ??
                _platformFromUrl(url);
            return Deal(
              id: _dealId(url, title),
              title: title,
              price: _normalizePrice(map['price']?.toString()),
              profitLink: url,
              imageUrl: map['image']?.toString().trim().isNotEmpty == true
                  ? map['image']!.toString()
                  : _placeholderImage(title),
              platform: platform,
              isPremium: false,
              username: 'Web',
              createdAt: DateTime.now(),
            );
          })
          .whereType<Deal>()
          .toList();
    } catch (_) {
      return <Deal>[];
    }
  }

  Future<Deal?> _fetchBackendPreview(String url) async {
    try {
      final response = await _client
          .post(
            Uri.parse('${AppConfig.baseUrl}/preview'),
            headers: const <String, String>{'Content-Type': 'application/json'},
            body: jsonEncode(<String, String>{'url': url}),
          )
          .timeout(const Duration(seconds: 30));

      if (response.statusCode != 200) {
        return null;
      }

      final body = jsonDecode(response.body);
      if (body is! Map) {
        return null;
      }

      final map = Map<String, dynamic>.from(body);
      final title = map['title']?.toString().trim() ?? '';
      if (title.isEmpty) {
        return null;
      }

      return Deal(
        id: _dealId(url, title),
        title: title,
        price: _normalizePrice(map['price']?.toString()),
        profitLink: map['url']?.toString().trim().isNotEmpty == true
            ? map['url']!.toString()
            : url,
        imageUrl: map['image']?.toString().trim().isNotEmpty == true
            ? map['image']!.toString()
            : _placeholderImage(title),
        platform: map['store']?.toString().trim().isNotEmpty == true
            ? map['store']!.toString()
            : _platformFromUrl(url),
        isPremium: false,
        username: 'Web',
        createdAt: DateTime.now(),
      );
    } catch (_) {
      return null;
    }
  }

  Future<Deal?> _hydrateSearchHit(_WebSearchHit hit) async {
    final directPreview = await _previewDirect(
      hit.url,
      fallbackTitle: hit.title,
      snippet: hit.snippet,
    );
    return directPreview ?? _hitToDeal(hit);
  }

  Future<Deal?> _previewDirect(
    String url, {
    String? fallbackTitle,
    String? snippet,
  }) async {
    final uri = Uri.tryParse(url);
    if (uri == null || !(uri.isScheme('http') || uri.isScheme('https'))) {
      return null;
    }

    try {
      final response = await _client
          .get(uri, headers: _browserHeaders)
          .timeout(const Duration(seconds: 30));

      if (response.statusCode < 200 || response.statusCode >= 400) {
        return null;
      }

      final body = response.body;
      final document = html_parser.parse(body);
      final title =
          _firstNonEmpty(<String?>[
            _metaContent(document, 'meta[property="og:title"]'),
            _metaContent(document, 'meta[name="twitter:title"]'),
            document.querySelector('#productTitle')?.text,
            document.querySelector('title')?.text,
            fallbackTitle,
          ])?.replaceAll(RegExp(r'\s+'), ' ').trim();

      if (title == null || title.isEmpty) {
        return null;
      }

      final price = _firstNonEmpty(<String?>[
            _extractMetaPrice(document),
            _extractAmazonPrice(body),
            _extractJsonPrice(body),
            _extractSnippetPrice(snippet),
          ]) ??
          'Tap to view';

      final image =
          _firstNonEmpty(<String?>[
            _metaContent(document, 'meta[property="og:image"]'),
            _metaContent(document, 'meta[name="twitter:image"]'),
            _extractAmazonImage(body),
          ]) ??
          _placeholderImage(title);

      return Deal(
        id: _dealId(url, title),
        title: title,
        price: _normalizePrice(price),
        profitLink: url,
        imageUrl: image,
        platform: _platformFromUrl(url),
        isPremium: false,
        username: 'Web',
        createdAt: DateTime.now(),
      );
    } catch (_) {
      return null;
    }
  }

  List<_WebSearchHit> _parseDuckDuckGoResults(dom.Document document) {
    final results = <_WebSearchHit>[];

    for (final node in document.querySelectorAll('.result')) {
      final anchor = node.querySelector('.result__a');
      if (anchor == null) {
        continue;
      }

      final title = anchor.text.trim();
      final rawHref = anchor.attributes['href'] ?? '';
      final url = _decodeDuckDuckGoUrl(rawHref);
      if (title.isEmpty || url.isEmpty) {
        continue;
      }

      final host = Uri.tryParse(url)?.host ?? '';
      if (!_preferredDomains.any(host.contains) &&
          !_preferredDomains.any(title.toLowerCase().contains)) {
        continue;
      }

      results.add(
        _WebSearchHit(
          title: title,
          url: url,
          platform: _platformFromUrl(url),
          snippet:
              node.querySelector('.result__snippet')?.text.trim() ?? '',
        ),
      );
    }

    return results;
  }

  Deal _hitToDeal(_WebSearchHit hit) {
    final price = _extractSnippetPrice(hit.snippet) ?? 'Tap to view';
    return Deal(
      id: _dealId(hit.url, hit.title),
      title: hit.title,
      price: _normalizePrice(price),
      profitLink: hit.url,
      imageUrl: _placeholderImage(hit.title),
      platform: hit.platform,
      isPremium: false,
      username: 'Web',
      createdAt: DateTime.now(),
    );
  }

  List<Deal> _rankDeals(List<Deal> deals, String query, {required int limit}) {
    final tokens = _tokenize(query);
    if (tokens.isEmpty) {
      return deals.take(limit).toList();
    }

    final ranked = deals
        .map((Deal deal) => MapEntry<Deal, int>(deal, _scoreDeal(deal, tokens)))
        .where((MapEntry<Deal, int> entry) => entry.value > 0)
        .toList()
      ..sort((MapEntry<Deal, int> a, MapEntry<Deal, int> b) {
        return b.value.compareTo(a.value);
      });

    return _dedupeDeals(
      ranked.map((MapEntry<Deal, int> entry) => entry.key).toList(),
    ).take(limit).toList();
  }

  int _scoreDeal(Deal deal, List<String> tokens) {
    final haystack = '${deal.title} ${deal.platform}'.toLowerCase();
    var score = 0;

    for (final token in tokens) {
      if (haystack.contains(token)) {
        score += 18;
      }
      if (deal.title.toLowerCase().startsWith(token)) {
        score += 8;
      }
      if (deal.platform.toLowerCase().contains(token)) {
        score += 6;
      }
    }

    if (tokens.every(haystack.contains)) {
      score += 24;
    }

    return score;
  }

  List<Deal> _dedupeDeals(List<Deal> deals) {
    final seen = <String>{};
    final output = <Deal>[];

    for (final deal in deals) {
      final key = '${deal.profitLink}|${deal.title.toLowerCase()}';
      if (!seen.add(key)) {
        continue;
      }
      output.add(deal);
    }

    return output;
  }

  List<String> _tokenize(String query) {
    return query
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9\s]'), ' ')
        .split(RegExp(r'\s+'))
        .where((String token) => token.length >= 2)
        .toList();
  }

  bool _looksLikeUrl(String input) {
    final uri = Uri.tryParse(input);
    return uri != null &&
        (uri.isScheme('http') || uri.isScheme('https')) &&
        uri.host.isNotEmpty;
  }

  String _simplifyQuery(String title) {
    final cleaned = title
        .replaceAll(RegExp(r'\([^)]*\)|\[[^\]]*\]'), ' ')
        .replaceAll(RegExp(r'[^a-zA-Z0-9\s]'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    final words = cleaned.split(' ');
    return words.length <= 6 ? cleaned : words.take(6).join(' ');
  }

  String _buildShoppingQuery(String query) {
    return '$query (${_preferredDomains.join(' OR ')})';
  }

  String _decodeDuckDuckGoUrl(String rawHref) {
    final href = rawHref.startsWith('//') ? 'https:$rawHref' : rawHref;
    final uri = Uri.tryParse(href);
    if (uri == null) {
      return '';
    }

    final redirected = uri.queryParameters['uddg'];
    return redirected == null || redirected.isEmpty
        ? href
        : Uri.decodeFull(redirected);
  }

  String _platformFromUrl(String url) {
    final host = Uri.tryParse(url)?.host.toLowerCase() ?? '';
    if (host.contains('amazon')) return 'amazon';
    if (host.contains('flipkart')) return 'flipkart';
    if (host.contains('myntra')) return 'myntra';
    if (host.contains('ajio')) return 'ajio';
    if (host.contains('nykaa')) return 'nykaa';
    if (host.contains('croma')) return 'croma';
    if (host.contains('reliance')) return 'reliance digital';
    if (host.contains('jiomart')) return 'jiomart';
    if (host.contains('tata')) return 'tata cliq';
    return host.isEmpty ? 'web' : host.replaceFirst('www.', '');
  }

  String _dealId(String url, String title) {
    return '${url.hashCode}-${title.hashCode}';
  }

  String _placeholderImage(String title) {
    final label = Uri.encodeComponent(title.split(' ').take(2).join(' '));
    return 'https://placehold.co/600x600/111A36/FFFFFF?text=$label';
  }

  String? _metaContent(dom.Document document, String selector) {
    return document.querySelector(selector)?.attributes['content']?.trim();
  }

  String? _extractMetaPrice(dom.Document document) {
    return _firstNonEmpty(<String?>[
      _metaContent(document, 'meta[property="product:price:amount"]'),
      _metaContent(document, 'meta[property="og:price:amount"]'),
      document.querySelector('[itemprop="price"]')?.attributes['content'],
    ]);
  }

  String? _extractAmazonPrice(String body) {
    final matches = <RegExp>[
      RegExp(r'a-offscreen">([^<]*[0-9][^<]*)<'),
      RegExp(r'a-price-whole">([^<]+)<'),
    ];

    for (final pattern in matches) {
      final match = pattern.firstMatch(body);
      if (match != null) {
        return match.group(1)?.trim();
      }
    }

    return null;
  }

  String? _extractAmazonImage(String body) {
    final match = RegExp(r'"hiRes":"([^"]+)"').firstMatch(body);
    return match?.group(1)?.replaceAll(r'\/', '/');
  }

  String? _extractJsonPrice(String body) {
    final patterns = <RegExp>[
      RegExp(r'"price"\s*:\s*"([^"]+)"'),
      RegExp(r'"price"\s*:\s*([0-9]+(?:\.[0-9]+)?)'),
    ];

    for (final pattern in patterns) {
      final match = pattern.firstMatch(body);
      if (match != null) {
        return match.group(1)?.trim();
      }
    }

    return null;
  }

  String? _extractSnippetPrice(String? snippet) {
    if (snippet == null || snippet.isEmpty) {
      return null;
    }

    final match = RegExp(
      r'(?:Rs\.?|INR)\s?[0-9,]+(?:\.[0-9]{2})?|[0-9,]+\s?Rs\.?',
      caseSensitive: false,
    ).firstMatch(snippet);

    return match?.group(0)?.trim();
  }

  String _normalizePrice(String? rawPrice) {
    final cleaned = rawPrice?.trim();
    if (cleaned == null || cleaned.isEmpty) {
      return 'Tap to view';
    }

    final digits = cleaned.replaceAll(RegExp(r'[^0-9.]'), '');
    if (digits.isEmpty) {
      return cleaned;
    }

    final value = double.tryParse(digits);
    if (value == null) {
      return cleaned;
    }

    final fixed = value.toStringAsFixed(0);
    final formatted = fixed.replaceAllMapped(
      RegExp(r'\B(?=(\d{3})+(?!\d))'),
      (_) => ',',
    );
    return 'Rs $formatted';
  }

  String? _firstNonEmpty(List<String?> values) {
    for (final value in values) {
      if (value != null && value.trim().isNotEmpty) {
        return value.trim();
      }
    }
    return null;
  }
}

class _WebSearchHit {
  const _WebSearchHit({
    required this.title,
    required this.url,
    required this.platform,
    required this.snippet,
  });

  final String title;
  final String url;
  final String platform;
  final String snippet;
}
