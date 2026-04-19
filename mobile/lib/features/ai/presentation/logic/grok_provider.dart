import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/ai/data/ai_repository.dart';
import 'package:mobile/features/deals/data/deal_model.dart';

class ChatMessage {
  const ChatMessage({
    required this.text,
    required this.isUser,
    this.products = const <Deal>[],
    this.source,
    this.suggestions = const <String>[],
    this.usedRelaxedFilters = false,
  });

  final String text;
  final bool isUser;
  final List<Deal> products;
  final String? source;
  final List<String> suggestions;
  final bool usedRelaxedFilters;
}

class GrokChatState {
  const GrokChatState({
    this.messages = const <ChatMessage>[],
    this.isLoading = false,
    this.error,
    this.categories = const <String>[],
    this.brands = const <String>[],
    this.quickActions = const <String>[],
  });

  final List<ChatMessage> messages;
  final bool isLoading;
  final String? error;
  final List<String> categories;
  final List<String> brands;
  final List<String> quickActions;

  GrokChatState copyWith({
    List<ChatMessage>? messages,
    bool? isLoading,
    String? error,
    List<String>? categories,
    List<String>? brands,
    List<String>? quickActions,
  }) {
    return GrokChatState(
      messages: messages ?? this.messages,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      categories: categories ?? this.categories,
      brands: brands ?? this.brands,
      quickActions: quickActions ?? this.quickActions,
    );
  }
}

final grokChatProvider = StateNotifierProvider<GrokChatNotifier, GrokChatState>((
  Ref ref,
) {
  return GrokChatNotifier(ref.watch(aiRepositoryProvider));
});

class GrokChatNotifier extends StateNotifier<GrokChatState> {
  GrokChatNotifier(this._repository) : super(const GrokChatState()) {
    _seedWelcomeMessage();
    loadOptions();
  }

  final AIRepository _repository;

  Future<void> loadOptions() async {
    final options = await _repository.getChatOptions();
    state = state.copyWith(
      categories: options.categories,
      brands: options.brands,
    );
  }

  Future<void> sendMessage(
    String query, {
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
    bool strictFilters = false,
    bool allowWebFallback = true,
  }) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return;
    }

    state = state.copyWith(
      messages: <ChatMessage>[
        ...state.messages,
        ChatMessage(text: trimmed, isUser: true),
      ],
      isLoading: true,
      error: null,
    );

    try {
      final reply = await _repository.chat(
        query: trimmed,
        brand: brand,
        category: category,
        minPrice: minPrice,
        maxPrice: maxPrice,
        strictFilters: strictFilters,
        allowWebFallback: allowWebFallback,
      );

      state = state.copyWith(
        messages: <ChatMessage>[
          ...state.messages,
          ChatMessage(
            text: reply.response,
            isUser: false,
            products: reply.products,
            source: reply.source,
            suggestions: reply.suggestions,
            usedRelaxedFilters: reply.usedRelaxedFilters,
          ),
        ],
        isLoading: false,
        quickActions: reply.nextActions,
      );
    } catch (error) {
      state = state.copyWith(isLoading: false, error: error.toString());
    }
  }

  Future<void> analyzeDescription(
    String text, {
    String? brand,
    String? category,
    double? minPrice,
    double? maxPrice,
    bool strictFilters = false,
    bool allowWebFallback = true,
  }) async {
    final analysis = await _repository.analyzeText(text);
    final searchQuery = analysis.productName.isEmpty ? text : analysis.productName;

    await sendMessage(
      searchQuery,
      brand: brand ?? analysis.brand,
      category: category ?? analysis.category,
      minPrice: minPrice ?? analysis.minPrice,
      maxPrice: maxPrice ?? analysis.maxPrice,
      strictFilters: strictFilters,
      allowWebFallback: allowWebFallback,
    );
  }

  void clearError() {
    state = state.copyWith(error: null);
  }

  void resetChat() {
    _seedWelcomeMessage();
  }

  void _seedWelcomeMessage() {
    state = GrokChatState(
      messages: const <ChatMessage>[
        ChatMessage(
          text:
              'Hi! I can search DealDrop first, then look on the web if needed. Add a brand, category, or budget to tighten the results.',
          isUser: false,
        ),
      ],
      quickActions: const <String>[],
      categories: state.categories,
      brands: state.brands,
    );
  }
}
