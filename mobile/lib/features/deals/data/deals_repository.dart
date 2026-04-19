import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'deal_model.dart';

final dealsRepositoryProvider = Provider(
  (ref) => DealsRepository(Supabase.instance.client),
);

final dealsStreamProvider = StreamProvider<List<Deal>>((ref) {
  return ref.watch(dealsRepositoryProvider).getDeals();
});

/// Fetches the 3 most-recent deals as a one-shot Future for the Trending section, optionally filtered by category.
final trendingDealsProvider = FutureProvider.autoDispose.family<List<Deal>, String>((ref, category) {
  return ref.watch(dealsRepositoryProvider).getTrendingDeals(category);
});

class DealsRepository {
  final SupabaseClient _supabase;

  DealsRepository(this._supabase);

  Stream<List<Deal>> getDeals() {
    return _supabase
        .from('deals')
        .stream(primaryKey: ['id'])
        .order('created_at')
        .map((data) => data.map((json) => Deal.fromMap(json)).toList());
  }

  Future<List<Deal>> getTrendingDeals(String category) async {
    var query = _supabase.from('deals').select();
    
    if (category != 'All') {
      String term = category.toLowerCase();
      if (category == 'Mobiles') term = 'phone';
      if (category == 'Laptops') term = 'laptop';
      if (category == 'TVs') term = 'tv';
      if (category == 'Fashion') term = 'shoe';
      if (category == 'Electronics') term = 'watch'; // or earbud
      if (category == 'Home') term = 'home';
      
      // Simple fallback to getting anything that has a keyword match
      // In realistic setups we'd have a vector DB or an indexed category column
      query = query.ilike('title', '%$term%');
    }

    final data = await query
        .order('created_at', ascending: false)
        .limit(3);
        
    return (data as List).map((json) => Deal.fromMap(json)).toList();
  }

  Future<List<Deal>> searchDeals(String queryStr) async {
    // Basic ilike search on title
    final data = await _supabase
        .from('deals')
        .select()
        .ilike('title', '%$queryStr%')
        .order('created_at', ascending: false)
        .limit(10);
    return (data as List).map((json) => Deal.fromMap(json)).toList();
  }
}
