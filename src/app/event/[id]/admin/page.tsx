'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2, Save, Lock, Unlock, RefreshCw, Copy, PartyPopper, ArrowLeft, Users, DollarSign, CheckCircle, Share2, Settings, ClipboardList, Trash2, Plus, Edit2, AlertTriangle, X } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { getAuthToken } from '@/lib/auth';

interface Product {
    _id?: string;
    name: string;
    price: number;
}

interface Event {
    _id: string;
    name: string;
    products: Product[];
    isClosed: boolean;
    adminPassword?: string;
    userId?: string;
    upiId?: string;
}

interface OrderItem {
    productName: string;
    quantity: number;
}

interface Order {
    _id: string;
    userName: string;
    items: OrderItem[];
    isPaid: boolean;
}

export default function AdminPage() {
    const params = useParams();
    const router = useRouter();
    const [event, setEvent] = useState<Event | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    // Editor State
    const [menuItems, setMenuItems] = useState<Product[]>([]);
    const [saving, setSaving] = useState(false);

    // Auth State
    const [password, setPassword] = useState('');
    const [authenticated, setAuthenticated] = useState(false);

    // UI State
    const [shareUrl, setShareUrl] = useState('');
    const [editingDetails, setEditingDetails] = useState(false);
    const [eventName, setEventName] = useState('');
    const [eventUpiId, setEventUpiId] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [retrievedPassword, setRetrievedPassword] = useState<string | null>(null);

    // Modal State
    const [showStatusConfirm, setShowStatusConfirm] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const fetchData = async () => {
        if (!params.id) {
            console.warn("Params ID missing in Admin Page");
            setLoading(false);
            return;
        }

        try {
            console.log("Fetching admin data for:", params.id);
            const [eventRes, ordersRes] = await Promise.all([
                fetch(`/api/events/${params.id}`),
                fetch(`/api/events/${params.id}/admin`)
            ]);

            const eventData = await eventRes.json();
            const ordersData = await ordersRes.json();

            if (eventData.success) {
                setEvent(eventData.data);

                let isOwnerOrHasAccess = false;

                // --- CHECK IF USER IS EVENT OWNER (auto-authenticate) ---
                const token = getAuthToken();
                if (token) {
                    try {
                        const payload = JSON.parse(atob(token.split('.')[1]));
                        if (payload.userId && eventData.data.userId) {
                            // Check if logged-in user is the event owner
                            if (payload.userId === eventData.data.userId.toString()) {
                                isOwnerOrHasAccess = true;
                                setAuthenticated(true);
                                Cookies.set(`wp_admin_${params.id}`, 'true', { expires: 1 });
                                console.log("Admin access granted: User is event owner");
                            }
                        }
                    } catch (e) {
                        console.warn("Token parsing failed:", e);
                    }
                }

                // --- COOKIE CHECK FOR ADMIN (fallback if not owner but has password cookie) ---
                if (!isOwnerOrHasAccess) {
                    const authCookie = Cookies.get(`wp_admin_${params.id}`);
                    if (authCookie === 'true') {
                        setAuthenticated(true);
                    }
                }

                setMenuItems(eventData.data.products);
                setEventName(eventData.data.name);
                setEventUpiId(eventData.data.upiId || '');
            }
            if (ordersData.success) {
                setOrders(ordersData.data);
                if (ordersData.eventSecret?.adminPassword) {
                    setRetrievedPassword(ordersData.eventSecret.adminPassword);
                }
            }
        } catch (error) {
            console.error('Failed to fetch data', error);
            toast.error("Failed to load admin data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (params.id) {
            fetchData();
            setShareUrl(`${window.location.origin}/event/${params.id}`);
        }
    }, [params.id]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (event && password === event.adminPassword) {
            setAuthenticated(true);
            Cookies.set(`wp_admin_${params.id}`, 'true', { expires: 1 }); // Save auth state
            toast.success('Logged in successfully');
        } else {
            toast.error('Incorrect Password');
        }
    };

    const copyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        toast.success('Event link copied to clipboard!');
    };

    const handleMenuChange = (index: number, field: keyof Product, value: string | number) => {
        const newItems = [...menuItems];
        (newItems[index] as any)[field] = value;
        setMenuItems(newItems);
    };

    const addMenuItem = () => {
        setMenuItems([...menuItems, { name: '', price: 0 }]);
    };

    const removeMenuItem = (index: number) => {
        setMenuItems(menuItems.filter((_, i) => i !== index));
    };

    const saveEventChanges = async () => {
        if (!event) return;
        setSaving(true);
        try {
            const validProducts = menuItems.filter(p => p.name.trim() !== '');
            const body = {
                products: validProducts,
                name: eventName,
                upiId: eventUpiId
            };

            const res = await fetch(`/api/events/${params.id}/admin`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await res.json();
            if (data.success) {
                setEvent(data.data);
                setEditingDetails(false);
                toast.success('Event updated successfully!');
            } else {
                toast.error('Failed to update event');
            }
        } catch (error) {
            toast.error('Error saving changes');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteEvent = async () => {
        if (!confirm('Are you sure you want to DELETE this event? This action cannot be undone and all orders will be lost.')) return;

        setDeleting(true);
        try {
            const res = await fetch(`/api/events/${params.id}/admin`, {
                method: 'DELETE'
            });
            const data = await res.json();
            if (data.success) {
                toast.success('Event deleted');
                router.push('/dashboard');
            } else {
                toast.error('Failed to delete event');
                setDeleting(false);
            }
        } catch (error) {
            toast.error('Error deleting event');
            setDeleting(false);
        }
    };

    const toggleEventStatus = () => {
        if (!event) return;
        setShowStatusConfirm(true);
    };

    const handleConfirmStatusToggle = async () => {
        if (!event) return;
        const newStatus = !event.isClosed;
        setUpdatingStatus(true);

        try {
            const res = await fetch(`/api/events/${params.id}/admin`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isClosed: newStatus }),
            });
            const data = await res.json();
            if (data.success) {
                setEvent(data.data);
                toast.success(`Event ${newStatus ? 'closed' : 'opened'} successfully`);
                setShowStatusConfirm(false);
            } else {
                toast.error('Failed to update status');
            }
        } catch (error) {
            toast.error('Error updating status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const togglePaid = async (orderId: string, currentStatus: boolean) => {
        try {
            const res = await fetch(`/api/orders/${orderId}/pay`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isPaid: !currentStatus }),
            });
            const data = await res.json();
            if (data.success) {
                setOrders(orders.map(o => o._id === orderId ? { ...o, isPaid: !currentStatus } : o));
                toast.success(`Order marked as ${!currentStatus ? 'paid' : 'unpaid'}`);
            }
        } catch (error) {
            toast.error('Error updating payment status');
        }
    };

    const calculateOrderTotal = (order: Order) => {
        if (!event) return 0;
        return order.items.reduce((total, item) => {
            const product = event.products.find(p => p.name === item.productName);
            const price = product ? product.price : 0;
            return total + (price * item.quantity);
        }, 0);
    };

    const totalExpected = orders.reduce((acc, order) => acc + calculateOrderTotal(order), 0);
    const totalCollected = orders.filter(o => o.isPaid).reduce((acc, order) => acc + calculateOrderTotal(order), 0);

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
            <Loader2 className="animate-spin text-purple-400 w-8 h-8" />
        </div>
    );

    if (!event) return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center">
            <Card className="bg-white/5 border-white/10 max-w-md mx-4">
                <CardContent className="py-12 text-center">
                    <PartyPopper className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-white text-lg">Event not found</p>
                </CardContent>
            </Card>
        </div>
    );

    // Login View
    if (!authenticated) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
                {/* Animated Background */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
                </div>

                <div className="relative z-10 w-full max-w-sm">
                    <Link href={`/event/${params.id}`} className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 group">
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        Back to Event
                    </Link>

                    <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10">
                        <CardHeader className="text-center space-y-4">
                            <div className="mx-auto">
                                <div className="relative inline-block">
                                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl blur-lg opacity-60"></div>
                                    <div className="relative bg-gradient-to-r from-purple-500 to-pink-500 p-4 rounded-2xl">
                                        <Lock className="w-8 h-8 text-white" />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <CardTitle className="text-xl text-white">Admin Access</CardTitle>
                                <CardDescription className="text-gray-400">
                                    Enter password to manage this event
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleLogin} className="space-y-4">
                                <Input
                                    type="password"
                                    placeholder="Enter Admin Password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20 h-12"
                                />
                                <Button
                                    type="submit"
                                    className="w-full h-12 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/25"
                                >
                                    <Unlock className="w-4 h-4 mr-2" />
                                    Login
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    // Main Admin Dashboard
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
            {/* Navbar */}
            <nav className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/70 border-b border-white/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-4">
                            <Link href="/dashboard" className="flex items-center gap-2">
                                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                                    <PartyPopper className="w-5 h-5 text-white" />
                                </div>
                                <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent hidden sm:block">
                                    PartyPot
                                </span>
                            </Link>
                            <span className="text-gray-500">/</span>
                            <span className="text-white font-medium truncate max-w-[150px] sm:max-w-none">{event.name}</span>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setEditingDetails(!editingDetails);
                                    if (!editingDetails) {
                                        setEventName(event.name);
                                        setEventUpiId(event.upiId || '');
                                    }
                                }}
                                className={`
                                    ${editingDetails ? 'bg-blue-500/20 text-blue-400' : 'text-gray-300 hover:text-white hover:bg-white/10'}
                                `}
                            >
                                <Edit2 className="w-4 h-4 mr-2" />
                                <span className="hidden sm:inline">{editingDetails ? 'Cancel' : 'Edit'}</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={fetchData}
                                className="bg-transparent border-white/20 text-gray-300 hover:bg-white/10 hover:text-white hidden sm:flex"
                            >
                                <RefreshCw className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Refresh</span>
                            </Button>
                            <Button
                                size="sm"
                                onClick={toggleEventStatus}
                                className={event.isClosed
                                    ? "bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30"
                                    : "bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30"
                                }
                            >
                                {event.isClosed ? <Lock className="w-4 h-4 mr-2" /> : <Unlock className="w-4 h-4 mr-2" />}
                                <span className="hidden sm:inline">{event.isClosed ? 'Closed' : 'Open'}</span>
                            </Button>
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={handleDeleteEvent}
                                disabled={deleting}
                                className="bg-red-500 hover:bg-red-600 border border-red-600 text-white"
                            >
                                {deleting ? <Loader2 className="animate-spin w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

                {/* Edit Event Details Section */}
                {editingDetails && (
                    <Card className="bg-blue-500/10 border-blue-500/30 backdrop-blur-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg text-blue-300 flex items-center gap-2">
                                <Edit2 className="w-5 h-5" />
                                Edit Event Details
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {retrievedPassword && (
                                <div className="space-y-2">
                                    <Label className="text-blue-200">Event Password (for guests)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            value={retrievedPassword}
                                            readOnly
                                            className="bg-black/20 border-blue-500/30 text-white font-mono"
                                        />
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => {
                                                navigator.clipboard.writeText(retrievedPassword);
                                                toast.success('Password copied');
                                            }}
                                            className="text-blue-200 hover:text-white hover:bg-blue-500/20"
                                        >
                                            <Copy className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                            <div className="space-y-2">
                                <Label className="text-blue-200">Event Name</Label>
                                <Input
                                    value={eventName}
                                    onChange={(e) => setEventName(e.target.value)}
                                    className="bg-black/20 border-blue-500/30 text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-blue-200">UPI ID</Label>
                                <Input
                                    value={eventUpiId}
                                    onChange={(e) => setEventUpiId(e.target.value)}
                                    className="bg-black/20 border-blue-500/30 text-white"
                                    placeholder="user@bank"
                                />
                            </div>
                            <Button
                                onClick={saveEventChanges}
                                disabled={saving}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white"
                            >
                                {saving ? <Loader2 className="animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Changes
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Share URL Section */}
                <Card className="bg-purple-500/10 border-purple-500/30 backdrop-blur-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg text-purple-300 flex items-center gap-2">
                            <Share2 className="w-5 h-5" />
                            Share Event Link
                        </CardTitle>
                        <CardDescription className="text-purple-200/70">
                            Send this link to your friends to start ordering.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2">
                            <Input
                                value={shareUrl}
                                readOnly
                                className="bg-white/10 border-purple-500/30 text-white"
                            />
                            <Button
                                onClick={copyLink}
                                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                            >
                                <Copy className="w-4 h-4 mr-2" /> Copy
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-400 flex items-center gap-2">
                                <Users className="w-4 h-4 text-purple-400" />
                                Total Orders
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-white">{orders.length}</div>
                        </CardContent>
                    </Card>
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-400 flex items-center gap-2">
                                <DollarSign className="w-4 h-4 text-pink-400" />
                                Expected Revenue
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                                ₹{totalExpected}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-400 flex items-center gap-2">
                                <CheckCircle className="w-4 h-4 text-green-400" />
                                Collected
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-green-400">₹{totalCollected}</div>
                            <p className="text-xs text-gray-500">{(totalCollected / (totalExpected || 1) * 100).toFixed(1)}% collected</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Menu Pricing */}
                    <Card className="lg:col-span-1 h-fit bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Settings className="w-5 h-5 text-purple-400" />
                                Menu Management
                            </CardTitle>
                            <CardDescription className="text-gray-400">Add, edit, or remove menu items</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {menuItems.map((product, index) => (
                                <div key={index} className="flex gap-2 items-start">
                                    <div className="flex-grow space-y-1">
                                        <Input
                                            value={product.name}
                                            onChange={(e) => handleMenuChange(index, 'name', e.target.value)}
                                            placeholder="Item Name"
                                            className="bg-white/10 border-white/20 text-white"
                                        />
                                    </div>
                                    <div className="w-24">
                                        <div className="relative">
                                            <span className="absolute left-2 top-2.5 text-gray-500 text-sm">₹</span>
                                            <Input
                                                type="number"
                                                value={product.price}
                                                onChange={(e) => handleMenuChange(index, 'price', e.target.value)}
                                                className="pl-6 bg-white/10 border-white/20 text-white"
                                                placeholder="0"
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeMenuItem(index)}
                                        className="text-red-400 hover:bg-red-500/10"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            ))}

                            <Button
                                variant="outline"
                                onClick={addMenuItem}
                                className="w-full bg-transparent border-dashed border-white/20 text-gray-400 hover:text-white hover:bg-white/5"
                            >
                                <Plus className="w-4 h-4 mr-2" /> Add Item
                            </Button>

                            <Button
                                onClick={saveEventChanges}
                                disabled={saving}
                                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                            >
                                {saving ? <Loader2 className="animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Changes
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Orders Table */}
                    <Card className="lg:col-span-2 bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <ClipboardList className="w-5 h-5 text-pink-400" />
                                Orders
                            </CardTitle>
                            <CardDescription className="text-gray-400">Track user orders and payments</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="border-white/10 hover:bg-transparent">
                                            <TableHead className="text-gray-400">User</TableHead>
                                            <TableHead className="text-gray-400">Items</TableHead>
                                            <TableHead className="text-gray-400">Total</TableHead>
                                            <TableHead className="text-gray-400">Paid?</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {orders.map((order) => (
                                            <TableRow key={order._id} className="border-white/10 hover:bg-white/5">
                                                <TableCell className="font-medium text-white">{order.userName}</TableCell>
                                                <TableCell>
                                                    <div className="text-sm text-gray-400">
                                                        {order.items.map((item, i) => (
                                                            <div key={i}>{item.quantity}x {item.productName}</div>
                                                        ))}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-bold text-purple-400">₹{calculateOrderTotal(order)}</TableCell>
                                                <TableCell>
                                                    <Switch
                                                        checked={order.isPaid}
                                                        onCheckedChange={() => togglePaid(order._id, order.isPaid)}
                                                        className="data-[state=checked]:bg-green-500"
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {orders.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-12 text-gray-500">
                                                    <Users className="w-10 h-10 mx-auto mb-3 opacity-50" />
                                                    No orders yet. Share the event link!
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
            {/* Status Toggle Confirmation Modal */}
            {showStatusConfirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-md bg-[#1a1f2e] border-white/10 shadow-2xl">
                        <CardHeader className="relative">
                            <CardTitle className="text-white flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                                {event.isClosed ? 'Open Event?' : 'Close Event?'}
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                {event.isClosed
                                    ? 'This will allow new orders to be placed.'
                                    : 'This will prevent anyone from placing new orders.'
                                }
                            </CardDescription>
                            <button
                                onClick={() => setShowStatusConfirm(false)}
                                className="absolute top-4 right-4 text-gray-400 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </CardHeader>
                        <CardContent>
                            <div className="flex gap-3 justify-end">
                                <Button
                                    variant="ghost"
                                    onClick={() => setShowStatusConfirm(false)}
                                    disabled={updatingStatus}
                                    className="text-gray-400 hover:text-white hover:bg-white/10"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={handleConfirmStatusToggle}
                                    disabled={updatingStatus}
                                    className={event.isClosed
                                        ? "bg-green-600 hover:bg-green-500 text-white"
                                        : "bg-red-600 hover:bg-red-500 text-white"
                                    }
                                >
                                    {updatingStatus ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                                    {event.isClosed ? 'Open Event' : 'Close Event'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
