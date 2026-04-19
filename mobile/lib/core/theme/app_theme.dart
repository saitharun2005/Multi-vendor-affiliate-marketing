import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  static const String fontFamily = 'Poppins';

  // Legacy color names kept for compatibility with existing screens.
  static const Color primaryBlue = Color(0xFF3464FF);
  static const Color blueDark = Color(0xFF1F3CA6);
  static const Color blueLight = Color(0xFF96ADFF);
  static const Color blueAccent = Color(0xFF4B74FF);
  static const Color indigoSurface = Color(0xFF111938);

  static const Color darkBackground = Color(0xFF0D1328);
  static const Color lightBackground = Color(0xFFF7F9FF);

  static const Color coral = Color(0xFFFF6B1A);
  static const Color navy = Color(0xFF141B2F);

  static const LinearGradient primaryGradient = LinearGradient(
    colors: [Color(0xFFFF8A3D), Color(0xFFFF6B1A)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient glassGradient = LinearGradient(
    colors: [Color(0x24FFFFFF), Color(0x12FFFFFF)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient lightGradient = LinearGradient(
    colors: [Color(0xFF0D1328), Color(0xFF101938), Color(0xFF0B1224)],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  static TextStyle gilroy({
    Color? color,
    double? fontSize,
    FontWeight? fontWeight,
    double? height,
    double? letterSpacing,
  }) {
    return GoogleFonts.poppins(
      color: color,
      fontSize: fontSize,
      fontWeight: fontWeight,
      height: height,
      letterSpacing: letterSpacing,
    );
  }

  static TextStyle get headingStyle =>
      gilroy(fontWeight: FontWeight.w700, fontSize: 24, letterSpacing: 0.1);

  static TextStyle get bodyStyle =>
      gilroy(fontWeight: FontWeight.w500, fontSize: 16, letterSpacing: 0.1);

  static TextTheme _textTheme(Brightness brightness) {
    final ThemeData base = ThemeData(brightness: brightness);
    final Color displayColor = brightness == Brightness.dark
        ? Colors.white
        : const Color(0xFF12172B);
    final Color bodyColor = brightness == Brightness.dark
        ? const Color(0xFFD8E0FF)
        : const Color(0xFF2C334A);

    return GoogleFonts.poppinsTextTheme(base.textTheme)
        .apply(
          displayColor: displayColor,
          bodyColor: bodyColor,
        )
        .copyWith(
          headlineLarge: gilroy(
            fontSize: 32,
            fontWeight: FontWeight.w800,
            color: displayColor,
            letterSpacing: -0.4,
          ),
          headlineMedium: gilroy(
            fontSize: 26,
            fontWeight: FontWeight.w700,
            color: displayColor,
            letterSpacing: -0.2,
          ),
          titleLarge: gilroy(
            fontSize: 20,
            fontWeight: FontWeight.w700,
            color: displayColor,
          ),
          titleMedium: gilroy(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: displayColor,
          ),
          bodyLarge: gilroy(
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: bodyColor,
            height: 1.35,
          ),
          bodyMedium: gilroy(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: bodyColor,
            height: 1.35,
          ),
          labelLarge: gilroy(
            fontSize: 14,
            fontWeight: FontWeight.w700,
            color: displayColor,
          ),
          labelMedium: gilroy(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: bodyColor,
          ),
        );
  }

  static ThemeData get lightTheme {
    const ColorScheme colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: blueAccent,
      onPrimary: Colors.white,
      primaryContainer: Color(0xFFDDE6FF),
      onPrimaryContainer: Color(0xFF1A2E84),
      secondary: coral,
      onSecondary: Colors.white,
      secondaryContainer: Color(0xFFFFE2D2),
      onSecondaryContainer: Color(0xFF8A3600),
      tertiary: Color(0xFF4D74F5),
      onTertiary: Colors.white,
      tertiaryContainer: Color(0xFFDCE5FF),
      onTertiaryContainer: Color(0xFF21378C),
      error: Color(0xFFB3261E),
      onError: Colors.white,
      errorContainer: Color(0xFFF9DEDC),
      onErrorContainer: Color(0xFF410E0B),
      surface: Colors.white,
      onSurface: Color(0xFF141B2F),
      surfaceContainerHighest: Color(0xFFF1F4FF),
      onSurfaceVariant: Color(0xFF57607E),
      outline: Color(0xFF8C95B3),
      outlineVariant: Color(0xFFC7CEE3),
      shadow: Colors.black54,
      scrim: Colors.black54,
      inverseSurface: Color(0xFF2B334E),
      onInverseSurface: Color(0xFFEFF2FF),
      inversePrimary: blueLight,
      surfaceTint: blueAccent,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: lightBackground,
      textTheme: _textTheme(Brightness.light),
      appBarTheme: AppBarTheme(
        backgroundColor: colorScheme.surface,
        foregroundColor: colorScheme.onSurface,
        elevation: 0,
        centerTitle: true,
        systemOverlayStyle: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.dark,
          statusBarBrightness: Brightness.light,
        ),
        titleTextStyle: gilroy(
          fontSize: 20,
          fontWeight: FontWeight.w700,
          color: colorScheme.onSurface,
        ),
        iconTheme: const IconThemeData(color: blueAccent),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: blueAccent,
          foregroundColor: Colors.white,
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: blueAccent,
          foregroundColor: Colors.white,
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: blueAccent,
          side: const BorderSide(color: blueAccent),
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: blueAccent,
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: blueAccent, width: 2),
        ),
        labelStyle: gilroy(color: blueAccent, fontWeight: FontWeight.w600),
        hintStyle: gilroy(color: colorScheme.onSurfaceVariant),
        prefixIconColor: blueAccent,
      ),
      chipTheme: ChipThemeData(
        backgroundColor: const Color(0xFFEAF0FF),
        labelStyle: gilroy(color: blueDark, fontWeight: FontWeight.w600),
        side: BorderSide.none,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: coral,
        foregroundColor: Colors.white,
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: const Color(0xFFDCE6FF),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: blueAccent);
          }
          return const IconThemeData(color: Color(0xFF7A839F));
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return gilroy(
              fontWeight: FontWeight.w700,
              color: blueAccent,
              fontSize: 12,
            );
          }
          return gilroy(
            color: const Color(0xFF7A839F),
            fontSize: 12,
            fontWeight: FontWeight.w600,
          );
        }),
      ),
      cardTheme: CardThemeData(
        elevation: 1.5,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        color: Colors.white,
        surfaceTintColor: colorScheme.surfaceTint,
      ),
    );
  }

  static ThemeData get darkTheme {
    const ColorScheme colorScheme = ColorScheme(
      brightness: Brightness.dark,
      primary: blueAccent,
      onPrimary: Colors.white,
      primaryContainer: Color(0xFF223375),
      onPrimaryContainer: Color(0xFFE2E9FF),
      secondary: coral,
      onSecondary: Colors.white,
      secondaryContainer: Color(0xFF5D2A00),
      onSecondaryContainer: Color(0xFFFFE1CE),
      tertiary: Color(0xFF86A1FF),
      onTertiary: Color(0xFF15296D),
      tertiaryContainer: Color(0xFF243A84),
      onTertiaryContainer: Color(0xFFE4EBFF),
      error: Color(0xFFFFB4AB),
      onError: Color(0xFF690005),
      errorContainer: Color(0xFF93000A),
      onErrorContainer: Color(0xFFFFDAD6),
      surface: darkBackground,
      onSurface: Color(0xFFE8EEFF),
      surfaceContainerHighest: Color(0xFF161F3D),
      onSurfaceVariant: Color(0xFFB5C0E8),
      outline: Color(0xFF7680A5),
      outlineVariant: Color(0xFF2C3555),
      shadow: Colors.black,
      scrim: Colors.black,
      inverseSurface: Color(0xFFE7ECFF),
      onInverseSurface: Color(0xFF1A213D),
      inversePrimary: blueLight,
      surfaceTint: blueAccent,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: darkBackground,
      textTheme: _textTheme(Brightness.dark),
      appBarTheme: AppBarTheme(
        backgroundColor: darkBackground,
        foregroundColor: colorScheme.onSurface,
        elevation: 0,
        centerTitle: true,
        systemOverlayStyle: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.light,
          statusBarBrightness: Brightness.dark,
        ),
        titleTextStyle: gilroy(
          fontSize: 20,
          fontWeight: FontWeight.w700,
          color: colorScheme.onSurface,
        ),
        iconTheme: const IconThemeData(color: Color(0xFFE8EEFF)),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: coral,
          foregroundColor: Colors.white,
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: coral,
          foregroundColor: Colors.white,
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: const Color(0xFFD5DFFF),
          side: const BorderSide(color: Color(0xFF4A5B90)),
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: const Color(0xFFDDE5FF),
          textStyle: gilroy(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: blueAccent, width: 2),
        ),
        labelStyle: gilroy(
          color: const Color(0xFFD5DEFF),
          fontWeight: FontWeight.w600,
        ),
        hintStyle: gilroy(color: const Color(0xFF9BA7D5)),
        prefixIconColor: const Color(0xFFB4C2F6),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: const Color(0xFF182447),
        labelStyle: gilroy(
          color: const Color(0xFFE1E8FF),
          fontWeight: FontWeight.w600,
        ),
        side: BorderSide.none,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: coral,
        foregroundColor: Colors.white,
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: const Color(0xFF243774),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: Colors.white);
          }
          return const IconThemeData(color: Color(0xFFA8B3DB));
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return gilroy(
              fontWeight: FontWeight.w700,
              color: Colors.white,
              fontSize: 12,
            );
          }
          return gilroy(
            color: const Color(0xFFA8B3DB),
            fontSize: 12,
            fontWeight: FontWeight.w600,
          );
        }),
      ),
      cardTheme: CardThemeData(
        elevation: 1,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        color: const Color(0xFF141D3D),
        surfaceTintColor: colorScheme.surfaceTint,
      ),
    );
  }
}
