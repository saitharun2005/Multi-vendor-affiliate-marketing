import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:async';
import 'package:google_fonts/google_fonts.dart'; // Added Import
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/core/config/app_config.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';
import 'package:mobile/features/deals/data/recently_viewed_provider.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/deals/data/deals_repository.dart';

// ... (SearchScreen class remains same until _ComparisonDealCard)

class _ComparisonDealCard extends ConsumerWidget {
  final Deal deal;
  const _ComparisonDealCard({required this.deal});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Helper to format price
    String formatPrice(String rawPrice) {
      try {
        String cleaned = rawPrice.replaceAll(RegExp(r'[^0-9.]'), '');
        if (cleaned.isEmpty) return rawPrice;
        double value = double.parse(cleaned);
        RegExp reg = RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))');
        List<String> parts = value.toStringAsFixed(0).split('.');
        String mathFunc(Match match) => '${match[1]},';
        String newString = parts[0].replaceAllMapped(reg, mathFunc);
        return '₹$newString';
      } catch (e) {
        return rawPrice;
      }
    }

    // Helper for Logo
    String favicon(String domain) {
      return 'https://www.google.com/s2/favicons?domain=$domain&sz=128';
    }

    String getBrandLogo(String platform) {
      final p = platform.toLowerCase();
      if (p.contains('amazon')) return favicon('amazon.in');
      if (p.contains('flipkart')) return favicon('flipkart.com');
      if (p.contains('myntra')) return favicon('myntra.com');
      if (p.contains('ajio')) return favicon('ajio.com');
      if (p.contains('meesho')) return favicon('meesho.com');
      if (p.contains('jiomart')) return favicon('jiomart.com');
      if (p.contains('croma')) return favicon('croma.com');
      if (p.contains('reliance') || p.contains('reliancedigital')) {
        return favicon('reliancedigital.in');
      }
      if (p.contains('tatacliq') || p.contains('tata cliq')) {
        return favicon('tatacliq.com');
      }
      if (p.contains('nykaa')) return favicon('nykaa.com');
      return 'https://cdn-icons-png.flaticon.com/512/3081/3081559.png';
    }

    return GestureDetector(
      onTap: () {
        if (deal.profitLink.isNotEmpty) {
          ref.read(recentlyViewedProvider.notifier).addDeal(deal);
          launchUrl(
            Uri.parse(deal.profitLink),
            mode: LaunchMode.externalApplication,
          );
        }
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF141B2D),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.white.withOpacity(0.08)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.25),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image
            Container(
              width: 80,
              height: 80,
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: const Color(0xFF0D1424),
                borderRadius: BorderRadius.circular(8),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(6),
                child: Image.network(
                  deal.imageUrl.isNotEmpty
                      ? deal.imageUrl
                      : 'https://placehold.co/600x400/png',
                  fit: BoxFit.contain,
                  errorBuilder: (ctx, _, __) => const Center(
                    child: Icon(
                      Icons.broken_image,
                      color: Colors.grey,
                      size: 20,
                    ),
                  ),
                ),
              ),
            ),

            const SizedBox(width: 12),

            // Content
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      // Brand Icon
                      Container(
                        width: 16,
                        height: 16,
                        decoration: BoxDecoration(
                          color: const Color(0xFF0D1424),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: Colors.white12),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(1),
                          child: Image.network(
                            getBrandLogo(deal.platform),
                            fit: BoxFit.contain,
                            filterQuality: FilterQuality.high,
                            errorBuilder: (ctx, _, __) => const Icon(
                              Icons.shopping_bag,
                              size: 10,
                              color: AppTheme.coral,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        deal.platform,
                        style: GoogleFonts.roboto(
                          color: Colors.white70,
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),

                  // TITLE - Max Lines 4
                  Text(
                    deal.title.toUpperCase(),
                    style: GoogleFonts.roboto(
                      color: Colors.white,
                      fontSize: 13,
                      height: 1.3,
                      fontWeight: FontWeight.w500,
                    ),
                    maxLines: 4,
                    overflow: TextOverflow.ellipsis,
                  ),

                  const SizedBox(height: 8),

                  // Price
                  Text(
                    formatPrice(deal.price),
                    style: GoogleFonts.roboto(
                      color: AppTheme.coral,
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

extension StringExtension on String {
  String capitalize() {
    if (isEmpty) return this;
    return "${this[0].toUpperCase()}${substring(1).toLowerCase()}";
  }
}

class SearchScreen extends ConsumerStatefulWidget {
  final TextEditingController? sharedController;
  final ValueNotifier<String?>? searchRequests;
  
  const SearchScreen({
    super.key, 
    this.sharedController,
    this.searchRequests,
  });

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  late final TextEditingController _urlController;
  bool _isLoading = false;
  String? _error;
  Deal? _deal;
  List<Deal>? _localDeals;
  List<Deal>? _comparisonDeals;
  Timer? _debounce;

  _SearchScreenState();

  @override
  void initState() {
    super.initState();
    if (widget.sharedController != null) {
      _urlController = widget.sharedController!;
    } else {
      _urlController = TextEditingController();
    }
    _urlController.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    // Only dispose if we own the controller (not shared)
    if (widget.sharedController == null) _urlController.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String query) {
    // No Auto-Search (Debounce removed)
    setState(() {}); // Just update for suffix icon visibility
  }

  Future<void> _handleSearch() async {
    final input = _urlController.text.trim();
    if (input.isEmpty) return;

    FocusManager.instance.primaryFocus?.unfocus(); // Hide keyboard

    setState(() {
      _isLoading = true;
      _error = null;
      _localDeals = null;
      _comparisonDeals = null;
    });

    // Detect if URL or Keyword
    bool isUrl = Uri.tryParse(input)?.hasAbsolutePath ?? false;
    if (!input.toLowerCase().startsWith('http')) {
      isUrl = false;
    }

    try {
      if (isUrl) {
        await _fetchSingleDeal(input);
        if (mounted) setState(() => _isLoading = false);
      } else {
        // 1. Fetch Local Deals quickly
        try {
          final localDeals = await ref.read(dealsRepositoryProvider).searchDeals(input);
          if (mounted) {
            setState(() {
              _localDeals = localDeals;
              _isLoading = false; // Turn off main loading because we have local results
            });
          }
        } catch (e) {
          debugPrint("Local search error: $e");
        }
        
        // 2. Fetch Web Comparison
        await _fetchComparison(input);
      }
    } catch (e) {
      debugPrint('Search Error: $e');
      if (mounted) setState(() {
         _error = "Error: $e";
         _isLoading = false;
      });
    }
  }

  Future<void> _fetchSingleDeal(String url) async {
    // Use centralized AppConfig
    final uri = Uri.parse('${AppConfig.baseUrl}/preview');

    try {
      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'url': url}),
          )
          .timeout(const Duration(seconds: 30)); // Increased timeout

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);

        final newDeal = Deal(
          id: DateTime.now().toString(),
          title: data['title'] ?? 'Unknown Deal',
          price: data['price']?.toString() ?? '0',
          imageUrl: data['image'] ?? '',
          platform: (data['store'] as String? ?? 'Amazon')
              .split('.')
              .last
              .capitalize(),
          profitLink: data['url'] ?? url,
          isPremium: false,
        );

        if (mounted) {
          setState(() {
            _deal = newDeal;
          });

          // AUTO-COMPARE: Extract simplified title and search other platforms
          final smartQuery = _generateSearchQuery(newDeal.title);
          if (smartQuery.isNotEmpty) {
            debugPrint("Auto-Comparing for: $smartQuery");
            _fetchComparison(smartQuery); // Trigger comparison in background
          }
        }
      } else {
        if (mounted)
          setState(
            () =>
                _error = "Failed to fetch deal. Status: ${response.statusCode}",
          );
      }
    } on TimeoutException {
      if (mounted)
        setState(() => _error = "Connection Timed Out. Backend unreachable.");
    }
  }

  String _generateSearchQuery(String fullTitle) {
    // 1. Remove stuff in brackets () or []
    var clean = fullTitle.replaceAll(RegExp(r'\[.*?\]|\(.*?\)|\|'), '');

    // 2. Remove special chars
    clean = clean.replaceAll(RegExp(r'[^a-zA-Z0-9\s]'), ' ');

    // 3. Take first 4-5 meaningful words
    final words = clean.trim().split(RegExp(r'\s+'));
    if (words.length <= 4) return clean.trim();

    return words.take(4).join(' '); // "Apple iPhone 15 128GB" is usually enough
  }

  Future<void> _fetchComparison(String query) async {
    // Comparison Endpoint
    final uri = Uri.parse('${AppConfig.baseUrl}/compare/');

    try {
      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'query': query}),
          )
          .timeout(const Duration(seconds: 45)); // Longer timeout for multiple scrapers

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);

        if (data.isEmpty) {
          if (mounted)
            setState(() => _error = "No products found for '$query'.");
          return;
        }

        if (mounted) {
          setState(() {
            _comparisonDeals = data
                .map(
                  (item) => Deal(
                    id: DateTime.now().toString(), // Random ID
                    title: item['title'] ?? 'Unknown',
                    price: item['price']?.toString() ?? '0',
                    imageUrl: item['image'] ?? '',
                    platform: (item['store'] as String? ?? 'Shop')
                        .split('.')
                        .last
                        .capitalize(),
                    profitLink: item['url'] ?? '',
                    isPremium: false,
                  ),
                )
                .toList();
          });
        }
      } else {
        if (mounted)
          setState(
            () => _error = "Comparison failed. Status: ${response.statusCode}",
          );
      }
    } on TimeoutException {
      if (mounted) setState(() => _error = "Search timed out. Try again.");
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent, // Let gradient show through
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: RefreshIndicator(
            onRefresh: _handleSearch,
            color: AppTheme.coral,
            backgroundColor: const Color(0xFF141B2D),
            child: CustomScrollView(
              physics: const BouncingScrollPhysics(
                parent: AlwaysScrollableScrollPhysics(),
              ), // Ensure scrollable even if content is short
              slivers: [
                // 1. Top Content (Input, Single Deal)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          "Find Deal Details",
                          style: GoogleFonts.roboto(
                            color: Colors.white,
                            fontSize: 20,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 20),

                        // Input Field
                        Container(
                          decoration: BoxDecoration(
                            color: const Color(0xFF141B2D),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: Colors.white.withOpacity(0.08),
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.25),
                                blurRadius: 4,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: TextField(
                            controller: _urlController,
                            style: const TextStyle(color: Colors.white),
                            decoration: InputDecoration(
                              hintText: "Paste Product URL or Type Name...",
                              hintStyle: TextStyle(color: Colors.white38),
                              // Prefix Icon Removed or made simpler
                              prefixIcon: null,
                              prefix: const SizedBox(
                                width: 16,
                              ), // Add left padding manually since prefixIcon is gone
                              // Suffix Icons: Cancel + Search
                              suffixIcon: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  // Clear Button
                                  if (_urlController.text.isNotEmpty)
                                    IconButton(
                                      icon: const Icon(
                                        CupertinoIcons.clear_circled_solid,
                                        color: Colors.white38,
                                        size: 20,
                                      ),
                                      onPressed: () {
                                        _urlController.clear();
                                        setState(() {});
                                      },
                                    ),

                                  // Search Button (Always visible or only when text exists)
                                  Container(
                                    margin: const EdgeInsets.only(right: 8),
                                    decoration: BoxDecoration(
                                      color: _urlController.text.isEmpty
                                          ? Colors.transparent
                                          : AppTheme.coral,
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: IconButton(
                                      icon: Icon(
                                        CupertinoIcons.search,
                                        color: _urlController.text.isEmpty
                                            ? Colors.white38
                                            : Colors.white,
                                        size: 22,
                                      ),
                                      onPressed: _urlController.text.isEmpty
                                          ? null
                                          : _handleSearch,
                                    ),
                                  ),
                                ],
                              ),
                              border: InputBorder.none,
                              contentPadding: const EdgeInsets.symmetric(
                                vertical: 16,
                              ),
                            ),
                            onChanged: _onSearchChanged,
                            onSubmitted: (_) => _handleSearch(),
                          ),
                        ),

                        // const SizedBox(height: 16),
                        // Button REMOVED
                        const SizedBox(height: 24),

                        // Error Area
                        if (_error != null)
                          Container(
                            padding: const EdgeInsets.all(12),
                            margin: const EdgeInsets.only(bottom: 24),
                            decoration: BoxDecoration(
                              color: Colors.red.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              _error!,
                              style: const TextStyle(color: Colors.red),
                            ),
                          ),

                        // Case 1: Single Deal (URL)
                        if (_deal != null) ...[
                          const Text(
                            "Found Deal:",
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 12),
                          DealCard(deal: _deal!),
                          const SizedBox(height: 24),
                        ],

                        // NOTE: Comparison Header moved OUT of this Adapter
                      ],
                    ),
                  ),
                ),

                // 2. Loading State (Must be a Sliver)
                if (_isLoading)
                  const SliverFillRemaining(
                    child: Center(
                      child: CircularProgressIndicator(color: AppTheme.coral),
                    ),
                  ),

                // 3. Sticky Header (Must be a Sliver)
                if (!_isLoading &&
                    _comparisonDeals != null &&
                    _comparisonDeals!.isNotEmpty)
                  SliverPersistentHeader(
                    pinned: true,
                    delegate: _StickyHeaderDelegate(
                      child: Container(
                        decoration: BoxDecoration(
                          gradient: AppTheme
                              .lightGradient, // Use gradient to match background
                          border: Border(
                            bottom: BorderSide(color: Colors.white12),
                          ),
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 12,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              "Deals from Web",
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: AppTheme.coral.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                "${_comparisonDeals!.length} Results",
                                style: const TextStyle(
                                  color: AppTheme.coral,
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      minHeight: 50,
                      maxHeight: 50,
                    ),
                  ),

                // 5. Comparison List
                if (_comparisonDeals != null && _comparisonDeals!.isNotEmpty)
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    sliver: SliverList(
                      delegate: SliverChildBuilderDelegate((context, index) {
                        final isLast = index == _comparisonDeals!.length - 1;
                        return Padding(
                          padding: EdgeInsets.only(bottom: isLast ? 24.0 : 0),
                          child: _ComparisonDealCard(
                            deal: _comparisonDeals![index],
                          ),
                        );
                      }, childCount: _comparisonDeals!.length),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _StickyHeaderDelegate extends SliverPersistentHeaderDelegate {
  final Widget child;
  final double minHeight;
  final double maxHeight;

  _StickyHeaderDelegate({
    required this.child,
    required this.minHeight,
    required this.maxHeight,
  });

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    return SizedBox.expand(child: child);
  }

  @override
  double get maxExtent => maxHeight;

  @override
  double get minExtent => minHeight;

  @override
  bool shouldRebuild(_StickyHeaderDelegate oldDelegate) {
    return maxHeight != oldDelegate.maxHeight ||
        minHeight != oldDelegate.minHeight ||
        child != oldDelegate.child;
  }
}
