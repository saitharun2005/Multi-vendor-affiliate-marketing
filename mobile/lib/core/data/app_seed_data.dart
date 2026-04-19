import 'package:mobile/features/channels/data/channel_model.dart';
import 'package:mobile/features/deals/data/deal_model.dart';

class AppSeedData {
  static final List<Deal> featuredDeals = <Deal>[
    Deal(
      id: 'seed-1',
      title: 'Samsung Galaxy S24 5G AI Smartphone',
      price: '48900',
      profitLink: 'https://www.amazon.in/s?k=Samsung+Galaxy+S24',
      imageUrl:
          'https://placehold.co/600x600/111A36/FFFFFF?text=Galaxy+S24',
      platform: 'amazon',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(hours: 2)),
    ),
    Deal(
      id: 'seed-2',
      title: 'Apple iPhone 15 128GB',
      price: '62999',
      profitLink: 'https://www.flipkart.com/search?q=iphone%2015',
      imageUrl:
          'https://placehold.co/600x600/111A36/FFFFFF?text=iPhone+15',
      platform: 'flipkart',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(hours: 5)),
    ),
    Deal(
      id: 'seed-3',
      title: 'Snitch Men Indigo Plain Bootcut Casual Jeans',
      price: '1799',
      profitLink: 'https://www.nykaa.com/search/result/?q=snitch%20jeans',
      imageUrl: 'https://placehold.co/600x600/111A36/FFFFFF?text=Jeans',
      platform: 'nykaa',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(hours: 9)),
    ),
    Deal(
      id: 'seed-4',
      title: 'ECOVACS DEEBOT N30 Plus Robot Vacuum & Mop',
      price: '29999',
      profitLink: 'https://www.amazon.in/s?k=deebot+n30+plus',
      imageUrl:
          'https://placehold.co/600x600/111A36/FFFFFF?text=Robot+Vacuum',
      platform: 'amazon',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(hours: 11)),
    ),
    Deal(
      id: 'seed-5',
      title: 'Sony WH-1000XM5 Wireless Headphones',
      price: '24990',
      profitLink: 'https://www.reliancedigital.in/search?q=sony%20xm5',
      imageUrl:
          'https://placehold.co/600x600/111A36/FFFFFF?text=Sony+XM5',
      platform: 'reliance digital',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(hours: 14)),
    ),
    Deal(
      id: 'seed-6',
      title: 'Acer Nitro V Gaming Laptop RTX 4050',
      price: '75990',
      profitLink: 'https://www.amazon.in/s?k=acer+nitro+v+rtx+4050',
      imageUrl:
          'https://placehold.co/600x600/111A36/FFFFFF?text=Nitro+V',
      platform: 'amazon',
      isPremium: false,
      username: 'DealDrop',
      createdAt: DateTime.now().subtract(const Duration(days: 1)),
    ),
  ];

  static final List<Channel> channels = <Channel>[
    Channel(
      id: 'seed-channel-1',
      name: 'mruh',
      description: 'qwerty',
      createdBy: 'seed',
      creatorUsername: 'DealDrop',
      subscriberCount: 3,
      dealCount: 14,
      isSubscribed: true,
      createdAt: DateTime.now().subtract(const Duration(days: 8)),
    ),
    Channel(
      id: 'seed-channel-2',
      name: 'Malla Reddy University',
      description: 'posting deals very deal every minute every sec',
      createdBy: 'seed',
      creatorUsername: 'DealDrop',
      subscriberCount: 3,
      dealCount: 5,
      isSubscribed: true,
      createdAt: DateTime.now().subtract(const Duration(days: 4)),
    ),
    Channel(
      id: 'seed-channel-3',
      name: 'Budget Mobiles',
      description: 'Top phone picks under 20k, 30k, and 50k',
      createdBy: 'seed',
      creatorUsername: 'DealDrop',
      subscriberCount: 21,
      dealCount: 18,
      isSubscribed: false,
      createdAt: DateTime.now().subtract(const Duration(days: 2)),
    ),
    Channel(
      id: 'seed-channel-4',
      name: 'Laptop Loot',
      description: 'Gaming and creator laptop alerts from top stores',
      createdBy: 'seed',
      creatorUsername: 'DealDrop',
      subscriberCount: 12,
      dealCount: 9,
      isSubscribed: false,
      createdAt: DateTime.now().subtract(const Duration(days: 1)),
    ),
  ];

  static List<String> get aiCategories => const <String>[
    'mobiles',
    'laptops',
    'audio',
    'fashion',
    'home',
    'appliances',
  ];

  static List<String> get aiBrands => const <String>[
    'Apple',
    'Samsung',
    'OnePlus',
    'Sony',
    'Acer',
    'Snitch',
    'Nike',
    'Boat',
  ];
}
