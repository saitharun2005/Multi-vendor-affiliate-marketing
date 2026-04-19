import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';
import 'package:mobile/features/channels/data/channel_model.dart';
import 'package:mobile/features/channels/data/channels_repository.dart';
import 'package:mobile/features/channels/presentation/create_channel_screen.dart';
import 'package:mobile/features/channels/presentation/channel_detail_screen.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';

class ChannelsScreen extends ConsumerStatefulWidget {
  const ChannelsScreen({super.key});

  @override
  ConsumerState<ChannelsScreen> createState() => _ChannelsScreenState();
}

class _ChannelsScreenState extends ConsumerState<ChannelsScreen> {
  List<Channel> _allChannels = [];
  List<Channel> _subscribedChannels = [];
  Channel? _selectedSubscribedChannel;
  List<Deal> _feedDeals = [];
  bool _loading = true;
  bool _loadingFeed = false;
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
      await _loadFeedDeals();
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  Future<void> _loadFeedDeals() async {
    if (_userId.isEmpty && _selectedSubscribedChannel == null) return;
    
    setState(() {
      _loadingFeed = true;
    });

    try {
      final repo = ref.read(channelsRepositoryProvider);
      List<Deal> deals = [];
      if (_selectedSubscribedChannel == null) {
        if (_userId.isNotEmpty) {
          deals = await repo.getSubscribedChannelDeals(_userId);
        }
      } else {
        deals = await repo.getChannelDeals(_selectedSubscribedChannel!.id);
      }
      
      if (mounted) {
        setState(() {
          _feedDeals = deals;
          _loadingFeed = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loadingFeed = false;
        });
      }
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

  void _showExploreModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF141B2D),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) {
        return DraggableScrollableSheet(
          initialChildSize: 0.7,
          minChildSize: 0.5,
          maxChildSize: 0.9,
          expand: false,
          builder: (context, scrollController) {
            return Column(
              children: [
                Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Colors.white24,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Row(
                    children: [
                      const Text(
                        'Explore Channels',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Spacer(),
                      IconButton(
                        icon: const Icon(Icons.close, color: Colors.white54),
                        onPressed: () => Navigator.pop(context),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: ListView.builder(
                    controller: scrollController,
                    padding: const EdgeInsets.all(16),
                    itemCount: _allChannels.length,
                    itemBuilder: (context, index) {
                      final ch = _allChannels[index];
                      return ListTile(
                        contentPadding: const EdgeInsets.symmetric(vertical: 8),
                        leading: CircleAvatar(
                          backgroundColor: AppTheme.primaryBlue.withOpacity(0.2),
                          backgroundImage: ch.avatarUrl != null &&
                                  ch.avatarUrl!.isNotEmpty
                              ? NetworkImage(ch.avatarUrl!)
                              : null,
                          child: ch.avatarUrl == null || ch.avatarUrl!.isEmpty
                              ? Text(
                                  ch.name.isNotEmpty
                                      ? ch.name.substring(0, 1).toUpperCase()
                                      : '?',
                                  style: const TextStyle(
                                    color: AppTheme.primaryBlue,
                                  ),
                                )
                              : null,
                        ),
                        title: Text(
                          ch.name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        trailing: ch.isSubscribed
                            ? TextButton(
                                onPressed: () {
                                  _unsubscribe(ch);
                                  Navigator.pop(context);
                                },
                                child: const Text(
                                  'Unsubscribe',
                                  style: TextStyle(color: Colors.grey),
                                ),
                              )
                            : FilledButton(
                                style: FilledButton.styleFrom(
                                  backgroundColor: AppTheme.primaryBlue.withOpacity(0.2),
                                  foregroundColor: AppTheme.primaryBlue,
                                  visualDensity: VisualDensity.compact,
                                ),
                                onPressed: () {
                                  _subscribe(ch);
                                  Navigator.pop(context);
                                },
                                child: const Text('Subscribe'),
                              ),
                        onTap: () {
                          Navigator.pop(context);
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ChannelDetailScreen(
                                channelId: ch.id,
                                channelName: ch.name,
                              ),
                            ),
                          );
                        },
                      );
                    },
                  ),
                ),
              ],
            );
          },
        );
      },
    );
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
                        TextButton.icon(
                          onPressed: () => _showExploreModal(context),
                          icon: const Icon(Icons.explore_rounded, color: AppTheme.primaryBlue, size: 20),
                          label: const Text('Explore', style: TextStyle(color: AppTheme.primaryBlue, fontWeight: FontWeight.bold)),
                          style: TextButton.styleFrom(
                            backgroundColor: AppTheme.primaryBlue.withOpacity(0.15),
                            padding: const EdgeInsets.symmetric(horizontal: 12),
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
                    SliverToBoxAdapter(
                      child: SizedBox(
                        height: 84,
                        child: ListView.builder(
                          scrollDirection: Axis.horizontal,
                          physics: const BouncingScrollPhysics(),
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          itemCount: _subscribedChannels.length + 1,
                          itemBuilder: (context, index) {
                            if (index == 0) {
                              // "All" option
                              final isSelected = _selectedSubscribedChannel == null;
                              return GestureDetector(
                                onTap: () {
                                  if (!isSelected) {
                                    setState(() => _selectedSubscribedChannel = null);
                                    _loadFeedDeals();
                                  }
                                },
                                child: Padding(
                                  padding: const EdgeInsets.only(right: 14),
                                  child: Column(
                                    children: [
                                      Container(
                                        width: 56,
                                        height: 56,
                                        decoration: BoxDecoration(
                                          shape: BoxShape.circle,
                                          color: isSelected ? AppTheme.primaryBlue : const Color(0xFF141B2D),
                                          border: Border.all(
                                            color: isSelected ? Colors.white : Colors.white12,
                                            width: isSelected ? 2 : 1,
                                          ),
                                        ),
                                        child: Center(
                                          child: Icon(
                                            Icons.all_inclusive_rounded,
                                            color: isSelected ? Colors.white : Colors.white70,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        'All',
                                        style: GoogleFonts.roboto(
                                          color: isSelected ? Colors.white : Colors.white70,
                                          fontSize: 12,
                                          fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                                        ),
                                      )
                                    ],
                                  ),
                                ),
                              );
                            }

                            final ch = _subscribedChannels[index - 1];
                            final isSelected = _selectedSubscribedChannel?.id == ch.id;
                            
                            return GestureDetector(
                              onTap: () {
                                if (!isSelected) {
                                  setState(() => _selectedSubscribedChannel = ch);
                                  _loadFeedDeals();
                                }
                              },
                              child: Padding(
                                padding: const EdgeInsets.only(right: 14),
                                child: Column(
                                  children: [
                                    Container(
                                      width: 56,
                                      height: 56,
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        color: const Color(0xFF141B2D),
                                        border: Border.all(
                                          color: isSelected ? AppTheme.primaryBlue : Colors.white12,
                                          width: isSelected ? 2 : 1,
                                        ),
                                      ),
                                      child: ch.avatarUrl != null && ch.avatarUrl!.isNotEmpty
                                          ? ClipOval(
                                              child: Image.network(
                                                ch.avatarUrl!,
                                                fit: BoxFit.cover,
                                              ),
                                            )
                                          : Center(
                                              child: Text(
                                                ch.name.isNotEmpty ? ch.name.substring(0, 1).toUpperCase() : '?',
                                                style: GoogleFonts.roboto(
                                                  color: AppTheme.primaryBlue,
                                                  fontSize: 22,
                                                  fontWeight: FontWeight.bold,
                                                ),
                                              ),
                                            ),
                                    ),
                                    const SizedBox(height: 6),
                                    SizedBox(
                                      width: 64,
                                      child: Text(
                                        ch.name,
                                        textAlign: TextAlign.center,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: GoogleFonts.roboto(
                                          color: isSelected ? Colors.white : Colors.white70,
                                          fontSize: 12,
                                          fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                                        ),
                                      ),
                                    )
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    ),
                    const SliverToBoxAdapter(child: SizedBox(height: 16)),
                    
                    if (_loadingFeed)
                      const SliverToBoxAdapter(
                        child: Padding(
                          padding: EdgeInsets.all(32.0),
                          child: Center(
                            child: CircularProgressIndicator(color: AppTheme.primaryBlue),
                          ),
                        ),
                      )
                    else if (_feedDeals.isEmpty)
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.all(32.0),
                          child: Center(
                            child: Text(
                              'No deals found for your selection.',
                              style: GoogleFonts.roboto(color: Colors.white70, fontSize: 13),
                            ),
                          ),
                        ),
                      )
                    else
                      SliverPadding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        sliver: SliverList(
                          delegate: SliverChildBuilderDelegate(
                            (context, index) {
                              return DealCard(deal: _feedDeals[index]);
                            },
                            childCount: _feedDeals.length,
                          ),
                        ),
                      ),
                  ],
                  if (_subscribedChannels.isEmpty && _userId.isNotEmpty)
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.all(24.0),
                        child: Center(
                          child: Text(
                            'You have not subscribed to any channels yet.',
                            style: GoogleFonts.roboto(color: Colors.white70, fontSize: 14),
                          ),
                        ),
                      ),
                    ),
                  const SliverToBoxAdapter(child: SizedBox(height: 100)),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
