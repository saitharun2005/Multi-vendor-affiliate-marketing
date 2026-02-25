import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/ai/presentation/logic/grok_provider.dart';
import 'package:mobile/features/deals/data/deal_model.dart';
import 'package:mobile/features/deals/presentation/widgets/deal_card.dart';

class GrokChatScreen extends ConsumerStatefulWidget {
  const GrokChatScreen({super.key});

  @override
  ConsumerState<GrokChatScreen> createState() => _GrokChatScreenState();
}

class _GrokChatScreenState extends ConsumerState<GrokChatScreen> {
  final TextEditingController _messageController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final chatState = ref.watch(grokChatProvider);
    final chatNotifier = ref.read(grokChatProvider.notifier);

    // Auto-scroll when new messages arrive
    ref.listen(grokChatProvider, (previous, next) {
      if (previous?.messages.length != next.messages.length) {
        _scrollToBottom();
      }
    });

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        backgroundColor: const Color(0xFF141B2D),
        elevation: 0,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: AppTheme.primaryBlue.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.psychology_outlined, color: AppTheme.primaryBlue, size: 20),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Grok AI',
                  style: GoogleFonts.roboto(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  'Powered by Google Gemini',
                  style: GoogleFonts.roboto(
                    color: Colors.white60,
                    fontSize: 10,
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Colors.white60),
            onPressed: () {
              // Reset chat logic could be added here
            },
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              padding: const EdgeInsets.all(16),
              itemCount: chatState.messages.length,
              itemBuilder: (context, index) {
                final message = chatState.messages[index];
                return _buildChatBubble(message);
              },
            ),
          ),
          if (chatState.isLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8.0),
              child: SizedBox(
                height: 20,
                width: 20,
                child: CircularProgressIndicator(strokeWidth: 2, color: AppTheme.primaryBlue),
              ),
            ),
          _buildInputArea(chatNotifier),
        ],
      ),
    );
  }

  Widget _buildChatBubble(ChatMessage message) {
    return Column(
      crossAxisAlignment:
          message.isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start,
      children: [
        Container(
          constraints: BoxConstraints(
            maxWidth: MediaQuery.of(context).size.width * 0.75,
          ),
          margin: const EdgeInsets.symmetric(vertical: 8),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: message.isUser ? AppTheme.primaryBlue : const Color(0xFF1E2638),
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(16),
              topRight: const Radius.circular(16),
              bottomLeft: Radius.circular(message.isUser ? 16 : 0),
              bottomRight: Radius.circular(message.isUser ? 0 : 16),
            ),
          ),
          child: Text(
            message.text,
            style: GoogleFonts.roboto(
              color: Colors.white,
              fontSize: 14,
            ),
          ),
        ),
        if (message.products != null && message.products!.isNotEmpty)
          _buildProductList(message.products!),
      ],
    );
  }

  Widget _buildProductList(List<dynamic> productData) {
    return Container(
      height: 200,
      margin: const EdgeInsets.only(top: 8, bottom: 16),
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        itemCount: productData.length,
        itemBuilder: (context, index) {
          try {
            final deal = Deal.fromMap(productData[index]);
            return Container(
              width: 280,
              margin: const EdgeInsets.only(right: 12),
              child: DealCard(deal: deal),
            );
          } catch (e) {
            return const SizedBox.shrink();
          }
        },
      ),
    );
  }

  Widget _buildInputArea(GrokChatNotifier notifier) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: const BoxDecoration(
        color: Color(0xFF141B2D),
        border: Border(top: BorderSide(color: Colors.white10)),
      ),
      child: SafeArea(
        child: Row(
          children: [
            Expanded(
              child: Container(
                decoration: BoxDecoration(
                  color: const Color(0xFF0D1424),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: Colors.white12),
                ),
                child: TextField(
                  controller: _messageController,
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    hintText: 'Type a message or paste description...',
                    hintStyle: const TextStyle(color: Colors.white38, fontSize: 13),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    border: InputBorder.none,
                  ),
                  onSubmitted: (val) => _handleSend(notifier),
                ),
              ),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: () => _handleSend(notifier),
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: const BoxDecoration(
                  color: AppTheme.primaryBlue,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.send_rounded, color: Colors.white, size: 20),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _handleSend(GrokChatNotifier notifier) {
    final text = _messageController.text;
    if (text.trim().isEmpty) return;

    // Detection logic: if text is long, use analysis endpoint
    if (text.length > 100) {
      notifier.analyzeDescription(text);
    } else {
      notifier.sendMessage(text);
    }
    
    _messageController.clear();
  }
}
