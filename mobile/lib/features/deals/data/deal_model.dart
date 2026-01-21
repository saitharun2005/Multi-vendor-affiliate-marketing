class Deal {
  final String id;
  final String title;
  final String price;
  final String profitLink;
  final String imageUrl;
  final String platform;
  final bool isPremium;

  Deal({
    required this.id,
    required this.title,
    required this.price,
    required this.profitLink,
    required this.imageUrl,
    required this.platform,
    required this.isPremium,
  });

  factory Deal.fromMap(Map<String, dynamic> map) {
    return Deal(
      id: map['id'] ?? '',
      title: map['title'] ?? '',
      price: map['price'] ?? '',
      profitLink: map['profit_link'] ?? '',
      imageUrl: map['image_url'] ?? '',
      platform: map['platform'] ?? 'other',
      isPremium: map['is_premium'] ?? false,
    );
  }
}
