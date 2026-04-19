import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/core/data/app_seed_data.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/search/data/product_search_service.dart';

final aiRepositoryProvider = Provider<AIRepository>((ref) {
  return AIRepository(ref.watch(productSearchServiceProvider));
});

class AIChatOptions {
  const AIChatOptions({required this.categories, required this.brands});

  final List<String> categories;
  final List<String> brands;
}

class AIAnalysis {
  const AIAnalysis({
    required this.productName,
    this.brand,
    this.category,
    this.minPrice,
    this.maxPrice,
  });

  final String productName;
  final String? brand;
  final String? category;
  final double? minPrice;
  final double? maxPrice;
}

class AIReply {
  const AIReply({
    required this.response,
    required this.products,
    required this.source,
    required this.suggestions,
    required this.nextActions,
    required this.usedRelaxedFilters,
  });

  final String response;
  final List<Deal> products;
  final String source;
  final List<String> suggestions;
  final List<String> nextActions;
  final bool usedRelaxedFilters;
}

class AIRepository {
  AIRepository(this._searchService);

  final ProductSearchService _searchService;

  static const Map<String, List<String>> _categoryKeywords =
      <String, List<String>>{
        'mobiles': <String>[
          'mobile',
          'phone',
          'iphone',
          'android',
          'galaxy',
          'pixel',
        ],
        'laptops': <String>[
          'laptop',
          'notebook',
          'macbook',
          'gaming laptop',
          'ultrabook',
        ],
        'audio': <String>[
          'earbuds',
          'earphones',
          'headphones',
          'speaker',
          'soundbar',
          'audio',
        ],
        'fashion': <String>[
          'shirt',
          'jeans',
          'shoes',
          'fashion',
          'dress',
          'sneakers',
        ],
        'home': <String>[
          'home',
          'vacuum',
          'mop',
          'kitchen',
          'appliance',
          'furniture',
        ],
        'appliances': <String>[
          'fridge',
          'washing machine',
          'ac',
          'air conditioner',
          'mixer',
          'grinder',
        ],
      };

  Future<AIChatOptions> getChatOptions() async {
    return AIChatOptions(
      categories: AppSeedData.aiCategories,
      brands: AppSeedData.aiBrands,
    );
  }

  Future<AIAnalysis> analyzeText(String text) async {
    final cleaned = text.trim();
    final lower = cleaned.toLowerCase();

    String? brand;
    for (final candidate in AppSeedData.aiBrands) {
      if (lower.contains(candidate.toLowerCase())) {
        brand = candidate;
        break;
      }
    }

    String? category;
    for (final entry in _categoryKeywords.entries) {
      if (entry.value.any(lower.contains)) {
        category = entry.key;
        break;
      }
    }

    double? minPrice;
    double? maxPrice;

    final betweenMatch = RegExp(
      r'between\s+([0-9]+(?:\.[0-9]+)?k?)\s+(?:and|to)\s+([0-9]+(?:\.[0-9]+)?k?)',
      caseSensitive: false,
    ).firstMatch(lower);
    if (betweenMatch != null) {
      minPrice = _parseBudgetValue(betweenMatch.group(1));
      maxPrice = _parseBudgetValue(betweenMatch.group(2));
    }

    final underMatch = RegExp(
      r'(?:under|below|less than|within|upto|up to)\s+([0-9]+(?:\.[0-9]+)?k?)',
      caseSensitive: false,
    ).firstMatch(lower);
    if (underMatch != null) {
      maxPrice = _parseBudgetValue(underMatch.group(1));
    }

    final overMatch = RegExp(
      r'(?:above|over|from|more than)\s+([0-9]+(?:\.[0-9]+)?k?)',
      caseSensitive: false,
    ).firstMatch(lower);
    if (overMatch != null) {
      minPrice = _parseBudgetValue(overMatch.group(1));
    }

    final productName = cleaned
        .replaceAll(RegExp(r'(?i)\b(best|buy|show|find|need|want|looking)\b'), ' ')
        .replaceAll(RegExp(r'(?i)\bunder\b.*$'), ' ')
        .replaceAll(RegExp(r'(?i)\bbetween\b.*$'), ' ')
        .replaceAll(RegExp(r'(?i)\bbelow\b.*$'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();

    return AIAnalysis(
      productName: productName.isEmpty ? cleaned : productName,
      brand: brand,
      category: category,
      minPrice: minPrice,
      maxPrice: maxPrice,
    );
  }

  Future<AIReply> chat({
    required String query,
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
    int limit = 8,
    bool strictFilters = false,
    bool allowWebFallback = true,
  }) async {
    final analysis = await analyzeText(query);
    final effectiveBrand = _cleanText(brand) ?? analysis.brand;
    final effectiveCategory = _cleanText(category) ?? analysis.category;
    final effectiveMinPrice = minPrice ?? analysis.minPrice;
    final effectiveMaxPrice = maxPrice ?? analysis.maxPrice;
    final searchPhrase = _buildSearchPhrase(
      analysis.productName.isEmpty ? query : analysis.productName,
      brand: effectiveBrand,
      category: effectiveCategory,
    );

    var results = await _searchService.searchDealDrop(searchPhrase, limit: limit * 2);
    results = _applyFilters(
      results,
      brand: effectiveBrand,
      category: effectiveCategory,
      minPrice: effectiveMinPrice,
      maxPrice: effectiveMaxPrice,
    );

    var usedRelaxedFilters = false;

    if (results.isEmpty && !strictFilters) {
      usedRelaxedFilters = effectiveBrand != null || effectiveCategory != null;
      results = await _searchService.searchDealDrop(searchPhrase, limit: limit * 2);
      results = _applyFilters(
        results,
        minPrice: effectiveMinPrice,
        maxPrice: effectiveMaxPrice,
      );
    }

    if (results.isNotEmpty) {
      final topResults = results.take(limit).toList();
      return AIReply(
        response: _buildResponse(
          query: query,
          source: 'DealDrop',
          deals: topResults,
          brand: effectiveBrand,
          category: effectiveCategory,
          minPrice: effectiveMinPrice,
          maxPrice: effectiveMaxPrice,
          usedRelaxedFilters: usedRelaxedFilters,
        ),
        products: topResults,
        source: 'DealDrop',
        suggestions: _buildSuggestions(topResults, effectiveCategory),
        nextActions: _buildActions(topResults),
        usedRelaxedFilters: usedRelaxedFilters,
      );
    }

    if (!allowWebFallback) {
      return AIReply(
        response:
            'I could not find matching DealDrop results for "$query". Try removing a brand filter or widening the budget.',
        products: const <Deal>[],
        source: 'DealDrop',
        suggestions: const <String>['Widen budget', 'Try another brand', 'Use fewer words'],
        nextActions: const <String>[],
        usedRelaxedFilters: usedRelaxedFilters,
      );
    }

    final webQuery = _buildSearchPhrase(
      query,
      brand: effectiveBrand,
      category: effectiveCategory,
      minPrice: effectiveMinPrice,
      maxPrice: effectiveMaxPrice,
    );
    final webResults = await _searchService.searchWeb(webQuery, limit: limit);
    final filteredWebResults = _applyFilters(
      webResults,
      brand: effectiveBrand,
      category: effectiveCategory,
      minPrice: effectiveMinPrice,
      maxPrice: effectiveMaxPrice,
      softCategoryMatch: true,
    ).take(limit).toList();

    return AIReply(
      response: _buildResponse(
        query: query,
        source: 'web',
        deals: filteredWebResults,
        brand: effectiveBrand,
        category: effectiveCategory,
        minPrice: effectiveMinPrice,
        maxPrice: effectiveMaxPrice,
        usedRelaxedFilters: usedRelaxedFilters,
      ),
      products: filteredWebResults,
      source: 'web',
      suggestions: filteredWebResults.isEmpty
          ? const <String>['Try a shorter query', 'Ask for another category']
          : _buildSuggestions(filteredWebResults, effectiveCategory),
      nextActions: filteredWebResults.isEmpty
          ? const <String>[]
          : _buildActions(filteredWebResults),
      usedRelaxedFilters: usedRelaxedFilters,
    );
  }

  List<Deal> _applyFilters(
    List<Deal> deals, {
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
    bool softCategoryMatch = false,
  }) {
    return deals.where((Deal deal) {
      final title = deal.title.toLowerCase();
      final brandMatches = brand == null || title.contains(brand.toLowerCase());
      final categoryMatches = category == null
          ? true
          : _matchesCategory(title, category, softCategoryMatch);
      final price = _parseNumericPrice(deal.price);
      final minMatches = minPrice == null || price == null || price >= minPrice;
      final maxMatches = maxPrice == null || price == null || price <= maxPrice;
      return brandMatches && categoryMatches && minMatches && maxMatches;
    }).toList();
  }

  bool _matchesCategory(String title, String category, bool softMatch) {
    final keywords = _categoryKeywords[category.toLowerCase()] ?? <String>[];
    if (keywords.isEmpty) {
      return softMatch || title.contains(category.toLowerCase());
    }
    return keywords.any(title.contains) || (softMatch && title.contains(category.toLowerCase()));
  }

  String _buildSearchPhrase(
    String query, {
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
  }) {
    final parts = <String>[
      query.trim(),
      if (brand != null && !query.toLowerCase().contains(brand.toLowerCase())) brand,
      if (category != null &&
          !query.toLowerCase().contains(category.toLowerCase()))
        category,
      if (maxPrice != null && minPrice == null) 'under ${maxPrice.toInt()}',
      if (minPrice != null && maxPrice != null)
        'between ${minPrice.toInt()} and ${maxPrice.toInt()}',
    ];

    return parts.where((String part) => part.trim().isNotEmpty).join(' ');
  }

  String _buildResponse({
    required String query,
    required String source,
    required List<Deal> deals,
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
    required bool usedRelaxedFilters,
  }) {
    if (deals.isEmpty) {
      return 'I could not find live matches for "$query". Try a shorter name, a different brand, or a wider budget.';
    }

    final firstDeal = deals.first;
    final budgetLine = _budgetSummary(minPrice, maxPrice);
    final filters = <String>[
      if (category != null) 'category=$category',
      if (brand != null) 'brand=$brand',
      if (budgetLine != null) budgetLine,
    ];

    final header = source == 'web'
        ? 'I found ${deals.length} web matches for "$query".'
        : 'I found ${deals.length} DealDrop matches for "$query".';
    final topLine =
        'Top result: ${firstDeal.title} on ${firstDeal.platform} at ${firstDeal.price}.';
    final filterLine = filters.isEmpty
        ? ''
        : ' Filters: ${filters.join(', ')}.';
    final relaxedLine = usedRelaxedFilters
        ? ' I relaxed some filters to widen the match set.'
        : '';

    return '$header$filterLine $topLine$relaxedLine'.trim();
  }

  String? _budgetSummary(double? minPrice, double? maxPrice) {
    if (minPrice != null && maxPrice != null) {
      return 'budget=Rs ${minPrice.toInt()}-${maxPrice.toInt()}';
    }
    if (maxPrice != null) {
      return 'max=Rs ${maxPrice.toInt()}';
    }
    if (minPrice != null) {
      return 'min=Rs ${minPrice.toInt()}';
    }
    return null;
  }

  List<String> _buildSuggestions(List<Deal> deals, String? category) {
    final suggestions = <String>[
      if (category != null) 'More in $category',
      if (deals.isNotEmpty) 'Show cheaper options',
      if (deals.any((Deal deal) => deal.platform.toLowerCase().contains('amazon')))
        'Amazon alternatives',
      if (deals.any((Deal deal) => deal.platform.toLowerCase().contains('flipkart')))
        'Flipkart alternatives',
    ];

    return suggestions.take(4).toList();
  }

  List<String> _buildActions(List<Deal> deals) {
    if (deals.isEmpty) {
      return const <String>[];
    }
    return const <String>[
      'Cheaper',
      'Top rated',
      'Same brand',
      'In stock only',
    ];
  }

  String? _cleanText(String? value) {
    final cleaned = value?.trim();
    return cleaned == null || cleaned.isEmpty ? null : cleaned;
  }

  double? _parseBudgetValue(String? raw) {
    if (raw == null) {
      return null;
    }

    final cleaned = raw.trim().toLowerCase();
    if (cleaned.endsWith('k')) {
      final value = double.tryParse(cleaned.substring(0, cleaned.length - 1));
      return value == null ? null : value * 1000;
    }
    return double.tryParse(cleaned);
  }

  double? _parseNumericPrice(String raw) {
    final cleaned = raw.replaceAll(RegExp(r'[^0-9.]'), '');
    return cleaned.isEmpty ? null : double.tryParse(cleaned);
  }
}
