import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/auth/data/auth_service.dart';
import 'package:mobile/features/wishlist/data/wishlist_repository.dart';
import 'package:mobile/features/deals/data/deal_model.dart';

// Provider that holds the Set of wishlisted deal IDs
final wishlistProvider = StateNotifierProvider<WishlistNotifier, Set<String>>((
  ref,
) {
  return WishlistNotifier(ref);
});

class WishlistNotifier extends StateNotifier<Set<String>> {
  final Ref _ref;

  WishlistNotifier(this._ref) : super({}) {
    _loadWishlist();
  }

  Future<void> _loadWishlist() async {
    final user = _ref.read(authServiceProvider).currentUser;
    if (user == null) {
      state = {};
      return;
    }

    try {
      final ids = await _ref
          .read(wishlistRepositoryProvider)
          .getWishlistIds(user.uid);
      state = ids.toSet();
    } catch (e) {
      // Handle error cleanly
    }
  }

  Future<void> toggleWishlist(Deal deal) async {
    final user = _ref.read(authServiceProvider).currentUser;
    if (user == null) return; // Should be handled by UI (login prompt)

    final isWishlisted = state.contains(deal.id);

    // Optimistic Update
    if (isWishlisted) {
      state = {...state}..remove(deal.id);
      try {
        await _ref
            .read(wishlistRepositoryProvider)
            .removeFromWishlist(user.uid, deal.id);
      } catch (e) {
        state = {...state}..add(deal.id); // Revert
      }
    } else {
      state = {...state}..add(deal.id);
      try {
        await _ref
            .read(wishlistRepositoryProvider)
            .addToWishlist(user.uid, deal); // Pass deal object
      } catch (e) {
        state = {...state}..remove(deal.id); // Revert
      }
    }
  }

  // Refresh when user logs in/out
  void refresh() => _loadWishlist();
}
