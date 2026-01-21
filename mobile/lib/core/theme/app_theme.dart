import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // Brand Colors
  static const Color coral = Color(0xFFFF6B35);
  static const Color navy = Color(0xFF1E3A8A);
  static const Color gold = Color(0xFFFBBF24);
  static const Color darkBackground = Color(0xFF0F172A); // Slate 900
  static const Color lightBackground = Color(0xFFF8FAFC); // Slate 50

  // Gradients
  static const LinearGradient primaryGradient = LinearGradient(
    colors: [coral, Color(0xFFF7931E)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient glassGradient = LinearGradient(
    colors: [
      Color(0x1AFFFFFF), // White 10%
      Color(0x0DFFFFFF), // White 5%
    ],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  // Text Styles
  static TextStyle get headingStyle => GoogleFonts.poppins(
    fontWeight: FontWeight.bold,
    fontSize: 24,
  );

  static TextStyle get bodyStyle => GoogleFonts.inter(
    fontSize: 16,
  );

  // Theme Data
  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: lightBackground,
      colorScheme: ColorScheme.fromSeed(
        seedColor: coral,
        primary: coral,
        secondary: navy,
        background: lightBackground,
        brightness: Brightness.light,
      ),
      textTheme: TextTheme(
        displayLarge: headingStyle.copyWith(color: navy),
        bodyLarge: bodyStyle.copyWith(color: Colors.black87),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        titleTextStyle: headingStyle.copyWith(color: navy, fontSize: 20),
        iconTheme: IconThemeData(color: navy),
      ),
    );
  }

  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: darkBackground,
      colorScheme: ColorScheme.fromSeed(
        seedColor: coral,
        primary: coral,
        secondary: gold,
        background: darkBackground,
        brightness: Brightness.dark,
      ),
      textTheme: TextTheme(
        displayLarge: headingStyle.copyWith(color: Colors.white),
        bodyLarge: bodyStyle.copyWith(color: Colors.white70),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        titleTextStyle: headingStyle.copyWith(color: Colors.white, fontSize: 20),
        iconTheme: IconThemeData(color: Colors.white),
      ),
    );
  }
}
