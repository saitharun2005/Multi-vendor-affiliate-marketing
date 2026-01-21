import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'deal_model.dart';

final dealsRepositoryProvider = Provider((ref) => DealsRepository(Supabase.instance.client));

final dealsStreamProvider = StreamProvider<List<Deal>>((ref) {
  return ref.watch(dealsRepositoryProvider).getDeals();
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
}
