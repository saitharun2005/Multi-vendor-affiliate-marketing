import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:mobile/features/channels/data/channel_model.dart';
import 'package:mobile/features/deals/data/deal_model.dart';

final channelsRepositoryProvider = Provider<ChannelsRepository>((ref) {
  return ChannelsRepository(Supabase.instance.client);
});

class ChannelsRepository {
  final SupabaseClient _supabase;

  ChannelsRepository(this._supabase);

  /// Fetch all active channels, with subscription status for [userId] if provided.
  Future<List<Channel>> getAllChannels([String? userId]) async {
    final res = await _supabase
        .from('channels')
        .select()
        .eq('is_active', true)
        .order('subscriber_count', ascending: false);

    final List<Channel> channels = (res as List)
        .map((e) => Channel.fromMap(Map<String, dynamic>.from(e as Map)))
        .toList();

    if (userId != null && userId.isNotEmpty && channels.isNotEmpty) {
      final subRes = await _supabase
          .from('channel_subscriptions')
          .select('channel_id')
          .eq('user_id', userId);
      final subscribedIds = <String>{
        for (final s in subRes as List)
          (s as Map)['channel_id']?.toString() ?? '',
      };
      return channels
          .map((c) => c.copyWith(isSubscribed: subscribedIds.contains(c.id)))
          .toList();
    }

    return channels;
  }

  /// Create a new channel. [userId] is the Firebase UID (stored as text in created_by).
  Future<Channel> createChannel({
    required String name,
    required String description,
    required String userId,
    String? username,
    String? avatarUrl,
  }) async {
    final res = await _supabase
        .from('channels')
        .insert({
          'name': name,
          'description': description.isEmpty ? null : description,
          'created_by': userId,
          'creator_username': username,
          'avatar_url': avatarUrl,
        })
        .select()
        .single();

    return Channel.fromMap(Map<String, dynamic>.from(res as Map));
  }

  /// Subscribe to a channel.
  Future<void> subscribe(String channelId, String userId) async {
    await _supabase.from('channel_subscriptions').insert({
      'channel_id': channelId,
      'user_id': userId,
    });
  }

  /// Unsubscribe from a channel.
  Future<void> unsubscribe(String channelId, String userId) async {
    await _supabase
        .from('channel_subscriptions')
        .delete()
        .eq('channel_id', channelId)
        .eq('user_id', userId);
  }

  /// Get channels the user is subscribed to.
  Future<List<Channel>> getSubscribedChannels(String userId) async {
    final res = await _supabase
        .from('channel_subscriptions')
        .select('channels(*)')
        .eq('user_id', userId);

    final list = res as List;
    return list
        .map((e) {
          final ch = (e as Map)['channels'];
          if (ch == null) return null;
          final c = Channel.fromMap(Map<String, dynamic>.from(ch as Map));
          return c.copyWith(isSubscribed: true);
        })
        .whereType<Channel>()
        .toList();
  }

  /// Get a single channel by id, with subscription status for [userId] if provided.
  Future<Channel?> getChannelById(String channelId, [String? userId]) async {
    final res = await _supabase
        .from('channels')
        .select()
        .eq('id', channelId)
        .maybeSingle();

    if (res == null) return null;
    var channel = Channel.fromMap(Map<String, dynamic>.from(res as Map));

    if (userId != null && userId.isNotEmpty) {
      final subRes = await _supabase
          .from('channel_subscriptions')
          .select('id')
          .eq('channel_id', channelId)
          .eq('user_id', userId)
          .maybeSingle();
      channel = channel.copyWith(isSubscribed: subRes != null);
    }

    return channel;
  }

  /// Get deals for a channel.
  Future<List<Deal>> getChannelDeals(String channelId) async {
    final res = await _supabase
        .from('deals')
        .select('*, channels(name)')
        .eq('channel_id', channelId)
        .order('created_at', ascending: false);

    return (res as List)
        .map((e) => Deal.fromMap(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  /// Get deals from all channels the user is subscribed to.
  Future<List<Deal>> getSubscribedChannelDeals(String userId) async {
    final subRes = await _supabase
        .from('channel_subscriptions')
        .select('channel_id')
        .eq('user_id', userId);

    final list = subRes as List;
    if (list.isEmpty) return [];

    final channelIds = list
        .map((e) => (e as Map)['channel_id']?.toString())
        .whereType<String>()
        .where((s) => s.isNotEmpty)
        .toList();

    if (channelIds.isEmpty) return [];

    final dealsRes = await _supabase
        .from('deals')
        .select('*, channels(name)')
        .inFilter('channel_id', channelIds)
        .order('created_at', ascending: false);

    return (dealsRes as List)
        .map((e) => Deal.fromMap(Map<String, dynamic>.from(e as Map)))
        .toList();
  }
}
