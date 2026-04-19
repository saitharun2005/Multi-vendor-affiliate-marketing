import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:mobile/features/deals/data/deal_model.dart';

class RecentlyViewedService {
  static const String _key = 'recently_viewed_deals';
  static const int _maxItems = 10;

  /// Save a deal to recently viewed list
  /// Maintains max 10 items, most recent first
  static Future<void> saveRecentlyViewed(Deal deal) async {
    try {
      final prefs = await SharedPreferences.getInstance();

      // Get existing deals
      final existing = await getRecentlyViewed();

      // Remove duplicate if exists (by id)
      existing.removeWhere((d) => d.id == deal.id);

      // Add new deal at the beginning
      existing.insert(0, deal);

      // Keep only max items
      if (existing.length > _maxItems) {
        existing.removeRange(_maxItems, existing.length);
      }

      // Convert to JSON and save
      final jsonList = existing.map((d) => json.encode(d.toMap())).toList();
      await prefs.setStringList(_key, jsonList);
    } catch (e) {
      debugPrint('Error saving to recently viewed: $e');
    }
  }

  /// Get all recently viewed deals
  /// Returns empty list if none exist or on error
  static Future<List<Deal>> getRecentlyViewed() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final jsonList = prefs.getStringList(_key) ?? [];

      return jsonList
          .map((jsonStr) => Deal.fromMap(json.decode(jsonStr)))
          .toList();
    } catch (e) {
      debugPrint('Error reading recently viewed: $e');
      return [];
    }
  }

  /// Clear all recently viewed deals
  static Future<void> clearRecentlyViewed() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_key);
    } catch (e) {
      debugPrint('Error clearing recently viewed: $e');
    }
  }
}
