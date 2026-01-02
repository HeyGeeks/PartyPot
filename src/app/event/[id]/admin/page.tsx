'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2, Save, Lock, Unlock, RefreshCw, Copy } from 'lucide-react';
import { toast } from 'sonner';

interface Product {
    _id: string;
    name: string;
    price: number;
}

interface Event {
    _id: string;
    name: string;
    products: Product[];
    isClosed: boolean;
    adminPassword?: string;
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

import Cookies from 'js-cookie';



export default function AdminPage() {
    const params = useParams();
    const [event, setEvent] = useState<Event | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [prices, setPrices] = useState<{ [key: string]: number }>({});
    const [saving, setSaving] = useState(false);
    const [password, setPassword] = useState('');
    const [authenticated, setAuthenticated] = useState(false);
    const [shareUrl, setShareUrl] = useState('');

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

                // --- COOKIE CHECK FOR ADMIN ---
                const authCookie = Cookies.get(`wp_admin_${params.id}`);
                if (authCookie === 'true') {
                    setAuthenticated(true);
                }

                const initialPrices: { [key: string]: number } = {};
                eventData.data.products.forEach((p: Product) => {
                    initialPrices[p.name] = p.price;
                });
                setPrices(initialPrices);
            }
            if (ordersData.success) setOrders(ordersData.data);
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

    const handlePriceChange = (productName: string, price: string) => {
        setPrices(prev => ({ ...prev, [productName]: parseFloat(price) || 0 }));
    };

    const savePrices = async () => {
        if (!event) return;
        setSaving(true);
        try {
            const updatedProducts = event.products.map(p => ({
                ...p,
                price: prices[p.name] || 0
            }));

            const res = await fetch(`/api/events/${params.id}/admin`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products: updatedProducts }),
            });

            const data = await res.json();
            if (data.success) {
                setEvent(data.data);
                toast.success('Prices updated!');
            } else {
                toast.error('Failed to update prices');
            }
        } catch (error) {
            toast.error('Error saving prices');
        } finally {
            setSaving(false);
        }
    };

    const toggleEventStatus = async () => {
        if (!event) return;
        const newStatus = !event.isClosed;
        if (!confirm(`Are you sure you want to ${newStatus ? 'CLOSE' : 'OPEN'} the event?`)) return;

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
            }
        } catch (error) {
            toast.error('Error updating status');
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
        return order.items.reduce((total, item) => {
            const price = prices[item.productName] || 0;
            return total + (price * item.quantity);
        }, 0);
    };

    const totalExpected = orders.reduce((acc, order) => acc + calculateOrderTotal(order), 0);
    const totalCollected = orders.filter(o => o.isPaid).reduce((acc, order) => acc + calculateOrderTotal(order), 0);

    // ...

    if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin" /></div>;
    if (!event) return <div className="text-center p-8">Event not found</div>;

    if (!authenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-neutral-50">
                <Card className="w-full max-w-sm">
                    <CardHeader><CardTitle>Admin Access</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={handleLogin} className="space-y-4">
                            <Input type="password" placeholder="Enter Admin Password" value={password} onChange={e => setPassword(e.target.value)} />
                            <Button type="submit" className="w-full">Login</Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-50 p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-neutral-900">{event.name} (Admin)</h1>
                        <p className="text-neutral-500">Manage orders and payments</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={fetchData}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>
                        <Button variant={event.isClosed ? "destructive" : "default"} onClick={toggleEventStatus}>
                            {event.isClosed ? <Lock className="w-4 h-4 mr-2" /> : <Unlock className="w-4 h-4 mr-2" />}
                            {event.isClosed ? 'Event Closed' : 'Close Event'}
                        </Button>
                    </div>
                </div>



                {/* Share URL Section */}
                <Card className="bg-blue-50 border-blue-200">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg text-blue-900 flex items-center gap-2">
                            Share Event Link
                        </CardTitle>
                        <CardDescription className="text-blue-700">
                            Send this link to your friends to start ordering.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2">
                            <Input value={shareUrl} readOnly className="bg-white" />
                            <Button onClick={copyLink} className="bg-blue-600 hover:bg-blue-700">
                                <Copy className="w-4 h-4 mr-2" /> Copy Link
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Orders</CardTitle></CardHeader>
                        <CardContent><div className="text-2xl font-bold">{orders.length}</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Expected Revenue</CardTitle></CardHeader>
                        <CardContent><div className="text-2xl font-bold">₹{totalExpected}</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Collected</CardTitle></CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">₹{totalCollected}</div>
                            <p className="text-xs text-neutral-500">{(totalCollected / (totalExpected || 1) * 100).toFixed(1)}%</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <Card className="lg:col-span-1 h-fit">
                        <CardHeader>
                            <CardTitle>Menu Pricing</CardTitle>
                            <CardDescription>Update prices to calculate bills</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {event.products.map((product) => (
                                <div key={product._id} className="flex items-center justify-between">
                                    <Label className="flex-grow">{product.name}</Label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-neutral-500">₹</span>
                                        <Input
                                            type="number"
                                            className="w-20"
                                            value={prices[product.name] || ''}
                                            onChange={(e) => handlePriceChange(product.name, e.target.value)}
                                        />
                                    </div>
                                </div>
                            ))}
                            <Button onClick={savePrices} disabled={saving} className="w-full">
                                {saving ? <Loader2 className="animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Prices
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Orders</CardTitle>
                            <CardDescription>Track user orders and payments</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>User</TableHead>
                                        <TableHead>Items</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Paid?</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {orders.map((order) => (
                                        <TableRow key={order._id}>
                                            <TableCell className="font-medium">{order.userName}</TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    {order.items.map((item, i) => (
                                                        <div key={i}>{item.quantity}x {item.productName}</div>
                                                    ))}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-bold">₹{calculateOrderTotal(order)}</TableCell>
                                            <TableCell>
                                                <Switch
                                                    checked={order.isPaid}
                                                    onCheckedChange={() => togglePaid(order._id, order.isPaid)}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {orders.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-8 text-neutral-500">No orders yet</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div >
    );
}
