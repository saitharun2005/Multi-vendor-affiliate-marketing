"""
Price Tracking Service

This service handles:
1. Price history storage and retrieval
2. Price trend analysis
3. Price drop detection
4. Alert triggering
"""

from typing import List, Dict, Optional, Tuple
from datetime import datetime, timedelta
from statistics import mean, median


class PriceTracker:
    """Service for tracking and analyzing product prices."""
    
    @staticmethod
    def calculate_price_trend(
        price_history: List[Dict],
        days: int = 30
    ) -> Dict:
        """
        Calculate price trend statistics.
        
        Args:
            price_history: List of price records with 'price' and 'recorded_at'
            days: Number of days to analyze (default 30)
            
        Returns:
            Dictionary with trend statistics
        """
        if not price_history:
            return {
                'current_price': None,
                'lowest_price': None,
                'highest_price': None,
                'average_price': None,
                'median_price': None,
                'trend': 'stable',
                'change_percentage': 0.0
            }
        
        # Sort by date
        sorted_history = sorted(
            price_history,
            key=lambda x: x['recorded_at'],
            reverse=True
        )
        
        # Filter by date range
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        recent_history = [
            h for h in sorted_history
            if datetime.fromisoformat(h['recorded_at'].replace('Z', '+00:00')) >= cutoff_date
        ]
        
        if not recent_history:
            recent_history = sorted_history[:10]  # Fallback to last 10 records
        
        prices = [h['price'] for h in recent_history if h.get('is_available', True)]
        
        if not prices:
            return {
                'current_price': None,
                'lowest_price': None,
                'highest_price': None,
                'average_price': None,
                'median_price': None,
                'trend': 'unavailable',
                'change_percentage': 0.0
            }
        
        current_price = prices[0]
        lowest_price = min(prices)
        highest_price = max(prices)
        average_price = mean(prices)
        median_price = median(prices)
        
        # Calculate trend
        if len(prices) >= 2:
            old_avg = mean(prices[-5:]) if len(prices) >= 5 else prices[-1]
            new_avg = mean(prices[:5]) if len(prices) >= 5 else prices[0]
            
            change_percentage = ((new_avg - old_avg) / old_avg) * 100
            
            if change_percentage < -5:
                trend = 'decreasing'
            elif change_percentage > 5:
                trend = 'increasing'
            else:
                trend = 'stable'
        else:
            trend = 'stable'
            change_percentage = 0.0
        
        return {
            'current_price': current_price,
            'lowest_price': lowest_price,
            'highest_price': highest_price,
            'average_price': round(average_price, 2),
            'median_price': median_price,
            'trend': trend,
            'change_percentage': round(change_percentage, 2),
            'data_points': len(prices)
        }
    
    @staticmethod
    def detect_price_drop(
        current_price: float,
        price_history: List[Dict],
        threshold_percentage: float = 10.0
    ) -> Tuple[bool, Optional[float], Optional[float]]:
        """
        Detect if there's a significant price drop.
        
        Args:
            current_price: Current product price
            price_history: Historical price records
            threshold_percentage: Minimum drop percentage to trigger (default 10%)
            
        Returns:
            Tuple of (is_drop, previous_price, drop_percentage)
        """
        if not price_history or len(price_history) < 2:
            return (False, None, None)
        
        # Get recent average (last 7 days or last 5 records)
        sorted_history = sorted(
            price_history,
            key=lambda x: x['recorded_at'],
            reverse=True
        )
        
        # Exclude the current price from history
        past_prices = [h['price'] for h in sorted_history[1:6] if h.get('is_available', True)]
        
        if not past_prices:
            return (False, None, None)
        
        previous_avg = mean(past_prices)
        drop_percentage = ((previous_avg - current_price) / previous_avg) * 100
        
        is_drop = drop_percentage >= threshold_percentage
        
        return (is_drop, previous_avg, round(drop_percentage, 2))
    
    @staticmethod
    def should_trigger_alert(
        current_price: float,
        target_price: float,
        alert_type: str = 'below'
    ) -> bool:
        """
        Check if price alert should be triggered.
        
        Args:
            current_price: Current product price
            target_price: User's target price
            alert_type: Type of alert ('below', 'above', 'exact')
            
        Returns:
            True if alert should trigger
        """
        if alert_type == 'below':
            return current_price <= target_price
        elif alert_type == 'above':
            return current_price >= target_price
        elif alert_type == 'exact':
            # Within 5% of target
            return abs(current_price - target_price) / target_price <= 0.05
        
        return False
    
    @staticmethod
    def get_best_price(
        product_stores: List[Dict]
    ) -> Optional[Dict]:
        """
        Find the best (lowest) price across all stores.
        
        Args:
            product_stores: List of store records with 'platform', 'current_price', 'url'
            
        Returns:
            Store record with best price or None
        """
        available_stores = [
            s for s in product_stores
            if s.get('is_available', True) and s.get('current_price') is not None
        ]
        
        if not available_stores:
            return None
        
        return min(available_stores, key=lambda x: x['current_price'])
    
    @staticmethod
    def calculate_savings(
        current_price: float,
        comparison_prices: List[float]
    ) -> Dict:
        """
        Calculate potential savings.
        
        Args:
            current_price: Price at current store
            comparison_prices: Prices at other stores
            
        Returns:
            Dictionary with savings information
        """
        if not comparison_prices:
            return {
                'max_savings': 0.0,
                'max_savings_percentage': 0.0,
                'is_best_price': True
            }
        
        max_other_price = max(comparison_prices)
        min_other_price = min(comparison_prices)
        
        savings = max_other_price - current_price
        savings_percentage = (savings / max_other_price) * 100 if max_other_price > 0 else 0
        
        is_best_price = current_price <= min_other_price
        
        return {
            'max_savings': round(savings, 2),
            'max_savings_percentage': round(savings_percentage, 2),
            'is_best_price': is_best_price,
            'cheapest_alternative': round(min_other_price, 2) if not is_best_price else None
        }
    
    @staticmethod
    def format_price_history_for_chart(
        price_history: List[Dict],
        days: int = 30
    ) -> List[Dict]:
        """
        Format price history for frontend chart display.
        
        Args:
            price_history: Raw price history records
            days: Number of days to include
            
        Returns:
            Formatted data for charting
        """
        if not price_history:
            return []
        
        # Filter by date range
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        filtered = [
            h for h in price_history
            if datetime.fromisoformat(h['recorded_at'].replace('Z', '+00:00')) >= cutoff_date
        ]
        
        # Sort by date
        sorted_history = sorted(filtered, key=lambda x: x['recorded_at'])
        
        # Format for chart
        chart_data = []
        for record in sorted_history:
            chart_data.append({
                'date': record['recorded_at'],
                'price': record['price'],
                'platform': record.get('platform', 'unknown'),
                'available': record.get('is_available', True)
            })
        
        return chart_data
    
    @staticmethod
    def get_price_drop_percentage(
        current_price: float,
        original_price: float
    ) -> float:
        """
        Calculate price drop percentage.
        
        Args:
            current_price: Current price
            original_price: Original/previous price
            
        Returns:
            Drop percentage (positive number)
        """
        if original_price == 0:
            return 0.0
        
        drop = ((original_price - current_price) / original_price) * 100
        return round(max(0, drop), 2)  # Return 0 if price increased
    
    @staticmethod
    def is_good_deal(
        current_price: float,
        price_history: List[Dict],
        threshold_percentile: float = 25.0
    ) -> Tuple[bool, str]:
        """
        Determine if current price is a good deal based on history.
        
        Args:
            current_price: Current price
            price_history: Historical prices
            threshold_percentile: Percentile threshold (default 25th percentile)
            
        Returns:
            Tuple of (is_good_deal, reason)
        """
        if not price_history or len(price_history) < 5:
            return (False, "Insufficient price history")
        
        prices = sorted([h['price'] for h in price_history if h.get('is_available', True)])
        
        if not prices:
            return (False, "No available price data")
        
        # Calculate percentile threshold
        index = int(len(prices) * (threshold_percentile / 100))
        threshold_price = prices[index]
        
        lowest_price = prices[0]
        
        if current_price <= threshold_price:
            if current_price == lowest_price:
                return (True, "Lowest price ever")
            else:
                percentage_from_lowest = ((current_price - lowest_price) / lowest_price) * 100
                return (True, f"In bottom {threshold_percentile}% of prices (only {percentage_from_lowest:.1f}% above lowest)")
        
        return (False, f"Price is above {threshold_percentile}th percentile")


class PriceAlertManager:
    """Service for managing price alerts."""
    
    @staticmethod
    def create_alert_notification(
        product: Dict,
        current_price: float,
        target_price: float,
        platform: str
    ) -> Dict:
        """
        Create notification data for price alert.
        
        Args:
            product: Product information
            current_price: Current price that triggered alert
            target_price: User's target price
            platform: Platform where price dropped
            
        Returns:
            Notification data dictionary
        """
        savings = target_price - current_price
        savings_percentage = (savings / target_price) * 100
        
        return {
            'notification_type': 'price_drop',
            'title': f"Price Alert: {product.get('title', 'Product')}",
            'message': f"Price dropped to ₹{current_price:.2f} on {platform.title()} (Target: ₹{target_price:.2f})",
            'data': {
                'product_id': product.get('id'),
                'platform': platform,
                'current_price': current_price,
                'target_price': target_price,
                'savings': round(savings, 2),
                'savings_percentage': round(savings_percentage, 2),
                'product_title': product.get('title'),
                'product_image': product.get('primary_image')
            }
        }
    
    @staticmethod
    def should_resend_alert(
        last_triggered: Optional[datetime],
        cooldown_hours: int = 24
    ) -> bool:
        """
        Check if enough time has passed to resend alert.
        
        Args:
            last_triggered: When alert was last triggered
            cooldown_hours: Minimum hours between alerts
            
        Returns:
            True if alert can be sent again
        """
        if not last_triggered:
            return True
        
        time_since_last = datetime.utcnow() - last_triggered
        return time_since_last >= timedelta(hours=cooldown_hours)
