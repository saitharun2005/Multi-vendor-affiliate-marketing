import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/deals/data/deals_repository.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';
import 'package:shimmer/shimmer.dart';

class BrandsScreen extends ConsumerStatefulWidget {
  const BrandsScreen({super.key});

  @override
  ConsumerState<BrandsScreen> createState() => _BrandsScreenState();
}

class _BrandsScreenState extends ConsumerState<BrandsScreen> {
  static const Color _headerBg = Color(0xFF0F1628);
  static const Color _brandStripBg = Color(0xFF0F1628);
  static const Color _brandLabelColor = Color(0xFFE2E8F0);
  String _selectedBrand = "All";

  final List<Map<String, String>> _brands = [
    {"name": "All", "logo": "", "filter": ""},
    {
      "name": "Amazon",
      "logo": "https://www.google.com/s2/favicons?domain=amazon.in&sz=128",
      "filter": "amazon",
    },
    {
      "name": "Flipkart",
      "logo": "https://www.google.com/s2/favicons?domain=flipkart.com&sz=128",
      "filter": "flipkart",
    },
    {
      "name": "Myntra",
      "logo": "https://www.google.com/s2/favicons?domain=myntra.com&sz=128",
      "filter": "myntra",
    },
    {
      "name": "Ajio",
      "logo": "https://www.google.com/s2/favicons?domain=ajio.com&sz=128",
      "filter": "ajio",
    },
    {
      "name": "Meesho",
      "logo": "https://www.google.com/s2/favicons?domain=meesho.com&sz=256",
      "filter": "meesho",
    },
    {
      "name": "JioMart",
      "logo": "https://www.google.com/s2/favicons?domain=jiomart.com&sz=128",
      "filter": "jiomart",
    },
    {
      "name": "Croma",
      "logo": "https://www.google.com/s2/favicons?domain=croma.com&sz=128",
      "filter": "croma",
    },
    {
      "name": "Reliance Digital",
      "logo":
          "https://www.google.com/s2/favicons?domain=reliancedigital.in&sz=256",
      "filter": "reliancedigital",
    },
    {
      "name": "TataCliq",
      "logo": "https://www.google.com/s2/favicons?domain=tatacliq.com&sz=128",
      "filter": "tatacliq",
    },
    {
      "name": "Nykaa",
      "logo": "https://www.google.com/s2/favicons?domain=nykaa.com&sz=128",
      "filter": "nykaa",
    },
  ];

  @override
  Widget build(BuildContext context) {
    final dealsAsync = ref.watch(dealsStreamProvider);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: Column(
          children: [
            Material(
              color: _headerBg,
              child: SafeArea(
                bottom: false,
                child: Container(
                  width: double.infinity,
                  height: 56,
                  alignment: Alignment.centerLeft,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text(
                    "Brands",
                    style: GoogleFonts.roboto(
                      color: Colors.white,
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ),
            // Brand Selector
            Container(
              color: _brandStripBg,
              child: SizedBox(
                height: 110,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  itemCount: _brands.length,
                  itemBuilder: (context, index) {
                    final brand = _brands[index];
                    final isSelected = _selectedBrand == brand["name"];

                    return GestureDetector(
                      onTap: () =>
                          setState(() => _selectedBrand = brand["name"]!),
                      child: Container(
                        margin: const EdgeInsets.only(right: 16),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 56, // Slightly larger touch area
                              height: 56,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: isSelected
                                      ? AppTheme.coral
                                      : const Color(0xFFCBD5E1),
                                  width: 2,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.3),
                                    blurRadius: 4,
                                    offset: const Offset(0, 2),
                                  ),
                                ],
                              ),
                              child: brand["name"] == "All"
                                  ? Icon(
                                      Icons.grid_view_rounded,
                                      color: isSelected
                                          ? AppTheme.coral
                                          : const Color(0xFF3B4A63),
                                      size: 24,
                                    )
                                  : Image.network(
                                      brand["logo"]!,
                                      fit: BoxFit.contain,
                                      filterQuality: FilterQuality.high,
                                      errorBuilder: (ctx, _, __) => const Icon(
                                        Icons.error,
                                        color: Colors.grey,
                                      ),
                                    ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              brand["name"]!,
                              style: GoogleFonts.roboto(
                                color: isSelected
                                    ? AppTheme.coral
                                    : _brandLabelColor,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),

            const SizedBox(height: 4), // Reduced spacing
            // Content
            Expanded(
              child: dealsAsync.when(
                data: (deals) {
                  // Filter Deals
                  final selectedBrand = _brands.firstWhere(
                    (b) => b["name"] == _selectedBrand,
                    orElse: () => _brands.first,
                  );
                  final selectedFilter = selectedBrand["filter"] ?? "";

                  final filteredDeals = selectedFilter.isEmpty
                      ? deals
                      : deals.where((d) {
                          final platform = d.platform.toLowerCase();
                          if (selectedFilter == "reliancedigital") {
                            return platform.contains("reliancedigital") ||
                                platform.contains("reliance");
                          }
                          if (selectedFilter == "tatacliq") {
                            return platform.contains("tatacliq") ||
                                platform.contains("tata cliq");
                          }
                          return platform.contains(selectedFilter);
                        }).toList();

                  if (filteredDeals.isEmpty) {
                    return Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.shopping_bag_outlined,
                            size: 60,
                            color: Colors.white24,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            "No deals found for $_selectedBrand",
                            style: GoogleFonts.roboto(
                              color: Colors.white38,
                              fontSize: 16,
                            ),
                          ),
                        ],
                      ),
                    );
                  }

                  return GridView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          crossAxisSpacing: 12,
                          mainAxisSpacing: 12,
                          childAspectRatio:
                              0.70, // Adjust aspect ratio for card
                        ),
                    itemCount: filteredDeals.length,
                    itemBuilder: (context, index) {
                      return DealCard(deal: filteredDeals[index], isGrid: true);
                    },
                  );
                },
                loading: () => _buildShimmerLoading(),
                error: (err, stack) => Center(
                  child: Text(
                    "Error: $err",
                    style: const TextStyle(color: Colors.red),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildShimmerLoading() {
    return GridView.builder(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.70,
      ),
      itemCount: 6,
      itemBuilder: (context, index) => Shimmer.fromColors(
        baseColor: Colors.white.withOpacity(0.08),
        highlightColor: Colors.white.withOpacity(0.15),
        child: Container(
          decoration: BoxDecoration(
            color: const Color(0xFF141B2D),
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
    );
  }
}
