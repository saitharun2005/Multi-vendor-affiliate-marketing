class AppConfig {
  // Toggle this to false when testing on physical device or pointing to production
  static const bool useLocalHost = false;

  // Local development URL (10.0.2.2 is for Android Emulator mapping to localhost)
  static const String localBaseUrl = 'http://10.0.2.2:8000';

  // Production URL - UPDATE THIS AFTER RENDER DEPLOYMENT
  static const String productionBaseUrl = 'https://dealdrop-backend-5jdk.onrender.com';

  static String get baseUrl => useLocalHost ? localBaseUrl : productionBaseUrl;
  
  static String get aiApiUrl => '$baseUrl/api/ai';
}
