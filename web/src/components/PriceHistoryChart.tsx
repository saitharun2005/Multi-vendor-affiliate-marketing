import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';
import type { PriceChartData } from '../types';

interface PriceHistoryChartProps {
    data: PriceChartData[];
    currency?: string;
    height?: number;
}

export const PriceHistoryChart = ({ data, currency = '₹', height = 300 }: PriceHistoryChartProps) => {
    if (!data || data.length === 0) {
        return (
            <div className={`flex items-center justify-center bg-gray-50 rounded-lg border border-dashed border-gray-300`} style={{ height }}>
                <p className="text-gray-500">No price history available</p>
            </div>
        );
    }

    // Sort data by date just in case
    const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate min/max for Y-axis domain padding
    const prices = sortedData.map(d => d.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const padding = (maxPrice - minPrice) * 0.1; // 10% padding

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return `${date.getDate()}/${date.getMonth() + 1}`;
    };

    const formatTooltipDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    return (
        <div style={{ height, width: '100%' }}>
            <ResponsiveContainer>
                <LineChart data={sortedData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDate}
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                    />
                    <YAxis
                        tickFormatter={(value) => `${currency}${value}`}
                        domain={[minPrice - padding, maxPrice + padding]}
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={false}
                        tickLine={false}
                        dx={-10}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E5E7EB',
                            borderRadius: '0.5rem',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                        labelStyle={{ color: '#374151', marginBottom: '0.25rem' }}
                        formatter={(value: number) => [`${currency}${value.toLocaleString()}`, 'Price']}
                        labelFormatter={formatTooltipDate}
                    />
                    <Line
                        type="monotone"
                        dataKey="price"
                        stroke="#2563EB"
                        strokeWidth={2}
                        dot={{ r: 4, fill: '#2563EB', strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: '#1D4ED8', stroke: '#EFF6FF', strokeWidth: 4 }}
                    />
                    {/* Add reference line for lowest price */}
                    <ReferenceLine
                        y={minPrice}
                        stroke="#10B981"
                        strokeDasharray="3 3"
                        label={{
                            value: 'Lowest',
                            position: 'right',
                            fill: '#10B981',
                            fontSize: 10
                        }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};
