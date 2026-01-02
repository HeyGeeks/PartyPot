'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Calendar, ShoppingBag, LogOut, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { clearAuthCookie, getAuthToken } from '@/lib/auth';
import Link from 'next/link';

interface Event {
    _id: string;
    name: string;
    products: any[];
    createdAt: string;
}

interface Order {
    _id: string;
    userName: string;
    items: any[];
    isPaid: boolean;
    eventId: { _id: string; name: string; createdAt: string };
}

export default function DashboardPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [events, setEvents] = useState<Event[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const token = getAuthToken();
        if (!token) {
            router.push('/login');
            return;
        }
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [eventsRes, ordersRes] = await Promise.all([
                fetch('/api/users/events'),
                fetch('/api/users/orders')
            ]);

            const eventsData = await eventsRes.json();
            const ordersData = await ordersRes.json();

            if (eventsData.success) setEvents(eventsData.data);
            if (ordersData.success) setOrders(ordersData.data);
        } catch (error) {
            console.error('Failed to fetch data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        clearAuthCookie();
        toast.success('Logged out successfully');
        router.push('/login');
    };

    const copyEventLink = (eventId: string) => {
        const url = `${window.location.origin}/event/${eventId}`;
        navigator.clipboard.writeText(url);
        toast.success('Event link copied!');
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin text-neutral-400" /></div>;

    return (
        <div className="min-h-screen bg-neutral-50 p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-neutral-900">Dashboard</h1>
                        <p className="text-neutral-500">Manage your events and orders</p>
                    </div>
                    <div className="flex gap-2">
                        <Link href="/">
                            <Button className="bg-indigo-600 hover:bg-indigo-700">
                                <Plus className="w-4 h-4 mr-2" /> Create Event
                            </Button>
                        </Link>
                        <Button variant="outline" onClick={handleLogout}>
                            <LogOut className="w-4 h-4 mr-2" /> Logout
                        </Button>
                    </div>
                </div>

                {/* My Events */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <Calendar className="w-5 h-5 text-indigo-600" />
                        <h2 className="text-2xl font-bold text-neutral-800">My Events</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {events.length === 0 ? (
                            <Card className="col-span-full">
                                <CardContent className="py-12 text-center text-neutral-500">
                                    No events created yet. Create your first event to get started!
                                </CardContent>
                            </Card>
                        ) : (
                            events.map((event) => (
                                <Card key={event._id} className="hover:shadow-lg transition-all">
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span>{event.name}</span>
                                        </CardTitle>
                                        <CardDescription>
                                            {new Date(event.createdAt).toLocaleDateString()}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <p className="text-sm text-neutral-600">{event.products.length} menu items</p>
                                        <div className="flex gap-2">
                                            <Link href={`/event/${event._id}/admin`} className="flex-1">
                                                <Button variant="outline" className="w-full" size="sm">
                                                    Manage
                                                </Button>
                                            </Link>
                                            <Button variant="ghost" size="sm" onClick={() => copyEventLink(event._id)}>
                                                <Copy className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                </div>

                {/* My Orders */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <ShoppingBag className="w-5 h-5 text-green-600" />
                        <h2 className="text-2xl font-bold text-neutral-800">My Orders</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {orders.length === 0 ? (
                            <Card className="col-span-full">
                                <CardContent className="py-12 text-center text-neutral-500">
                                    No orders yet. Join an event to place your first order!
                                </CardContent>
                            </Card>
                        ) : (
                            orders.map((order) => (
                                <Card key={order._id} className="hover:shadow-lg transition-all">
                                    <CardHeader>
                                        <CardTitle className="text-lg">{order.eventId?.name || 'Event'}</CardTitle>
                                        <CardDescription>
                                            {order.eventId?.createdAt && new Date(order.eventId.createdAt).toLocaleDateString()}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div className="text-sm">
                                            {order.items.map((item: any, i: number) => (
                                                <div key={i} className="text-neutral-600">
                                                    {item.quantity}x {item.productName}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.isPaid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {order.isPaid ? 'Paid' : 'Pending'}
                                            </span>
                                        </div>
                                        <Link href={`/event/${order.eventId._id}`}>
                                            <Button variant="outline" size="sm" className="w-full mt-2">
                                                View Details
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
