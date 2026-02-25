import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/data/recently_viewed_provider.dart';
import 'package:mobile/features/deals/data/deals_repository.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';
import 'package:mobile/features/wishlist/presentation/wishlist_screen.dart';
import 'package:mobile/shared/widgets/app_icon_button.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  static const int _bannerStartPage = 3000;

  static const List<String> _searchKeywords = <String>[
    'shoes',
    'headphones',
    'smart TVs',
    'mobiles',
    'laptops',
    'watches',
  ];

  static const List<String> _categories = <String>[
    'All',
    'Mobiles',
    'Laptops',
    'TVs',
    'Fashion',
    'Electronics',
    'Home',
  ];

  static const List<_HomeBanner> _banners = <_HomeBanner>[
    _HomeBanner(
      title: 'Mega Drops',
      subtitle: 'Handpicked offers from trusted brands',
      cta: 'Explore Deals',
      icon: Icons.local_fire_department_rounded,
      startColor: Color(0xFF1D4ED8),
      endColor: Color(0xFF1E3A8A),
    ),
    _HomeBanner(
      title: 'Electronics Week',
      subtitle: 'Phones, gadgets, and accessories at best prices',
      cta: 'View Highlights',
      icon: Icons.devices_other_rounded,
      startColor: Color(0xFF0F766E),
      endColor: Color(0xFF134E4A),
    ),
    _HomeBanner(
      title: 'Fashion Spotlight',
      subtitle: 'Top apparel deals refreshed every day',
      cta: 'Shop Fashion',
      icon: Icons.checkroom_rounded,
      startColor: Color(0xFF7C3AED),
      endColor: Color(0xFF4C1D95),
    ),
  ];

  final PageController _bannerController = PageController(
    viewportFraction: 1.0,
    initialPage: _bannerStartPage,
  );
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocusNode = FocusNode();
  late final Timer _searchHintTimer;
  late final Timer _bannerAutoScrollTimer;
  int _searchHintIndex = 0;
  int _currentBannerPage = 0;
  String _selectedCategory = 'All';

  @override
  void initState() {
    super.initState();
    _searchController.addListener(_onSearchInputChanged);
    _searchFocusNode.addListener(_onSearchInputChanged);
    _searchHintTimer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (!mounted) return;
      setState(() {
        _searchHintIndex = (_searchHintIndex + 1) % _searchKeywords.length;
      });
    });
    _bannerAutoScrollTimer = Timer.periodic(
      const Duration(seconds: 3),
      (_) {
        if (!mounted || !_bannerController.hasClients || _banners.isEmpty) {
          return;
        }
        final currentPage =
            (_bannerController.page ?? _bannerStartPage.toDouble()).round();
        final nextPage = currentPage + 1;
        _bannerController.animateToPage(
          nextPage,
          duration: const Duration(milliseconds: 420),
          curve: Curves.easeInOutCubic,
        );
      },
    );
  }

  @override
  void dispose() {
    _searchController.removeListener(_onSearchInputChanged);
    _searchFocusNode.removeListener(_onSearchInputChanged);
    _searchHintTimer.cancel();
    _bannerAutoScrollTimer.cancel();
    _searchController.dispose();
    _searchFocusNode.dispose();
    _bannerController.dispose();
    super.dispose();
  }

  void _onSearchInputChanged() {
    if (!mounted) return;
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final recentlyViewed = ref.watch(recentlyViewedProvider);
    final dealsAsync = ref.watch(dealsStreamProvider);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: RefreshIndicator(
            color: AppTheme.coral,
            onRefresh: () => ref.read(recentlyViewedProvider.notifier).load(),
            child: CustomScrollView(
              physics: const AlwaysScrollableScrollPhysics(
                parent: BouncingScrollPhysics(),
              ),
              slivers: [
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 18, 16, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildHeader(context),
                        const SizedBox(height: 16),
                        _buildSearchPanel(),
                        const SizedBox(height: 16),
                        _buildCategoryStrip(),
                        const SizedBox(height: 20),
                        _buildBanners(),
                        const SizedBox(height: 24),
                        _buildDealsSection(dealsAsync),
                        const SizedBox(height: 24),
                        _buildRecentlyViewedSection(recentlyViewed),
                        const SizedBox(height: 120),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: AppTheme.primaryBlue.withValues(alpha: 0.16),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: AppTheme.primaryBlue.withValues(alpha: 0.38),
              width: 1.3,
            ),
          ),
          child: const Icon(
            Icons.local_offer_rounded,
            color: AppTheme.primaryBlue,
            size: 25,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'DropDeals',
                style: GoogleFonts.roboto(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.4,
                ),
              ),
              Text(
                'Premium savings curated daily',
                style: GoogleFonts.roboto(
                  color: const Color(0xFFB6C3DD),
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
        AppIconButton.tonal(
          icon: Icons.notifications_outlined,
          tooltip: 'Notifications',
          onPressed: () {},
        ),
        const SizedBox(width: 8),
        AppIconButton.tonal(
          icon: Icons.favorite_border_rounded,
          tooltip: 'Wishlist',
          onPressed: () => Navigator.push(
            context,
            PageRouteBuilder(
              pageBuilder: (_, __, ___) => const WishlistScreen(),
              transitionsBuilder: (_, animation, __, child) =>
                  FadeTransition(opacity: animation, child: child),
              transitionDuration: const Duration(milliseconds: 220),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSearchPanel() {
    final currentKeyword = _searchKeywords[_searchHintIndex];
    final showHint = _searchController.text.trim().isEmpty;

    return SizedBox(
      height: 46,
      child: Stack(
        alignment: Alignment.centerLeft,
        children: [
          TextField(
            controller: _searchController,
            focusNode: _searchFocusNode,
            style: GoogleFonts.roboto(
              color: Colors.white,
              fontSize: 14,
              fontWeight: FontWeight.w500,
            ),
            cursorColor: AppTheme.primaryBlue,
            decoration: InputDecoration(
              filled: true,
              fillColor: const Color(0xFF0D1424),
              hintText: '',
              prefixIcon: const Icon(
                Icons.search_rounded,
                color: Color(0xFF8E9AB3),
                size: 20,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(
                  color: Color(0xFF2A3B5C),
                  width: 1.0,
                ),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(
                  color: Color(0xFF2A3B5C),
                  width: 1.0,
                ),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(
                  color: AppTheme.primaryBlue,
                  width: 1.2,
                ),
              ),
              contentPadding: const EdgeInsets.symmetric(vertical: 11),
            ),
          ),
          if (showHint)
            Positioned(
              left: 48,
              child: IgnorePointer(
                child: RichText(
                  text: TextSpan(
                    children: [
                      TextSpan(
                        text: 'Search for ',
                        style: GoogleFonts.roboto(
                          color: const Color(0xFF8E9AB3),
                          fontSize: 13,
                          fontWeight: FontWeight.w400,
                        ),
                      ),
                      TextSpan(
                        text: currentKeyword,
                        style: GoogleFonts.roboto(
                          color: const Color(0xFFFFB84D),
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildCategoryStrip() {
    return SizedBox(
      height: 38,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: _categories.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (context, index) {
          final label = _categories[index];
          final bool isSelected = label == _selectedCategory;
          return GestureDetector(
            onTap: () {
              setState(() {
                _selectedCategory = label;
              });
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: isSelected ? Colors.white : const Color(0xFF141B2D),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(
                  color: isSelected
                      ? Colors.white
                      : Colors.white.withValues(alpha: 0.15),
                ),
              ),
              child: Text(
                label,
                style: GoogleFonts.roboto(
                  color: isSelected ? AppTheme.primaryBlue : Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildDealsSection(AsyncValue<List<Deal>> dealsAsync) {
    return dealsAsync.when(
      loading: () => const Center(
        child: CircularProgressIndicator(color: AppTheme.coral),
      ),
      error: (error, _) => Padding(
        padding: const EdgeInsets.only(top: 8.0),
        child: Text(
          'Could not load deals. Pull to refresh.',
          style: GoogleFonts.roboto(
            color: const Color(0xFFA7B5D0),
            fontSize: 13,
          ),
        ),
      ),
      data: (deals) {
        if (deals.isEmpty) {
          return Text(
            'No deals yet. Check back soon!',
            style: GoogleFonts.roboto(
              color: const Color(0xFFA7B5D0),
              fontSize: 13,
            ),
          );
        }

        final filtered = deals.where((deal) {
          if (_selectedCategory == 'All') return true;
          final text = deal.title.toLowerCase();
          switch (_selectedCategory) {
            case 'Mobiles':
              return RegExp(r'(iphone|smart ?phone|android|galaxy|redmi|realme|oneplus|pixel|5g)')
                  .hasMatch(text);
            case 'Laptops':
              return RegExp(r'(laptop|macbook|notebook|ideapad|vivobook|inspiron)')
                  .hasMatch(text);
            case 'TVs':
              return RegExp(r'(smart ?tv|oled|qled|led tv|4k tv|television)')
                  .hasMatch(text);
            case 'Fashion':
              return RegExp(r'(tshirt|t-shirt|shirt|jeans|dress|saree|kurta|hoodie|sneaker)')
                  .hasMatch(text);
            case 'Electronics':
              return RegExp(r'(headphone|earbud|camera|watch|speaker|router|monitor|tablet)')
                  .hasMatch(text);
            case 'Home':
              return RegExp(r'(mixer|grinder|fridge|refrigerator|ac|sofa|mattress|bed)')
                  .hasMatch(text);
            default:
              return true;
          }
        }).toList();

        if (filtered.isEmpty) {
          return Text(
            'No $_selectedCategory deals right now.',
            style: GoogleFonts.roboto(
              color: const Color(0xFFA7B5D0),
              fontSize: 13,
            ),
          );
        }

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Trending $_selectedCategory Deals',
              style: GoogleFonts.roboto(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            ListView.builder(
              itemCount: filtered.length,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemBuilder: (context, index) {
                return DealCard(deal: filtered[index]);
              },
            ),
          ],
        );
      },
    );
  }

  Widget _buildBanners() {
    return RepaintBoundary(
      child: Column(
        children: [
          SizedBox(
            height: 164,
            child: PageView.builder(
              controller: _bannerController,
              onPageChanged: (index) =>
                  setState(() => _currentBannerPage = index % _banners.length),
              itemBuilder: (context, index) {
                final banner = _banners[index % _banners.length];
                return Container(
                  margin: EdgeInsets.zero,
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [banner.startColor, banner.endColor],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(22),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.12),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: banner.endColor.withValues(alpha: 0.45),
                        blurRadius: 18,
                        offset: const Offset(0, 10),
                      ),
                    ],
                  ),
                  child: Stack(
                    children: [
                      Positioned(
                        right: -10,
                        top: -8,
                        child: Icon(
                          banner.icon,
                          color: Colors.white.withValues(alpha: 0.18),
                          size: 88,
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            banner.title,
                            style: GoogleFonts.roboto(
                              color: Colors.white,
                              fontSize: 24,
                              fontWeight: FontWeight.w800,
                              height: 1.1,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            banner.subtitle,
                            style: GoogleFonts.roboto(
                              color: Colors.white.withValues(alpha: 0.9),
                              fontSize: 13,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const SizedBox(height: 14),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(22),
                            ),
                            child: Text(
                              banner.cta,
                              style: GoogleFonts.roboto(
                                color: banner.endColor,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(_banners.length, (index) {
              final isActive = _currentBannerPage == index;
              return AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutCubic,
                width: isActive ? 24 : 7,
                height: 7,
                margin: const EdgeInsets.symmetric(horizontal: 3),
                decoration: BoxDecoration(
                  color: isActive ? AppTheme.primaryBlue : Colors.white24,
                  borderRadius: BorderRadius.circular(6),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildRecentlyViewedSection(List<Deal> recentlyViewed) {
    final topDeals = recentlyViewed.take(10).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Recently Viewed',
          style: GoogleFonts.roboto(
            color: Colors.white,
            fontSize: 17,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        if (topDeals.isEmpty)
          Text(
            'No recent deals yet.',
            style: GoogleFonts.roboto(
              color: const Color(0xFFA7B5D0),
              fontSize: 13,
              fontWeight: FontWeight.w500,
            ),
          )
        else
          SizedBox(
            height: 158,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: topDeals.length,
              separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (context, index) => SizedBox(
                width: 112,
                child: _buildRecentItem(topDeals[index]),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildRecentItem(Deal deal) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 112,
          height: 112,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Image.network(
              deal.imageUrl.isNotEmpty
                  ? deal.imageUrl
                  : 'https://placehold.co/600x400/png',
              fit: BoxFit.cover,
              filterQuality: FilterQuality.low,
              errorBuilder: (_, __, ___) =>
                  const Icon(Icons.broken_image_rounded, color: Colors.grey),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          deal.title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.roboto(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w500,
            height: 1.25,
          ),
        ),
      ],
    );
  }
}

class _HomeBanner {
  final String title;
  final String subtitle;
  final String cta;
  final IconData icon;
  final Color startColor;
  final Color endColor;

  const _HomeBanner({
    required this.title,
    required this.subtitle,
    required this.cta,
    required this.icon,
    required this.startColor,
    required this.endColor,
  });
}
