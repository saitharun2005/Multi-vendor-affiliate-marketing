import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:mobile/core/performance/frame_timing_monitor.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/splash/presentation/splash_screen.dart';

// Placeholder for env variables - User must replace these!
const String _supabaseUrl = 'https://zlahsfqiycuelhlaqwzs.supabase.co';
const String _supabaseAnonKey =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsYWhzZnFpeWN1ZWxobGFxd3pzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5Mjc2NjIsImV4cCI6MjA4NDUwMzY2Mn0.bn8OILaxQGnzXY546ffEORRyygoVePKK3Nr-DIpArTQ';
const bool _enableFrameTimingMonitor = bool.fromEnvironment(
  'ENABLE_FRAME_TIMING_MONITOR',
  defaultValue: false,
);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(url: _supabaseUrl, anonKey: _supabaseAnonKey);

  await Firebase.initializeApp();

  // Keep status bar icons readable on dark surfaces.
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light, // white icons on dark bg
      statusBarBrightness: Brightness.dark, // iOS
    ),
  );

  if (kDebugMode && _enableFrameTimingMonitor) {
    FrameTimingMonitor.start();
  }

  runApp(const ProviderScope(child: DealDropApp()));
}

class DealDropApp extends ConsumerWidget {
  const DealDropApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp(
      title: 'DealDrop',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: ThemeMode.dark,
      home: const SplashScreen(),
    );
  }
}
