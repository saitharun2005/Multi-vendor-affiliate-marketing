import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/data/auth_service.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isLoading = false;
  final AuthService _authService = AuthService();

  Future<void> _handleGoogleLogin() async {
    setState(() => _isLoading = true);

    final user = await _authService.signInWithGoogle();

    if (mounted) {
      setState(() => _isLoading = false);
      if (user == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Google Sign-In failed or cancelled')),
        );
      }
      // If success, MainLayout's StreamBuilder will automatically handle navigation
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Spacer(),

                // Logo/Icon
                Center(
                  child: Container(
                    width: 80,
                    height: 80,
                    decoration: BoxDecoration(
                      color: AppTheme.coral.withOpacity(0.1),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.flash_on,
                      color: AppTheme.coral,
                      size: 40,
                    ),
                  ),
                ),
                const SizedBox(height: 24),

                Text(
                  "Welcome to DealDrop",
                  textAlign: TextAlign.center,
                  style: GoogleFonts.roboto(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  "Sign in to access your profile and saved deals",
                  textAlign: TextAlign.center,
                  style: GoogleFonts.roboto(
                    color: Colors.white70,
                    fontSize: 16,
                  ),
                ),

                const Spacer(),

                if (_isLoading)
                  const Center(
                    child: CircularProgressIndicator(color: AppTheme.coral),
                  )
                else
                  ElevatedButton.icon(
                    onPressed: _handleGoogleLogin,
                    icon: Image.network(
                      'https://authjs.dev/img/providers/google.svg',
                      height: 24,
                      width: 24,
                      errorBuilder: (ctx, _, __) =>
                          const Icon(Icons.login, color: Colors.white),
                    ),
                    label: Text(
                      "Continue with Google",
                      style: GoogleFonts.roboto(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: Colors.white,
                      ),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primaryBlue,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),

                const SizedBox(height: 32),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
