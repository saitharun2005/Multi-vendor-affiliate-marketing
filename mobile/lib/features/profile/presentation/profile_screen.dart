import 'package:flutter/material.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';
import 'package:mobile/features/wishlist/data/wishlist_repository.dart';
import 'package:mobile/features/deals/data/deal_model.dart'; // Added Import
import 'package:mobile/shared/widgets/app_icon_button.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = AuthService().currentUser;

    if (user == null) {
      // Should ideally be handled by navigation, but safe fallback
      return const Center(
        child: Text("Not Logged In", style: TextStyle(color: Colors.white)),
      );
    }

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: Column(
            children: [
              AppBar(
                title: const Text("Profile"),
                backgroundColor: Colors.transparent,
                elevation: 0,
                actions: [
                  AppIconButton(
                    icon: Icons.logout_rounded,
                    iconColor: Colors.redAccent,
                    tooltip: 'Logout',
                    onPressed: () async {
                      await AuthService().signOut();
                    },
                  ),
                  const SizedBox(width: 8),
                ],
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      // Profile Header Row
                      Row(
                        children: [
                          // Profile Image (Rounded Square)
                          Container(
                            width: 80,
                            height: 80,
                            decoration: BoxDecoration(
                              color: const Color(0xFF141B2D),
                              borderRadius: BorderRadius.circular(
                                20,
                              ), // Rounded Square
                              border: Border.all(
                                color: AppTheme.coral.withValues(alpha: 0.3),
                                width: 2,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.05),
                                  blurRadius: 10,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(18),
                              child: user.photoURL != null
                                  ? Image.network(
                                      user.photoURL!,
                                      fit: BoxFit.cover,
                                    )
                                  : Center(
                                      child: Text(
                                        user.displayName
                                                ?.substring(0, 1)
                                                .toUpperCase() ??
                                            "U",
                                        style: AppTheme.gilroy(
                                          fontSize: 32,
                                          color: AppTheme.coral,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                            ),
                          ),

                          const SizedBox(width: 20),

                          // User Details (Right Side)
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  user.displayName ?? "User",
                                  style: AppTheme.gilroy(
                                    color: Colors.white,
                                    fontSize: 22,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  user.email ?? "No Email",
                                  style: AppTheme.gilroy(
                                    color: Colors.white70,
                                    fontSize: 13,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 8),
                                // Optional: Edit Profile Badge
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: AppTheme.coral.withValues(
                                      alpha: 0.1,
                                    ),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                      color: AppTheme.coral.withValues(
                                        alpha: 0.3,
                                      ),
                                    ),
                                  ),
                                  child: Text(
                                    "Free Plan",
                                    style: AppTheme.gilroy(
                                      color: AppTheme.coral,
                                      fontSize: 10,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 32),

                      // Section
                      _buildSectionHeader("Account"),

                      // Wishlist Section (Collapsible Horizontal List)
                      ExpansionTile(
                        initiallyExpanded: false,
                        tilePadding: EdgeInsets.zero,
                        childrenPadding: const EdgeInsets.only(bottom: 16),
                        leading: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: const Color(0xFF141B2D),
                            borderRadius: BorderRadius.circular(8),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.05),
                                blurRadius: 4,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: const Icon(
                            Icons.favorite,
                            color: Colors.redAccent,
                            size: 20,
                          ),
                        ),
                        title: Text(
                          "My Wishlist",
                          style: AppTheme.gilroy(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        iconColor: Colors.white70,
                        collapsedIconColor: Colors.white54,
                        children: [
                          SizedBox(
                            height: 260,
                            child: FutureBuilder<List<Deal>>(
                              future: ref
                                  .read(wishlistRepositoryProvider)
                                  .getWishlistedDeals(user.uid),
                              builder: (context, snapshot) {
                                if (snapshot.connectionState ==
                                    ConnectionState.waiting) {
                                  return const Center(
                                    child: CircularProgressIndicator(),
                                  );
                                }
                                if (snapshot.hasError ||
                                    !snapshot.hasData ||
                                    snapshot.data!.isEmpty) {
                                  return Container(
                                    height: 100,
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: Colors.white.withValues(
                                        alpha: 0.04,
                                      ),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Text(
                                      "No saved items yet.",
                                      style: AppTheme.gilroy(
                                        color: Colors.white54,
                                      ),
                                    ),
                                  );
                                }

                                return ListView.builder(
                                  scrollDirection: Axis.horizontal,
                                  itemCount: snapshot.data!.length,
                                  itemBuilder: (context, index) {
                                    return Container(
                                      width:
                                          170, // Slightly narrower to match typical grid column width
                                      margin: const EdgeInsets.only(right: 12),
                                      child: DealCard(
                                        deal: snapshot.data![index],
                                        isGrid: true,
                                      ),
                                    );
                                  },
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                      _buildListTile(
                        icon: Icons.history,
                        title: "Recent Views",
                        subtitle: "Check what you skipped",
                        onTap: () {},
                      ),
                      _buildListTile(
                        icon: Icons.notifications,
                        title: "Notifications",
                        subtitle: "Price alerts & offers",
                        onTap: () {},
                      ),

                      const SizedBox(height: 24),
                      _buildSectionHeader("Settings"),
                      _buildListTile(
                        icon: Icons.settings,
                        title: "Preferences",
                        onTap: () {},
                      ),
                      _buildListTile(
                        icon: Icons.help_outline,
                        title: "Help & Support",
                        onTap: () {},
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Text(
          title,
          style: AppTheme.gilroy(
            color: AppTheme.coral,
            fontSize: 14,
            fontWeight: FontWeight.bold,
            letterSpacing: 1.0,
          ),
        ),
      ),
    );
  }

  Widget _buildListTile({
    required IconData icon,
    required String title,
    String? subtitle,
    required VoidCallback onTap,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF141B2D),
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
        border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
      ),
      child: ListTile(
        leading: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: Colors.white70, size: 20),
        ),
        title: Text(
          title,
          style: AppTheme.gilroy(color: Colors.white, fontSize: 16),
        ),
        subtitle: subtitle != null
            ? Text(
                subtitle,
                style: AppTheme.gilroy(color: Colors.white60, fontSize: 12),
              )
            : null,
        trailing: const Icon(
          Icons.arrow_forward_ios,
          color: Colors.white38,
          size: 16,
        ),
        onTap: onTap,
      ),
    );
  }
}
