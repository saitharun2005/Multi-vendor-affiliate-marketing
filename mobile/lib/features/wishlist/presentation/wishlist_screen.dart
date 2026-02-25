import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';
import 'package:mobile/features/wishlist/data/wishlist_repository.dart';
import 'package:mobile/shared/widgets/app_icon_button.dart';

class WishlistScreen extends ConsumerWidget {
  const WishlistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = AuthService().currentUser;

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: Column(
          children: [
            AppBar(
              title: const Text("My Wishlist"),
              backgroundColor: Colors.transparent,
              elevation: 0,
              centerTitle: false,
              leadingWidth: 56,
              titleSpacing: 8,
              leading: Align(
                alignment: Alignment.center,
                child: AppIconButton.tonal(
                  icon: Icons.arrow_back_rounded,
                  tooltip: 'Back',
                  buttonSize: 42,
                  onPressed: () => Navigator.pop(context),
                ),
              ),
            ),
            Expanded(
              child: user == null
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(
                            Icons.favorite_border,
                            size: 64,
                            color: Colors.white24,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            "Please login to view your wishlist",
                            style: GoogleFonts.roboto(
                              color: Colors.white70,
                              fontSize: 16,
                            ),
                          ),
                        ],
                      ),
                    )
                  : FutureBuilder<List<Deal>>(
                      future: ref
                          .read(wishlistRepositoryProvider)
                          .getWishlistedDeals(user.uid),
                      builder: (context, snapshot) {
                        if (snapshot.connectionState ==
                            ConnectionState.waiting) {
                          return const Center(
                            child: CircularProgressIndicator(
                              color: AppTheme.coral,
                            ),
                          );
                        }

                        if (snapshot.hasError) {
                          return Center(
                            child: Text(
                              "Error loading wishlist",
                              style: GoogleFonts.roboto(
                                color: Colors.redAccent,
                              ),
                            ),
                          );
                        }

                        final deals = snapshot.data ?? [];

                        if (deals.isEmpty) {
                          return Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(
                                  Icons.favorite_outline,
                                  size: 64,
                                  color: Colors.white24,
                                ),
                                const SizedBox(height: 16),
                                Text(
                                  "Your wishlist is empty",
                                  style: GoogleFonts.roboto(
                                    color: Colors.white70,
                                    fontSize: 18,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  "Save items you love to see them here",
                                  style: GoogleFonts.roboto(
                                    color: Colors.white54,
                                    fontSize: 14,
                                  ),
                                ),
                              ],
                            ),
                          );
                        }

                        return GridView.builder(
                          padding: const EdgeInsets.all(16),
                          gridDelegate:
                              const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 2,
                                childAspectRatio: 0.65, // Adjusted for DealCard
                                crossAxisSpacing: 16,
                                mainAxisSpacing: 16,
                              ),
                          itemCount: deals.length,
                          itemBuilder: (context, index) {
                            return DealCard(deal: deals[index], isGrid: true);
                          },
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
