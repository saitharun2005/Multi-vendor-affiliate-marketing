import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';
import 'package:mobile/features/channels/data/channel_model.dart';
import 'package:mobile/features/channels/data/channels_repository.dart';
import 'package:mobile/features/channels/presentation/create_channel_screen.dart';
import 'package:mobile/features/channels/presentation/channel_detail_screen.dart';

class ChannelsScreen extends ConsumerStatefulWidget {
  const ChannelsScreen({super.key});

  @override
  ConsumerState<ChannelsScreen> createState() => _ChannelsScreenState();
}

class _ChannelsScreenState extends ConsumerState<ChannelsScreen> {
  List<Channel> _allChannels = [];
  List<Channel> _subscribedChannels = [];
  bool _loading = true;
  String? _error;
  String _userId = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final user = ref.read(authServiceProvider).currentUser;
    _userId = user?.uid ?? '';

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final repo = ref.read(channelsRepositoryProvider);
      final all = await repo.getAllChannels(_userId.isEmpty ? null : _userId);
      List<Channel> subscribed = [];
      if (_userId.isNotEmpty) {
        subscribed = await repo.getSubscribedChannels(_userId);
      }
      setState(() {
        _allChannels = all;
        _subscribedChannels = subscribed;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _subscribe(Channel channel) async {
    if (_userId.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please login to subscribe')),
        );
      }
      return;
    }
    try {
      final repo = ref.read(channelsRepositoryProvider);
      await repo.subscribe(channel.id, _userId);
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Subscribed to ${channel.name}')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    }
  }

  Future<void> _unsubscribe(Channel channel) async {
    if (_userId.isEmpty) return;
    try {
      final repo = ref.read(channelsRepositoryProvider);
      await repo.unsubscribe(channel.id, _userId);
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Unsubscribed from ${channel.name}')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: RefreshIndicator(
            color: AppTheme.primaryBlue,
            onRefresh: _load,
            child: CustomScrollView(
              physics: const AlwaysScrollableScrollPhysics(
                parent: BouncingScrollPhysics(),
              ),
              slivers: [
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: AppTheme.primaryBlue.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: AppTheme.primaryBlue.withValues(alpha: 0.4),
                            ),
                          ),
                          child: const Icon(
                            Icons.campaign_rounded,
                            color: AppTheme.primaryBlue,
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Channels',
                                style: GoogleFonts.roboto(
                                  color: Colors.white,
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                'Subscribe to get deal alerts',
                                style: GoogleFonts.roboto(
                                  color: const Color(0xFFB6C3DD),
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (_userId.isNotEmpty)
                          IconButton(
                            onPressed: () async {
                              final created = await Navigator.of(context).push<bool>(
                                MaterialPageRoute(
                                  builder: (_) => const CreateChannelScreen(),
                                ),
                              );
                              if (created == true) await _load();
                            },
                            icon: const Icon(
                              Icons.add_circle_outline_rounded,
                              color: AppTheme.primaryBlue,
                              size: 28,
                            ),
                            tooltip: 'Create channel',
                          ),
                      ],
                    ),
                  ),
                ),
                if (_loading)
                  const SliverFillRemaining(
                    child: Center(
                      child: CircularProgressIndicator(color: AppTheme.primaryBlue),
                    ),
                  )
                else if (_error != null)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Center(
                        child: Column(
                          children: [
                            Text(
                              _error!,
                              style: GoogleFonts.roboto(
                                color: Colors.white70,
                                fontSize: 13,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 12),
                            TextButton(
                              onPressed: _load,
                              child: const Text('Retry'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  )
                else ...[
                  if (_subscribedChannels.isNotEmpty) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
                        child: Text(
                          'Your subscriptions',
                          style: GoogleFonts.roboto(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      sliver: SliverList(
                        delegate: SliverChildBuilderDelegate(
                          (context, index) {
                            final ch = _subscribedChannels[index];
                            return _ChannelTile(
                              channel: ch,
                              isSubscribed: true,
                              onSubscribe: () => _subscribe(ch),
                              onUnsubscribe: () => _unsubscribe(ch),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => ChannelDetailScreen(
                                    channelId: ch.id,
                                    channelName: ch.name,
                                  ),
                                ),
                              ),
                            );
                          },
                          childCount: _subscribedChannels.length,
                        ),
                      ),
                    ),
                  ],
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 24, 16, 8),
                      child: Text(
                        'Browse all channels',
                        style: GoogleFonts.roboto(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                    sliver: SliverList(
                      delegate: SliverChildBuilderDelegate(
                        (context, index) {
                          final ch = _allChannels[index];
                          return _ChannelTile(
                            channel: ch,
                            isSubscribed: ch.isSubscribed,
                            onSubscribe: () => _subscribe(ch),
                            onUnsubscribe: () => _unsubscribe(ch),
                            onTap: () => Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ChannelDetailScreen(
                                  channelId: ch.id,
                                  channelName: ch.name,
                                ),
                              ),
                            ),
                          );
                        },
                        childCount: _allChannels.length,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ChannelTile extends StatelessWidget {
  final Channel channel;
  final bool isSubscribed;
  final VoidCallback onSubscribe;
  final VoidCallback onUnsubscribe;
  final VoidCallback onTap;

  const _ChannelTile({
    required this.channel,
    required this.isSubscribed,
    required this.onSubscribe,
    required this.onUnsubscribe,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: const Color(0xFF141B2D),
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    color: AppTheme.primaryBlue.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppTheme.primaryBlue.withValues(alpha: 0.35),
                    ),
                  ),
                  child: channel.avatarUrl != null && channel.avatarUrl!.isNotEmpty
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: Image.network(
                            channel.avatarUrl!,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Center(
                              child: Text(
                                channel.name.isNotEmpty
                                    ? channel.name.substring(0, 1).toUpperCase()
                                    : '?',
                                style: GoogleFonts.roboto(
                                  color: AppTheme.primaryBlue,
                                  fontSize: 22,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ),
                        )
                      : Center(
                          child: Text(
                            channel.name.isNotEmpty
                                ? channel.name.substring(0, 1).toUpperCase()
                                : '?',
                            style: GoogleFonts.roboto(
                              color: AppTheme.primaryBlue,
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        channel.name,
                        style: GoogleFonts.roboto(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (channel.description != null &&
                          channel.description!.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          channel.description!,
                          style: GoogleFonts.roboto(
                            color: const Color(0xFFA7B5D0),
                            fontSize: 13,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Text(
                            '${channel.subscriberCount} subs',
                            style: GoogleFonts.roboto(
                              color: const Color(0xFF8E9AB3),
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text(
                            '${channel.dealCount} deals',
                            style: GoogleFonts.roboto(
                              color: const Color(0xFF8E9AB3),
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                if (isSubscribed)
                  TextButton(
                    onPressed: onUnsubscribe,
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFFA7B5D0),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                    ),
                    child: const Text('Unsubscribe'),
                  )
                else
                  FilledButton(
                    onPressed: onSubscribe,
                    style: FilledButton.styleFrom(
                      backgroundColor: AppTheme.primaryBlue,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                    ),
                    child: const Text('Subscribe'),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
