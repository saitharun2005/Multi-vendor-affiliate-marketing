class Deal {
  final String id;
  final String title;
  final String price;
  final String profitLink;
  final String imageUrl;
  final String platform;
  final bool isPremium;
  final String? postedBy;
  final String? username;
  final DateTime? createdAt;

  Deal({
    required this.id,
    required this.title,
    required this.price,
    required this.profitLink,
    required this.imageUrl,
    required this.platform,
    required this.isPremium,
    this.postedBy,
    this.username,
    this.createdAt,
  });

  factory Deal.fromMap(Map<String, dynamic> map) {
    final createdAtRaw = map['created_at'];
    final parsedCreatedAt = createdAtRaw == null
        ? null
        : DateTime.tryParse(createdAtRaw.toString())?.toLocal();

    return Deal(
      id: map['id'] ?? '',
      title: map['title'] ?? '',
      price: map['price'] ?? '',
      profitLink: map['profit_link'] ?? '',
      imageUrl: map['image_url'] ?? '',
      platform: map['platform'] ?? 'other',
      isPremium: map['is_premium'] ?? false,
      postedBy: map['posted_by']?.toString(),
      username: map['username']?.toString() ?? map['added_by']?.toString(),
      createdAt: parsedCreatedAt,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'price': price,
      'profit_link': profitLink,
      'image_url': imageUrl,
      'platform': platform,
      'is_premium': isPremium,
      if (postedBy != null) 'posted_by': postedBy,
      if (username != null) 'username': username,
      'created_at': (createdAt ?? DateTime.now()).toIso8601String(),
    };
  }
}
