import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/data/recently_viewed_service.dart';

final recentlyViewedProvider =
    StateNotifierProvider<RecentlyViewedNotifier, List<Deal>>((ref) {
      return RecentlyViewedNotifier()..load();
    });

class RecentlyViewedNotifier extends StateNotifier<List<Deal>> {
  RecentlyViewedNotifier() : super([]);

  Future<void> load() async {
    final deals = await RecentlyViewedService.getRecentlyViewed();
    state = deals;
  }

  Future<void> addDeal(Deal deal) async {
    await RecentlyViewedService.saveRecentlyViewed(deal);
    await load();
  }

  Future<void> clear() async {
    await RecentlyViewedService.clearRecentlyViewed();
    state = [];
  }
}
