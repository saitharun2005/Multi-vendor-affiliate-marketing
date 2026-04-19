import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/data/recently_viewed_provider.dart';
import 'package:mobile/core/theme/app_theme.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/wishlist/presentation/wishlist_provider.dart';
import 'package:mobile/features/auth/data/auth_service.dart';

class DealCard extends ConsumerWidget {
  final Deal deal;
  final bool isGrid;
  const DealCard({super.key, required this.deal, this.isGrid = false});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return GestureDetector(
      onTap: () {
        ref.read(recentlyViewedProvider.notifier).addDeal(deal);
        _showDealDetailsSheet(context);
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF141B2D), // dark card surface
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.3),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
          border: Border.all(color: Colors.white.withOpacity(0.06)),
        ),
        child: isGrid
            // VERTICAL LAYOUT (Grid)
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Image
                  Expanded(
                    child: Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0D1424), // dark image bg
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          deal.imageUrl.isNotEmpty
                              ? deal.imageUrl
                              : 'https://placehold.co/600x400/png',
                          fit: BoxFit.contain,
                          errorBuilder: (ctx, _, __) => const Center(
                            child: Icon(Icons.broken_image, color: Colors.grey),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  // Content
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Brand + Price Row
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          // Brand Logo (Small)
                          Container(
                            width: 20,
                            height: 20,
                            padding: const EdgeInsets.all(2),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(4),
                              border: Border.all(color: Colors.black12),
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(2),
                              child: Image.network(
                                _getBrandLogo(deal.platform),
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

                          // Price
                          Text(
                            _formatPrice(deal.price),
                            style: GoogleFonts.roboto(
                              color: AppTheme.coral,
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                      if (deal.channelName != null) ...[
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            const Icon(Icons.campaign_rounded, size: 12, color: AppTheme.coral),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                deal.channelName!,
                                style: GoogleFonts.roboto(
                                  color: AppTheme.coral,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 8),
                      // Title
                      Text(
                        deal.title.toUpperCase(),
                        style: GoogleFonts.roboto(
                          color: Colors.white,
                          fontSize: 13,
                          height: 1.3,
                          fontWeight: FontWeight.w500,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ],
              )
            // HORIZONTAL LAYOUT (List) - Existing Code
            : Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 1. LEFT IMAGE (White Square Card)
                  Container(
                    width: 100,
                    height: 100,
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0D1424), // dark image bg
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        deal.imageUrl.isNotEmpty
                            ? deal.imageUrl
                            : 'https://placehold.co/600x400/png',
                        fit: BoxFit.contain, // Show full image
                        errorBuilder: (ctx, _, __) => const Center(
                          child: Icon(Icons.broken_image, color: Colors.grey),
                        ), // Added Error Builder
                      ),
                    ),
                  ),

                  const SizedBox(width: 12),

                  // 2. RIGHT CONTENT
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Top Row: Brand + Actions
                        Row(
                          children: [
                            // Brand Logo (Real Icons)
                            Container(
                              width: 24,
                              height: 24,
                              padding: const EdgeInsets.all(2),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: Colors.black12),
                              ),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: Image.network(
                                  _getBrandLogo(deal.platform),
                                  fit: BoxFit.contain,
                                  filterQuality: FilterQuality.high,
                                  errorBuilder: (ctx, _, __) => const Icon(
                                    Icons.shopping_bag,
                                    size: 12,
                                    color: AppTheme.coral,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            // Brand Name
                            Expanded(
                              child: Text(
                                deal.platform,
                                style: GoogleFonts.roboto(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                ),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),

                        if (deal.channelName != null) ...[
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              const Icon(Icons.campaign_rounded, size: 14, color: AppTheme.coral),
                              const SizedBox(width: 4),
                              Expanded(
                                child: Text(
                                  deal.channelName!,
                                  style: GoogleFonts.roboto(
                                    color: AppTheme.coral,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ],

                        const SizedBox(height: 12),

                        // Title
                        Text(
                          deal.title.toUpperCase(),
                          style: GoogleFonts.roboto(
                            color: Colors.white,
                            fontSize: 14,
                            height: 1.2,
                            fontWeight: FontWeight.w500,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),

                        const SizedBox(height: 12),

                        // Price
                        Text(
                          _formatPrice(deal.price),
                          style: GoogleFonts.roboto(
                            color: AppTheme.coral,
                            fontSize: 20,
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

  String _addedByText() {
    if (deal.username != null && deal.username!.trim().isNotEmpty) {
      return deal.username!;
    }
    if (deal.postedBy != null && deal.postedBy!.trim().isNotEmpty) {
      return deal.postedBy!;
    }
    return 'Community';
  }

  String _postedDaysText() {
    if (deal.createdAt == null) {
      return 'Posted recently';
    }

    final days = DateTime.now().difference(deal.createdAt!).inDays;
    if (days <= 0) {
      return 'Posted today';
    }
    return 'Posted $days day${days == 1 ? '' : 's'} ago';
  }

  void _showDealDetailsSheet(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return Consumer(
          builder: (context, ref, _) {
            final wishlist = ref.watch(wishlistProvider);
            final isWishlisted = wishlist.contains(deal.id);

            return Container(
              decoration: BoxDecoration(
                color: const Color(0xFF141B2D),
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(24),
                ),
                border: Border.all(color: Colors.white12),
              ),
              child: SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(18, 11, 18, 18),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 48,
                          height: 5,
                          decoration: BoxDecoration(
                            color: Colors.white24,
                            borderRadius: BorderRadius.circular(9),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 106,
                            height: 106,
                            padding: const EdgeInsets.all(9),
                            decoration: BoxDecoration(
                              color: const Color(0xFF0D1424),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.white12),
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Image.network(
                                deal.imageUrl.isNotEmpty
                                    ? deal.imageUrl
                                    : 'https://placehold.co/600x400/png',
                                fit: BoxFit.contain,
                                errorBuilder: (ctx, _, __) => const Icon(
                                  Icons.broken_image,
                                  color: Colors.grey,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 13),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      width: 24,
                                      height: 24,
                                      padding: const EdgeInsets.all(2),
                                      decoration: BoxDecoration(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: Colors.black12,
                                        ),
                                      ),
                                      child: ClipRRect(
                                        borderRadius: BorderRadius.circular(4),
                                        child: Image.network(
                                          _getBrandLogo(deal.platform),
                                          fit: BoxFit.contain,
                                          filterQuality: FilterQuality.high,
                                          errorBuilder: (ctx, _, __) =>
                                              const Icon(
                                                Icons.shopping_bag,
                                                size: 10,
                                                color: AppTheme.coral,
                                              ),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 9),
                                    Expanded(
                                      child: Text(
                                        'Brand: ${deal.platform}',
                                        style: GoogleFonts.roboto(
                                          color: Colors.white70,
                                          fontSize: 13,
                                          fontWeight: FontWeight.w600,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 9),
                                Text(
                                  deal.title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.roboto(
                                    color: Colors.white,
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    height: 1.25,
                                  ),
                                ),
                                const SizedBox(height: 9),
                                Text(
                                  _formatPrice(deal.price),
                                  style: GoogleFonts.roboto(
                                    color: AppTheme.coral,
                                    fontSize: 24,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          const Icon(
                            Icons.person_outline_rounded,
                            color: Colors.white54,
                            size: 20,
                          ),
                          const SizedBox(width: 9),
                          Expanded(
                            child: Text(
                              'Added by: ${_addedByText()}',
                              style: GoogleFonts.roboto(
                                color: Colors.white70,
                                fontSize: 14,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 9),
                      Row(
                        children: [
                          const Icon(
                            Icons.schedule_rounded,
                            color: Colors.white54,
                            size: 20,
                          ),
                          const SizedBox(width: 9),
                          Expanded(
                            child: Text(
                              _postedDaysText(),
                              style: GoogleFonts.roboto(
                                color: Colors.white70,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () {
                                Clipboard.setData(
                                  ClipboardData(text: deal.profitLink),
                                );
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Link Copied!'),
                                    duration: Duration(milliseconds: 700),
                                  ),
                                );
                              },
                              icon: const Icon(Icons.copy_rounded, size: 20),
                              label: const Text('Copy'),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: Colors.white70,
                                side: const BorderSide(color: Colors.white24),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 14,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 11),
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () {
                                final user = ref
                                    .read(authServiceProvider)
                                    .currentUser;
                                if (user == null) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                      content: Text(
                                        "Please login to save deals!",
                                      ),
                                    ),
                                  );
                                  return;
                                }
                                ref
                                    .read(wishlistProvider.notifier)
                                    .toggleWishlist(deal);
                              },
                              icon: Icon(
                                isWishlisted
                                    ? Icons.favorite
                                    : Icons.favorite_border,
                                size: 20,
                                color: isWishlisted
                                    ? Colors.redAccent
                                    : Colors.white70,
                              ),
                              label: Text(
                                isWishlisted ? 'Wishlisted' : 'Wishlist',
                              ),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: Colors.white70,
                                side: BorderSide(
                                  color: isWishlisted
                                      ? Colors.redAccent.withOpacity(0.5)
                                      : Colors.white24,
                                ),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 14,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 11),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton.icon(
                          onPressed: () {
                            Navigator.of(sheetContext).pop();
                            launchUrl(
                              Uri.parse(deal.profitLink),
                              mode: LaunchMode.externalApplication,
                            );
                          },
                          icon: const Icon(Icons.open_in_new_rounded, size: 20),
                          label: const Text('Open Deal'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.primaryBlue,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }

  String _formatPrice(String rawPrice) {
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

  String _favicon(String domain) {
    return 'https://www.google.com/s2/favicons?domain=$domain&sz=128';
  }

  String _getBrandLogo(String platform) {
    final p = platform.toLowerCase();
    if (p.contains('amazon')) return _favicon('amazon.in');
    if (p.contains('flipkart')) return _favicon('flipkart.com');
    if (p.contains('myntra')) return _favicon('myntra.com');
    if (p.contains('ajio')) return _favicon('ajio.com');
    if (p.contains('meesho')) return _favicon('meesho.com');
    if (p.contains('jiomart')) return _favicon('jiomart.com');
    if (p.contains('croma')) return _favicon('croma.com');
    if (p.contains('reliance') || p.contains('reliancedigital')) {
      return _favicon('reliancedigital.in');
    }
    if (p.contains('tatacliq') || p.contains('tata cliq')) {
      return _favicon('tatacliq.com');
    }
    if (p.contains('nykaa')) return _favicon('nykaa.com');
    return 'https://cdn-icons-png.flaticon.com/512/3081/3081559.png';
  }
}

class SquareAction extends StatelessWidget {
  final IconData icon;
  final Color color;
  final VoidCallback onTap;
  const SquareAction({
    super.key,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        onTap();
      },
      child: Container(
        width: 28,
        height: 28,
        decoration: BoxDecoration(
          color: color == Colors.white54
              ? Colors.white.withOpacity(0.1)
              : color.withOpacity(0.18),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: color.withOpacity(0.35), width: 1),
        ),
        child: Icon(icon, size: 15, color: color),
      ),
    );
  }
}
