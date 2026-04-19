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
  final String? channelId;
  final String? channelName;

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
    this.channelId,
    this.channelName,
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
      channelId: map['channel_id']?.toString(),
      channelName: map['channel_name']?.toString() ?? 
                   (map['channels'] != null ? map['channels']['name']?.toString() : null),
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
      if (channelId != null) 'channel_id': channelId,
      if (channelName != null) 'channel_name': channelName,
    };
  }

  Deal copyWith({
    String? id,
    String? title,
    String? price,
    String? profitLink,
    String? imageUrl,
    String? platform,
    bool? isPremium,
    String? postedBy,
    String? username,
    DateTime? createdAt,
    String? channelId,
    String? channelName,
  }) {
    return Deal(
      id: id ?? this.id,
      title: title ?? this.title,
      price: price ?? this.price,
      profitLink: profitLink ?? this.profitLink,
      imageUrl: imageUrl ?? this.imageUrl,
      platform: platform ?? this.platform,
      isPremium: isPremium ?? this.isPremium,
      postedBy: postedBy ?? this.postedBy,
      username: username ?? this.username,
      createdAt: createdAt ?? this.createdAt,
      channelId: channelId ?? this.channelId,
      channelName: channelName ?? this.channelName,
    );
  }
}

