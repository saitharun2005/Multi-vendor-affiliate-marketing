import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';
import 'package:mobile/features/channels/data/channel_model.dart';
import 'package:mobile/features/channels/data/channels_repository.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';

class ChannelDetailScreen extends ConsumerStatefulWidget {
  final String channelId;
  final String channelName;

  const ChannelDetailScreen({
    super.key,
    required this.channelId,
    required this.channelName,
  });

  @override
  ConsumerState<ChannelDetailScreen> createState() =>
      _ChannelDetailScreenState();
}

class _ChannelDetailScreenState extends ConsumerState<ChannelDetailScreen> {
  Channel? _channel;
  List<Deal> _deals = [];
  bool _loading = true;
  bool _subscribing = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final user = ref.read(authServiceProvider).currentUser;
    final repo = ref.read(channelsRepositoryProvider);

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final channel = await repo.getChannelById(
        widget.channelId,
        user?.uid,
      );
      final deals = await repo.getChannelDeals(widget.channelId);
      setState(() {
        _channel = channel;
        _deals = deals;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _toggleSubscribe() async {
    final user = ref.read(authServiceProvider).currentUser;
    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please login to subscribe')),
      );
      return;
    }
    if (_channel == null) return;

    setState(() => _subscribing = true);

    try {
      final repo = ref.read(channelsRepositoryProvider);
      if (_channel!.isSubscribed) {
        await repo.unsubscribe(widget.channelId, user.uid);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Unsubscribed')),
          );
        }
      } else {
        await repo.subscribe(widget.channelId, user.uid);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Subscribed!')),
          );
        }
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _subscribing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        title: Text(
          widget.channelName,
          overflow: TextOverflow.ellipsis,
        ),
        backgroundColor: AppTheme.darkBackground,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: _loading
            ? const Center(
                child: CircularProgressIndicator(color: AppTheme.primaryBlue),
              )
            : _error != null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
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
                  )
                : RefreshIndicator(
                    color: AppTheme.primaryBlue,
                    onRefresh: _load,
                    child: CustomScrollView(
                      physics: const AlwaysScrollableScrollPhysics(
                        parent: BouncingScrollPhysics(),
                      ),
                      slivers: [
                        if (_channel != null) ...[
                          SliverToBoxAdapter(
                            child: Padding(
                              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                              child: Container(
                                padding: const EdgeInsets.all(18),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF141B2D),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: Colors.white.withValues(alpha: 0.06),
                                  ),
                                ),
                                child: Column(
                                  children: [
                                    Row(
                                      children: [
                                        Container(
                                          width: 64,
                                          height: 64,
                                          decoration: BoxDecoration(
                                            color: AppTheme.primaryBlue
                                                .withValues(alpha: 0.2),
                                            borderRadius:
                                                BorderRadius.circular(16),
                                            border: Border.all(
                                              color: AppTheme.primaryBlue
                                                  .withValues(alpha: 0.4),
                                            ),
                                          ),
                                          child: _channel!.avatarUrl != null &&
                                                  _channel!.avatarUrl!
                                                      .isNotEmpty
                                              ? ClipRRect(
                                                  borderRadius:
                                                      BorderRadius.circular(16),
                                                  child: Image.network(
                                                    _channel!.avatarUrl!,
                                                    fit: BoxFit.cover,
                                                    errorBuilder:
                                                        (_, __, ___) =>
                                                            _avatarLetter(),
                                                  ),
                                                )
                                              : _avatarLetter(),
                                        ),
                                        const SizedBox(width: 16),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                _channel!.name,
                                                style: GoogleFonts.roboto(
                                                  color: Colors.white,
                                                  fontSize: 20,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                              if (_channel!.creatorUsername !=
                                                      null &&
                                                  _channel!
                                                      .creatorUsername!
                                                      .isNotEmpty)
                                                Text(
                                                  '@${_channel!.creatorUsername}',
                                                  style: GoogleFonts.roboto(
                                                    color: AppTheme.primaryBlue,
                                                    fontSize: 13,
                                                  ),
                                                ),
                                              const SizedBox(height: 8),
                                              Row(
                                                children: [
                                                  Text(
                                                    '${_channel!.subscriberCount} subscribers',
                                                    style: GoogleFonts.roboto(
                                                      color:
                                                          const Color(0xFF8E9AB3),
                                                      fontSize: 12,
                                                    ),
                                                  ),
                                                  const SizedBox(width: 12),
                                                  Text(
                                                    '${_channel!.dealCount} deals',
                                                    style: GoogleFonts.roboto(
                                                      color:
                                                          const Color(0xFF8E9AB3),
                                                      fontSize: 12,
                                                    ),
                                                  ),
                                                ],
                                              ),
                                            ],
                                          ),
                                        ),
                                        if (ref
                                                .read(authServiceProvider)
                                                .currentUser !=
                                            null)
                                          FilledButton(
                                            onPressed: _subscribing
                                                ? null
                                                : _toggleSubscribe,
                                            style: FilledButton.styleFrom(
                                              backgroundColor: _channel!
                                                      .isSubscribed
                                                  ? const Color(0xFF2A3B5C)
                                                  : AppTheme.primaryBlue,
                                              foregroundColor: Colors.white,
                                              padding: const EdgeInsets
                                                  .symmetric(
                                                horizontal: 16,
                                                vertical: 10,
                                              ),
                                            ),
                                            child: _subscribing
                                                ? const SizedBox(
                                                    width: 20,
                                                    height: 20,
                                                    child:
                                                        CircularProgressIndicator(
                                                      color: Colors.white,
                                                      strokeWidth: 2,
                                                    ),
                                                  )
                                                : Text(
                                                    _channel!.isSubscribed
                                                        ? 'Unsubscribe'
                                                        : 'Subscribe',
                                                  ),
                                          ),
                                      ],
                                    ),
                                    if (_channel!.description != null &&
                                        _channel!.description!.isNotEmpty) ...[
                                      const SizedBox(height: 12),
                                      Text(
                                        _channel!.description!,
                                        style: GoogleFonts.roboto(
                                          color: const Color(0xFFA7B5D0),
                                          fontSize: 14,
                                          height: 1.4,
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                        SliverToBoxAdapter(
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                            child: Text(
                              'Deals',
                              style: GoogleFonts.roboto(
                                color: Colors.white,
                                fontSize: 17,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                        _deals.isEmpty
                            ? SliverToBoxAdapter(
                                child: Padding(
                                  padding: const EdgeInsets.all(32),
                                  child: Center(
                                    child: Column(
                                      children: [
                                        Icon(
                                          Icons.inventory_2_outlined,
                                          size: 56,
                                          color: Colors.white24,
                                        ),
                                        const SizedBox(height: 12),
                                        Text(
                                          'No deals in this channel yet',
                                          style: GoogleFonts.roboto(
                                            color: Colors.white54,
                                            fontSize: 14,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              )
                            : SliverPadding(
                                padding: const EdgeInsets.fromLTRB(
                                  16,
                                  0,
                                  16,
                                  100,
                                ),
                                sliver: SliverList(
                                  delegate: SliverChildBuilderDelegate(
                                    (context, index) {
                                      final deal = _deals[index];
                                      return DealCard(deal: deal);
                                    },
                                    childCount: _deals.length,
                                  ),
                                ),
                              ),
                      ],
                    ),
                  ),
      ),
    );
  }

  Widget _avatarLetter() {
    final name = _channel?.name ?? widget.channelName;
    final letter = name.isNotEmpty
        ? name.substring(0, 1).toUpperCase()
        : '?';
    return Center(
      child: Text(
        letter,
        style: GoogleFonts.roboto(
          color: AppTheme.primaryBlue,
          fontSize: 28,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }
}
