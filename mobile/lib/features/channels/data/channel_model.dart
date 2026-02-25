class Channel {
  final String id;
  final String name;
  final String? description;
  final String? avatarUrl;
  final String createdBy;
  final String? creatorUsername;
  final int subscriberCount;
  final int dealCount;
  final bool isActive;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final bool isSubscribed;

  Channel({
    required this.id,
    required this.name,
    this.description,
    this.avatarUrl,
    required this.createdBy,
    this.creatorUsername,
    this.subscriberCount = 0,
    this.dealCount = 0,
    this.isActive = true,
    this.createdAt,
    this.updatedAt,
    this.isSubscribed = false,
  });

  factory Channel.fromMap(Map<String, dynamic> map) {
    final createdAtRaw = map['created_at'];
    final updatedAtRaw = map['updated_at'];
    return Channel(
      id: map['id']?.toString() ?? '',
      name: map['name']?.toString() ?? '',
      description: map['description']?.toString(),
      avatarUrl: map['avatar_url']?.toString(),
      createdBy: map['created_by']?.toString() ?? '',
      creatorUsername: map['creator_username']?.toString(),
      subscriberCount: (map['subscriber_count'] is int)
          ? map['subscriber_count'] as int
          : int.tryParse(map['subscriber_count']?.toString() ?? '0') ?? 0,
      dealCount: (map['deal_count'] is int)
          ? map['deal_count'] as int
          : int.tryParse(map['deal_count']?.toString() ?? '0') ?? 0,
      isActive: map['is_active'] == true,
      createdAt: createdAtRaw == null
          ? null
          : DateTime.tryParse(createdAtRaw.toString())?.toLocal(),
      updatedAt: updatedAtRaw == null
          ? null
          : DateTime.tryParse(updatedAtRaw.toString())?.toLocal(),
      isSubscribed: map['is_subscribed'] == true,
    );
  }

  Channel copyWith({
    String? id,
    String? name,
    String? description,
    String? avatarUrl,
    String? createdBy,
    String? creatorUsername,
    int? subscriberCount,
    int? dealCount,
    bool? isActive,
    DateTime? createdAt,
    DateTime? updatedAt,
    bool? isSubscribed,
  }) {
    return Channel(
      id: id ?? this.id,
      name: name ?? this.name,
      description: description ?? this.description,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      createdBy: createdBy ?? this.createdBy,
      creatorUsername: creatorUsername ?? this.creatorUsername,
      subscriberCount: subscriberCount ?? this.subscriberCount,
      dealCount: dealCount ?? this.dealCount,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      isSubscribed: isSubscribed ?? this.isSubscribed,
    );
  }
}
