import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:flutter/foundation.dart';

import 'package:mobile/features/deals/data/deal_model.dart';

final wishlistRepositoryProvider = Provider((ref) => WishlistRepository(Supabase.instance.client));

class WishlistRepository {
  final SupabaseClient _supabase;

  WishlistRepository(this._supabase);

  // Get user's wishlist IDs
  Future<List<String>> getWishlistIds(String userId) async {
    try {
      final List<dynamic> response = await _supabase
          .from('wishlist')
          .select('deal_id') // Assuming table has 'deal_id' column
          .eq('user_id', userId);
      
      return response.map((e) => e['deal_id'] as String).toList();
    } catch (e) {
      debugPrint("Error fetching wishlist: $e");
      return [];
    }
  }

  // Add to wishlist
  Future<void> addToWishlist(String userId, Deal deal) async {
    // 1. Ensure deal exists in 'deals' table
    try {
      await _supabase.from('deals').upsert(deal.toMap());
    } catch (e) {
      debugPrint("Error upserting deal: $e");
      // Continue anyway, might already exist or minor error
    }

    // 2. Add to wishlist
    await _supabase.from('wishlist').upsert({
      'user_id': userId,
      'deal_id': deal.id,
      'created_at': DateTime.now().toIso8601String(),
    });
    debugPrint("Added to wishlist: ${deal.id}");
  }

  // Remove from wishlist
  Future<void> removeFromWishlist(String userId, String dealId) async {
    await _supabase.from('wishlist').delete().match({
      'user_id': userId,
      'deal_id': dealId,
    });
    debugPrint("Removed from wishlist: $dealId");
  }


  // Get full deals from wishlist
  Future<List<Deal>> getWishlistedDeals(String userId) async {
    try {
      // 1. Get IDs
      final List<String> ids = await getWishlistIds(userId);
      if (ids.isEmpty) return [];

      // 2. Fetch Deals
      final response = await _supabase
          .from('deals')
          .select()
          .filter('id', 'in', ids); // Use filter for 'in'
      
      return (response as List).map((e) => Deal.fromMap(e)).toList();
    } catch (e) {
      return [];
    }
  }
}
