import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _priceAlerts = true;
  bool _promoNotifications = true;
  bool _darkMode = true;
  String _currency = 'INR';

  @override
  void initState() {
    super.initState();
    _loadPrefs();
  }

  Future<void> _loadPrefs() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _priceAlerts = prefs.getBool('settings_price_alerts') ?? true;
      _promoNotifications = prefs.getBool('settings_promos') ?? true;
      _darkMode = prefs.getBool('settings_dark_mode') ?? true;
      _currency = prefs.getString('settings_currency') ?? 'INR';
    });
  }

  Future<void> _updateBool(String key, bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(key, value);
  }

  Future<void> _updateString(String key, String value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(key, value);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.lightGradient),
        child: SafeArea(
          child: Column(
            children: [
              AppBar(
                title: const Text('Settings'),
                backgroundColor: Colors.transparent,
                elevation: 0,
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _sectionHeader('Alerts'),
                      _switchTile(
                        title: 'Price Alerts',
                        subtitle: 'Notify me when tracked items drop in price',
                        value: _priceAlerts,
                        onChanged: (v) {
                          setState(() => _priceAlerts = v);
                          _updateBool('settings_price_alerts', v);
                        },
                      ),
                      _switchTile(
                        title: 'Promotions & recommendations',
                        subtitle: 'Occasional top picks and big sales',
                        value: _promoNotifications,
                        onChanged: (v) {
                          setState(() => _promoNotifications = v);
                          _updateBool('settings_promos', v);
                        },
                      ),
                      const SizedBox(height: 24),
                      _sectionHeader('Display'),
                      _switchTile(
                        title: 'Dark Mode',
                        subtitle: 'Use dark theme in the app',
                        value: _darkMode,
                        onChanged: (v) {
                          setState(() => _darkMode = v);
                          _updateBool('settings_dark_mode', v);
                        },
                      ),
                      const SizedBox(height: 12),
                      _card(
                        child: ListTile(
                          title: Text(
                            'Currency',
                            style: GoogleFonts.roboto(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          subtitle: Text(
                            'Currently: $_currency',
                            style: GoogleFonts.roboto(
                              color: Colors.white70,
                              fontSize: 12,
                            ),
                          ),
                          trailing: DropdownButton<String>(
                            value: _currency,
                            dropdownColor: const Color(0xFF141B2D),
                            underline: const SizedBox.shrink(),
                            style: GoogleFonts.roboto(
                              color: Colors.white,
                              fontSize: 13,
                            ),
                            items: const [
                              DropdownMenuItem(
                                value: 'INR',
                                child: Text('INR (₹)'),
                              ),
                              DropdownMenuItem(
                                value: 'USD',
                                child: Text('USD (\$)'),
                              ),
                              DropdownMenuItem(
                                value: 'EUR',
                                child: Text('EUR (€)'),
                              ),
                            ],
                            onChanged: (v) {
                              if (v == null) return;
                              setState(() => _currency = v);
                              _updateString('settings_currency', v);
                            },
                          ),
                        ),
                      ),
                      const SizedBox(height: 24),
                      _sectionHeader('Account & legal'),
                      _simpleTile(
                        icon: Icons.person_outline,
                        title: 'Profile & addresses',
                        subtitle: 'Manage your personal info and shipping details',
                        onTap: () {},
                      ),
                      _simpleTile(
                        icon: Icons.lock_outline,
                        title: 'Privacy & security',
                        subtitle: 'Sign-in options and data controls',
                        onTap: () {},
                      ),
                      _simpleTile(
                        icon: Icons.description_outlined,
                        title: 'Terms & policies',
                        subtitle: 'View terms of use, privacy and affiliate policy',
                        onTap: () {},
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _sectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Text(
        title,
        style: GoogleFonts.roboto(
          color: AppTheme.coral,
          fontSize: 14,
          fontWeight: FontWeight.bold,
          letterSpacing: 1.0,
        ),
      ),
    );
  }

  Widget _switchTile({
    required String title,
    String? subtitle,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return _card(
      child: SwitchListTile(
        value: value,
        onChanged: onChanged,
        activeColor: AppTheme.coral,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 2),
        title: Text(
          title,
          style: GoogleFonts.roboto(
            color: Colors.white,
            fontSize: 15,
            fontWeight: FontWeight.w600,
          ),
        ),
        subtitle: subtitle != null
            ? Text(
                subtitle,
                style: GoogleFonts.roboto(
                  color: Colors.white70,
                  fontSize: 12,
                ),
              )
            : null,
      ),
    );
  }

  Widget _simpleTile({
    required IconData icon,
    required String title,
    String? subtitle,
    required VoidCallback onTap,
  }) {
    return _card(
      child: ListTile(
        onTap: onTap,
        leading: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: Colors.white.withOpacity(0.08),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, color: Colors.white70, size: 20),
        ),
        title: Text(
          title,
          style: GoogleFonts.roboto(
            color: Colors.white,
            fontSize: 15,
            fontWeight: FontWeight.w600,
          ),
        ),
        subtitle: subtitle != null
            ? Text(
                subtitle,
                style: GoogleFonts.roboto(
                  color: Colors.white70,
                  fontSize: 12,
                ),
              )
            : null,
        trailing: const Icon(
          Icons.arrow_forward_ios,
          color: Colors.white38,
          size: 16,
        ),
      ),
    );
  }

  Widget _card({required Widget child}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF141B2D),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.08)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.22),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: child,
    );
  }
}

