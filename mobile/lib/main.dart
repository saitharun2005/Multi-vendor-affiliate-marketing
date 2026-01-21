import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/deals/presentation/home_screen.dart';

// Placeholder for env variables - User must replace these!
const String _supabaseUrl = 'https://zlahsfqiycuelhlaqwzs.supabase.co';
const String _supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsYWhzZnFpeWN1ZWxobGFxd3pzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5Mjc2NjIsImV4cCI6MjA4NDUwMzY2Mn0.bn8OILaxQGnzXY546ffEORRyygoVePKK3Nr-DIpArTQ';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(
    url: _supabaseUrl,
    anonKey: _supabaseAnonKey,
  );

  runApp(const ProviderScope(child: DealDropApp()));
}

class DealDropApp extends ConsumerWidget {
  const DealDropApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // TODO: Implement Theme Provider for dynamic switching
    final isDarkMode = true; 

    return MaterialApp(
      title: 'DealDrop',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: isDarkMode ? ThemeMode.dark : ThemeMode.light,
      home: const HomeScreen(),
    );
  }
}
