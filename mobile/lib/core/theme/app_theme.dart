import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // ── Brand Colors — Deep Blue palette ─────────────────────────────────────
  static const Color primaryBlue   = Color(0xFF1565C0); // Blue 800
  static const Color blueDark      = Color(0xFF0D47A1); // Blue 900
  static const Color blueLight     = Color(0xFF90CAF9); // Blue 200
  static const Color blueAccent    = Color(0xFF448AFF); // Blue Accent 400
  static const Color indigoSurface = Color(0xFF1A237E); // Indigo 900

  static const Color darkBackground  = Color(0xFF0A0F1E);
  static const Color lightBackground = Colors.white; // Pure white

  // Legacy aliases — backward-compat for existing widgets
  static const Color coral = primaryBlue;            // accent: dark blue
  static const Color navy  = Color(0xFF111827);       // text: near-black

  // ── Gradients ─────────────────────────────────────────────────────────────
  static const LinearGradient primaryGradient = LinearGradient(
    colors: [primaryBlue, blueDark],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient glassGradient = LinearGradient(
    colors: [Color(0x1AFFFFFF), Color(0x0DFFFFFF)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  // Dark background — used as bg across all screens in dark mode
  static const LinearGradient lightGradient = LinearGradient(
    colors: [darkBackground, darkBackground],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  // ── Roboto text styles ────────────────────────────────────────────────────
  static TextStyle get headingStyle => GoogleFonts.roboto(
        fontWeight: FontWeight.w600,
        fontSize: 24,
        letterSpacing: 0.15,
      );

  static TextStyle get bodyStyle => GoogleFonts.roboto(
        fontWeight: FontWeight.w400,
        fontSize: 16,
        letterSpacing: 0.25,
      );

  static TextTheme _robotoTextTheme(Brightness brightness) {
    final baseColor = brightness == Brightness.dark
        ? Colors.white
        : const Color(0xFF111827); // near-black for max readability

    return GoogleFonts.robotoTextTheme(
      ThemeData(brightness: brightness).textTheme,
    ).apply(
      bodyColor: brightness == Brightness.dark
          ? Colors.white70
          : const Color(0xFF111827),
      displayColor: baseColor,
    );
  }

  // ── Light Theme ───────────────────────────────────────────────────────────
  static ThemeData get lightTheme {
    const colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: primaryBlue,
      onPrimary: Colors.white,
      primaryContainer: blueLight,
      onPrimaryContainer: Color(0xFF0D47A1),
      secondary: blueAccent,
      onSecondary: Colors.white,
      secondaryContainer: Color(0xFFBBDEFB),
      onSecondaryContainer: Color(0xFF0D47A1),
      tertiary: Color(0xFF3949AB), // Indigo 600
      onTertiary: Colors.white,
      tertiaryContainer: Color(0xFFC5CAE9),
      onTertiaryContainer: Color(0xFF1A237E),
      error: Color(0xFFB00020),
      onError: Colors.white,
      errorContainer: Color(0xFFFCD8DF),
      onErrorContainer: Color(0xFF370B1E),
      surface: Colors.white,
      onSurface: const Color(0xFF111827),        // near-black text
      surfaceContainerHighest: const Color(0xFFF3F4F6),
      onSurfaceVariant: const Color(0xFF374151), // dark-grey secondary text
      outline: Color(0xFF7B83A0),
      outlineVariant: Color(0xFFBFC6DC),
      shadow: Colors.black54,
      scrim: Colors.black54,
      inverseSurface: Color(0xFF2E3147),
      onInverseSurface: Color(0xFFEEF0FF),
      inversePrimary: blueLight,
      surfaceTint: primaryBlue,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: lightBackground,
      textTheme: _robotoTextTheme(Brightness.light),
      appBarTheme: AppBarTheme(
        backgroundColor: colorScheme.surface,
        foregroundColor: colorScheme.onSurface,
        elevation: 0,
        centerTitle: true,
        systemOverlayStyle: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.dark,  // dark icons on white
          statusBarBrightness: Brightness.light,     // iOS
        ),
        titleTextStyle: GoogleFonts.roboto(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: colorScheme.onSurface,
        ),
        iconTheme: const IconThemeData(color: primaryBlue),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primaryBlue,
          foregroundColor: Colors.white,
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: primaryBlue,
          foregroundColor: Colors.white,
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: primaryBlue,
          side: const BorderSide(color: primaryBlue),
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: primaryBlue,
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border:
            OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: primaryBlue, width: 2),
        ),
        labelStyle: GoogleFonts.roboto(color: primaryBlue),
        prefixIconColor: primaryBlue,
      ),
      chipTheme: ChipThemeData(
        backgroundColor: const Color(0xFFE3F2FD),
        labelStyle: GoogleFonts.roboto(color: blueDark),
        side: BorderSide.none,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: primaryBlue,
        foregroundColor: Colors.white,
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: blueLight,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: primaryBlue);
          }
          return const IconThemeData(color: Colors.grey);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return GoogleFonts.roboto(
                fontWeight: FontWeight.w600,
                color: primaryBlue,
                fontSize: 12);
          }
          return GoogleFonts.roboto(color: Colors.grey, fontSize: 12);
        }),
      ),
      cardTheme: CardThemeData(
        elevation: 1,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        color: Colors.white,
        surfaceTintColor: blueLight,
      ),
    );
  }

  // ── Dark Theme ────────────────────────────────────────────────────────────
  static ThemeData get darkTheme {
    const colorScheme = ColorScheme(
      brightness: Brightness.dark,
      primary: blueLight,
      onPrimary: Color(0xFF003C8F),
      primaryContainer: primaryBlue,
      onPrimaryContainer: Color(0xFFBBDEFB),
      secondary: blueAccent,
      onSecondary: Colors.black,
      secondaryContainer: Color(0xFF1A237E),
      onSecondaryContainer: Color(0xFFBBDEFB),
      tertiary: Color(0xFF7986CB), // Indigo 300
      onTertiary: Color(0xFF1A237E),
      tertiaryContainer: Color(0xFF283593),
      onTertiaryContainer: Color(0xFFC5CAE9),
      error: Color(0xFFCF6679),
      onError: Color(0xFF601020),
      errorContainer: Color(0xFF8C1D30),
      onErrorContainer: Color(0xFFF9DEDC),
      surface: darkBackground,
      onSurface: Color(0xFFE3E8FF),
      surfaceContainerHighest: Color(0xFF141B2D),
      onSurfaceVariant: Color(0xFFBEC6E0),
      outline: Color(0xFF8890A8),
      outlineVariant: Color(0xFF394060),
      shadow: Colors.black,
      scrim: Colors.black,
      inverseSurface: Color(0xFFE3E8FF),
      onInverseSurface: Color(0xFF2E3147),
      inversePrimary: primaryBlue,
      surfaceTint: blueLight,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: darkBackground,
      textTheme: _robotoTextTheme(Brightness.dark),
      appBarTheme: AppBarTheme(
        backgroundColor: darkBackground,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: true,
        systemOverlayStyle: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.light, // white icons on dark
          statusBarBrightness: Brightness.dark,      // iOS
        ),
        titleTextStyle: GoogleFonts.roboto(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: Colors.white,
        ),
        iconTheme: const IconThemeData(color: Colors.white),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: blueLight,
          foregroundColor: const Color(0xFF003C8F),
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: blueLight,
          foregroundColor: const Color(0xFF003C8F),
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: blueLight,
          side: const BorderSide(color: blueLight),
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: blueLight,
          textStyle: GoogleFonts.roboto(fontWeight: FontWeight.w600),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border:
            OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: blueLight, width: 2),
        ),
        labelStyle: GoogleFonts.roboto(color: blueLight),
        prefixIconColor: blueLight,
      ),
      chipTheme: ChipThemeData(
        backgroundColor: const Color(0xFF1A237E),
        labelStyle: GoogleFonts.roboto(color: blueLight),
        side: BorderSide.none,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: blueLight,
        foregroundColor: Color(0xFF003C8F),
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: primaryBlue,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: blueLight);
          }
          return IconThemeData(color: Colors.grey.shade600);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return GoogleFonts.roboto(
                fontWeight: FontWeight.w600,
                color: blueLight,
                fontSize: 12);
          }
          return GoogleFonts.roboto(
              color: Colors.grey.shade600, fontSize: 12);
        }),
      ),
      cardTheme: CardThemeData(
        elevation: 2,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        color: const Color(0xFF111827),
        surfaceTintColor: primaryBlue,
      ),
    );
  }
}
