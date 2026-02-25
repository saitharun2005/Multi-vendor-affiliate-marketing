import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/ai/data/ai_repository.dart';

class ChatMessage {
  final String text;
  final bool isUser;
  final List<dynamic>? products;

  ChatMessage({
    required this.text,
    required this.isUser,
    this.products,
  });
}

class GrokChatState {
  final List<ChatMessage> messages;
  final bool isLoading;
  final String? error;

  GrokChatState({
    this.messages = const [],
    this.isLoading = false,
    this.error,
  });

  GrokChatState copyWith({
    List<ChatMessage>? messages,
    bool? isLoading,
    String? error,
  }) {
    return GrokChatState(
      messages: messages ?? this.messages,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

final grokChatProvider = StateNotifierProvider<GrokChatNotifier, GrokChatState>((ref) {
  final repository = ref.watch(aiRepositoryProvider);
  return GrokChatNotifier(repository);
});

class GrokChatNotifier extends StateNotifier<GrokChatState> {
  final AIRepository _repository;

  GrokChatNotifier(this._repository) : super(GrokChatState()) {
    // Welcome message
    state = state.copyWith(
      messages: [
        ChatMessage(
          text: "Hi! I'm Grok, your Dealdrop assistant (now powered by Gemini). How can I help you find the best deals today?",
          isUser: false,
        ),
      ],
    );
  }

  Future<void> sendMessage(String query, {String? brand, String? category}) async {
    if (query.trim().isEmpty) return;

    final userMessage = ChatMessage(text: query, isUser: true);
    state = state.copyWith(
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    );

    try {
      final result = await _repository.chat(
        query: query,
        brand: brand,
        category: category,
      );

      final grokMessage = ChatMessage(
        text: result['response'] ?? "I couldn't find a response.",
        isUser: false,
        products: result['products'],
      );

      state = state.copyWith(
        messages: [...state.messages, grokMessage],
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  Future<void> analyzeDescription(String text) async {
    if (text.trim().isEmpty) return;

    final userMessage = ChatMessage(text: "Extracting info from description: $text", isUser: true);
    state = state.copyWith(
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    );

    try {
      final result = await _repository.analyzeAndSearch(text);

      final grokMessage = ChatMessage(
        text: result['response'] ?? "Analysis complete.",
        isUser: false,
        products: result['products'],
      );

      state = state.copyWith(
        messages: [...state.messages, grokMessage],
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  void clearError() {
    state = state.copyWith(error: null);
  }
}
