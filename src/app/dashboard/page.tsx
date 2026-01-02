'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Calendar, ShoppingBag, LogOut, Copy, PartyPopper, ArrowRight, ExternalLink, Users, X } from 'lucide-react';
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
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [profileData, setProfileData] = useState({
        name: '',
        email: '',
        password: ''
    });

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
            const [eventsRes, ordersRes, userRes] = await Promise.all([
                fetch('/api/users/events'),
                fetch('/api/users/orders'),
                fetch('/api/auth/me')
            ]);

            const eventsData = await eventsRes.json();
            const ordersData = await ordersRes.json();
            const userData = await userRes.json();

            if (eventsData.success) setEvents(eventsData.data);
            if (ordersData.success) setOrders(ordersData.data);
            if (userData.success) {
                setUser(userData.data);
                setProfileData({
                    name: userData.data.name,
                    email: userData.data.email,
                    password: ''
                });
            }
        } catch (error) {
            console.error('Failed to fetch data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/users/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileData)
            });
            const data = await res.json();
            if (data.success) {
                toast.success('Profile updated successfully');
                setUser({ ...user, ...data.data });
                setShowProfileModal(false);
                setProfileData(prev => ({ ...prev, password: '' }));
            } else {
                toast.error(data.error || 'Failed to update profile');
            }
        } catch (error) {
            toast.error('Something went wrong');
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

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
            <Loader2 className="animate-spin text-purple-400 w-8 h-8" />
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
            {/* Navbar */}
            <nav className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/70 border-b border-white/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                                <PartyPopper className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                                PartyPot
                            </span>
                        </Link>
                        <div className="flex gap-3">
                            <Link href="/create">
                                <Button className="hidden md:flex bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/25">
                                    <Plus className="w-4 h-4 mr-2" /> Create Event
                                </Button>
                            </Link>
                            <Button
                                variant="outline"
                                onClick={() => setShowProfileModal(true)}
                                className="bg-transparent border-white/20 text-gray-300 hover:bg-white/10 hover:text-white"
                            >
                                <Users className="w-4 h-4 mr-2" /> Profile
                            </Button>
                            <Button
                                variant="outline"
                                onClick={handleLogout}
                                className="bg-transparent border-white/20 text-gray-300 hover:bg-white/10 hover:text-white"
                            >
                                <LogOut className="w-4 h-4 mr-2" /> Logout
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Header */}
                <div className="text-center md:text-left">
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                        Hello, <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">{user?.name}</span>!
                    </h1>
                    <p className="text-gray-400">Manage your events and orders</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: 'Total Events', value: events.length, color: 'purple' },
                        { label: 'Total Orders', value: orders.length, color: 'pink' },
                        { label: 'Paid Orders', value: orders.filter(o => o.isPaid).length, color: 'green' },
                        { label: 'Pending', value: orders.filter(o => !o.isPaid).length, color: 'yellow' }
                    ].map((stat, index) => (
                        <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardContent className="p-4 text-center">
                                <div className={`text-3xl font-bold bg-gradient-to-r ${stat.color === 'purple' ? 'from-purple-400 to-purple-300' :
                                    stat.color === 'pink' ? 'from-pink-400 to-pink-300' :
                                        stat.color === 'green' ? 'from-green-400 to-green-300' :
                                            'from-yellow-400 to-yellow-300'
                                    } bg-clip-text text-transparent`}>
                                    {stat.value}
                                </div>
                                <div className="text-sm text-gray-400 mt-1">{stat.label}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* My Events */}
                <div>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <Calendar className="w-5 h-5 text-purple-400" />
                        </div>
                        <h2 className="text-2xl font-bold text-white">My Events</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {events.length === 0 ? (
                            <Card className="col-span-full bg-white/5 border-white/10 border-dashed">
                                <CardContent className="py-12 text-center">
                                    <PartyPopper className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-400 mb-4">No events created yet.</p>
                                    <Link href="/create">
                                        <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                                            <Plus className="w-4 h-4 mr-2" /> Create Your First Event
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ) : (
                            events.map((event) => (
                                <Card key={event._id} className="bg-white/5 border-white/10 hover:bg-white/10 hover:border-purple-500/50 transition-all duration-300 group">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-white flex items-center justify-between">
                                            <span className="truncate">{event.name}</span>
                                        </CardTitle>
                                        <CardDescription className="text-gray-500">
                                            {new Date(event.createdAt).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <p className="text-sm text-gray-400">{event.products.length} menu items</p>
                                        <div className="flex gap-2">
                                            <Link href={`/event/${event._id}/admin`} className="flex-1">
                                                <Button
                                                    variant="outline"
                                                    className="w-full bg-transparent border-purple-500/30 text-purple-300 hover:bg-purple-500/20 hover:text-white hover:border-purple-500/50"
                                                    size="sm"
                                                >
                                                    Manage
                                                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => copyEventLink(event._id)}
                                                className="text-gray-400 hover:text-white hover:bg-white/10"
                                            >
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
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-green-500/20">
                            <ShoppingBag className="w-5 h-5 text-green-400" />
                        </div>
                        <h2 className="text-2xl font-bold text-white">My Orders</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {orders.length === 0 ? (
                            <Card className="col-span-full bg-white/5 border-white/10 border-dashed">
                                <CardContent className="py-12 text-center">
                                    <ShoppingBag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-400">No orders yet. Join an event to place your first order!</p>
                                </CardContent>
                            </Card>
                        ) : (
                            orders.map((order) => (
                                <Card key={order._id} className="bg-white/5 border-white/10 hover:bg-white/10 hover:border-green-500/50 transition-all duration-300">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-lg text-white">{order.eventId?.name || 'Event'}</CardTitle>
                                        <CardDescription className="text-gray-500">
                                            {order.eventId?.createdAt && new Date(order.eventId.createdAt).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="text-sm space-y-1">
                                            {order.items.map((item: any, i: number) => (
                                                <div key={i} className="text-gray-400">
                                                    {item.quantity}x {item.productName}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${order.isPaid
                                                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                                : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                                                }`}>
                                                {order.isPaid ? '✓ Paid' : '⏳ Pending'}
                                            </span>
                                        </div>
                                        <Link href={`/event/${order.eventId._id}`}>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="w-full bg-transparent border-white/20 text-gray-300 hover:bg-white/10 hover:text-white mt-2"
                                            >
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                View Event
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Profile Modal */}
            {showProfileModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-md bg-[#1a1f2e] border-white/10 shadow-2xl">
                        <CardHeader className="relative">
                            <CardTitle className="text-white">Profile Settings</CardTitle>
                            <CardDescription className="text-gray-400">Update your account information</CardDescription>
                            <button
                                onClick={() => setShowProfileModal(false)}
                                className="absolute top-4 right-4 text-gray-400 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleUpdateProfile} className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-300">Name</label>
                                    <input
                                        type="text"
                                        value={profileData.name}
                                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                        className="w-full p-2 rounded-md bg-white/5 border border-white/20 text-white focus:border-purple-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-300">Email</label>
                                    <input
                                        type="email"
                                        value={profileData.email}
                                        onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                                        className="w-full p-2 rounded-md bg-white/5 border border-white/20 text-white focus:border-purple-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-300">New Password (optional)</label>
                                    <input
                                        type="password"
                                        value={profileData.password}
                                        onChange={(e) => setProfileData({ ...profileData, password: e.target.value })}
                                        placeholder="Leave blank to keep current"
                                        className="w-full p-2 rounded-md bg-white/5 border border-white/20 text-white focus:border-purple-500 focus:outline-none"
                                    />
                                </div>
                                <Button type="submit" className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white mt-4">
                                    Save Changes
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
