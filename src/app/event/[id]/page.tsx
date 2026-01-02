'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Minus, Plus, Loader2, Receipt, LogIn, UserCircle } from 'lucide-react';
import QRCode from 'react-qr-code';
import { toast } from 'sonner';
import Cookies from 'js-cookie';
import { getAuthToken } from '@/lib/auth';
import Link from 'next/link';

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

export default function EventPage() {
    const params = useParams();
    const router = useRouter();
    const [event, setEvent] = useState<Event | null>(null);
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
    const [cart, setCart] = useState<{ [key: string]: number }>({});
    const [submitting, setSubmitting] = useState(false);
    const [myOrder, setMyOrder] = useState<Order | null>(null);
    const [checkingOrder, setCheckingOrder] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    // Initial load: Fetch event and check for stored order
    useEffect(() => {
        const init = async () => {
            if (!params.id) {
                console.error("No params.id found");
                setLoading(false);
                setCheckingOrder(false);
                return;
            }

            console.log("Initializing EventPage with ID:", params.id);

            // Check if user is logged in (for UI display only, userId is handled server-side)
            const token = getAuthToken();
            if (token) {
                setIsLoggedIn(true);
                // Try to get email from token for pre-filling username
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    if (payload.email) {
                        setUserName(payload.email.split('@')[0] || '');
                    }
                } catch (e) {
                    // Token parsing failed, that's okay
                }
            }

            // 1. Fetch Event
            try {
                const res = await fetch(`/api/events/${params.id}`);
                const data = await res.json();
                console.log("Event fetch result:", data);
                if (data.success) {
                    setEvent(data.data);
                } else {
                    toast.error("Failed to load event data");
                }
            } catch (error) {
                console.error("Failed to fetch event", error);
                toast.error("Network error loading event");
            }

            // 2. Check Cookie for existing order
            const savedOrderId = Cookies.get(`wp_order_${params.id}`);
            if (savedOrderId) {
                console.log("Found stored order ID:", savedOrderId);
                try {
                    const orderRes = await fetch(`/api/orders/${savedOrderId}`);
                    const orderData = await orderRes.json();
                    if (orderData.success) {
                        setMyOrder(orderData.data);
                    } else {
                        // Cookie was stale or invalid
                        Cookies.remove(`wp_order_${params.id}`);
                    }
                } catch (e) {
                    console.error("Failed to fetch stored order", e);
                }
            } else if (!token) {
                // No saved order and not logged in - show auth prompt
                setShowAuthPrompt(true);
            }
            setCheckingOrder(false);
            setLoading(false);
        };

        init();
    }, [params.id]);

    // Poll for updates if an order exists (to see price updates or payment status)
    useEffect(() => {
        if (!myOrder || !event) return;

        const interval = setInterval(async () => {
            // Refresh Order (for payment status)
            try {
                const orderRes = await fetch(`/api/orders/${myOrder._id}`);
                const orderData = await orderRes.json();
                if (orderData.success) {
                    // Only update if something changed to avoid jitter, but React handles diffing well
                    setMyOrder(orderData.data);
                }
            } catch (e) { }

            // Refresh Event (for product prices)
            try {
                const res = await fetch(`/api/events/${params.id}`);
                const data = await res.json();
                if (data.success) setEvent(data.data);
            } catch (e) { }

        }, 5000); // Poll every 5 seconds

        return () => clearInterval(interval);
    }, [myOrder?._id, event?._id, params.id]);


    const updateQuantity = (productName: string, delta: number) => {
        setCart(prev => {
            const current = prev[productName] || 0;
            const next = Math.max(0, current + delta);
            if (next === 0) {
                const { [productName]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [productName]: next };
        });
    };

    const submitOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userName.trim() || Object.keys(cart).length === 0) return;

        setSubmitting(true);
        try {
            const items = Object.entries(cart).map(([productName, quantity]) => ({
                productName,
                quantity,
            }));

            // Note: userId is automatically extracted from auth cookie on the server
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // Ensure cookies are sent
                body: JSON.stringify({
                    eventId: params.id,
                    userName,
                    items,
                }),
            });

            const data = await res.json();
            if (data.success) {
                const newOrder = data.data;
                setMyOrder(newOrder);
                // Save to cookie
                Cookies.set(`wp_order_${params.id}`, newOrder._id, { expires: 1 }); // Expires in 1 day
                toast.success('Order placed successfully!');
            } else {
                toast.error('Failed to place order');
            }
        } catch (error) {
            toast.error('Error submitting order');
        } finally {
            setSubmitting(false);
        }
    };

    const calculateTotal = (order: Order) => {
        if (!event) return 0;
        return order.items.reduce((total, item) => {
            const product = event.products.find(p => p.name === item.productName);
            return total + (product ? product.price * item.quantity : 0);
        }, 0);
    };

    const clearSession = () => {
        Cookies.remove(`wp_order_${params.id}`);
        setMyOrder(null);
        setCart({});
        setUserName('');
        toast.info("Session cleared. You can order as a new user.");
    };

    if (loading || checkingOrder) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin text-neutral-400" /></div>;
    if (!event) return <div className="text-center p-8">Event not found</div>;

    // --- VIEW: My Order / Bill ---
    if (myOrder) {
        const totalAmount = calculateTotal(myOrder);
        // We show the bill if: prices are set (checking if total > 0 or if we just want to show pending)
        // Actually showing it always is better so they know what they ordered.

        return (
            <div className="min-h-screen bg-neutral-100 p-4 flex items-center justify-center">
                <Card className="w-full max-w-md shadow-xl border-t-4 border-t-indigo-500">
                    <CardHeader className="bg-white">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-xl text-indigo-900">{event.name}</CardTitle>
                            <Button variant="ghost" size="sm" onClick={clearSession} className="text-xs text-neutral-400 hover:text-red-500">
                                Not {myOrder.userName}?
                            </Button>
                        </div>
                        <CardDescription>
                            Order Status for <span className="font-bold text-neutral-800">{myOrder.userName}</span>
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        {/* Order Details */}
                        <div className="bg-neutral-50 p-4 rounded-lg border border-neutral-200">
                            {myOrder.items.map((item, i) => {
                                const product = event.products.find(p => p.name === item.productName);
                                const price = product ? product.price : 0;
                                return (
                                    <div key={i} className="flex justify-between text-sm py-2 border-b border-neutral-100 last:border-0">
                                        <span className="text-neutral-700">{item.quantity} x {item.productName}</span>
                                        <div className="flex flex-col items-end">
                                            {price > 0 ? (
                                                <span className="font-medium">₹{price * item.quantity}</span>
                                            ) : (
                                                <span className="text-xs text-orange-500 italic">Price pending</span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}

                            <div className="mt-4 pt-3 border-t border-neutral-300 flex justify-between items-center">
                                <span className="font-bold text-lg text-neutral-800">Total Due</span>
                                <span className="font-bold text-2xl text-indigo-700">₹{totalAmount}</span>
                            </div>
                        </div>

                        {/* Payment Section */}
                        <div className="flex flex-col items-center space-y-4">
                            {myOrder.isPaid ? (
                                <div className="w-full bg-green-50 border border-green-200 p-6 rounded-xl flex flex-col items-center animate-in fade-in zoom-in duration-500">
                                    <div className="bg-green-100 p-3 rounded-full mb-3">
                                        <Receipt className="w-8 h-8 text-green-600" />
                                    </div>
                                    <h3 className="text-xl font-bold text-green-800">Payment Complete</h3>
                                    <p className="text-green-600 text-sm">Thank you for your contribution!</p>
                                </div>
                            ) : (
                                <>
                                    {totalAmount > 0 && event.upiId ? (
                                        <div className="bg-white p-4 rounded-xl shadow-sm border border-neutral-200">
                                            <QRCode
                                                value={`upi://pay?pa=${event.upiId}&pn=WeekendParty&am=${totalAmount}&tr=${myOrder._id}&cu=INR`}
                                                size={180}
                                                className="mx-auto"
                                            />
                                            <p className="text-center mt-3 text-xs text-neutral-500">Scan via GPay, PhonePe, Paytm</p>
                                        </div>
                                    ) : (
                                        <div className="text-center py-4 px-6 bg-yellow-50 rounded-lg border border-yellow-200">
                                            <Loader2 className="w-6 h-6 text-yellow-600 animate-spin mx-auto mb-2" />
                                            <p className="text-yellow-800 font-medium">Waiting for organizer to finalize prices...</p>
                                        </div>
                                    )}

                                    {event.upiId && totalAmount > 0 && (
                                        <div className="text-center w-full">
                                            <p className="text-xs text-neutral-400 mb-1">UPI ID</p>
                                            <code className="bg-neutral-100 px-3 py-1 rounded text-sm text-neutral-600 select-all">
                                                {event.upiId}
                                            </code>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- VIEW: Auth Prompt for new users ---
    if (showAuthPrompt && !myOrder) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
                <Card className="w-full max-w-md shadow-2xl border-t-4 border-t-indigo-500 animate-in fade-in zoom-in duration-300">
                    <CardHeader className="text-center space-y-4">
                        <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
                            <UserCircle className="w-10 h-10 text-indigo-600" />
                        </div>
                        <CardTitle className="text-2xl font-bold">{event?.name}</CardTitle>
                        <CardDescription className="text-base">
                            Join as a logged-in user to track all your event orders, or continue as a guest.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Link href="/login">
                            <Button className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-lg">
                                <LogIn className="w-5 h-5 mr-2" />
                                Login / Sign Up
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            className="w-full h-14 text-lg"
                            onClick={() => setShowAuthPrompt(false)}
                        >
                            Continue as Guest
                        </Button>
                        <p className="text-xs text-center text-neutral-500 mt-4">
                            Logged-in users can view order history across all events
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- VIEW: New Order Form ---
    return (
        <div className="min-h-screen bg-neutral-50 p-4 pb-24 md:pb-8">
            <div className="max-w-md mx-auto space-y-6">
                <div className="text-center space-y-2 pt-8">
                    <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">{event.name}</h1>
                    <p className="text-neutral-500">What would you like to have today?</p>
                </div>

                <div className="space-y-4">
                    {event.products.map((product) => (
                        <Card key={product._id} className="transition-all hover:shadow-md border-transparent hover:border-indigo-100">
                            <CardContent className="p-4 flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-lg text-neutral-800">{product.name}</h3>
                                    {product.price > 0 && (
                                        <p className="text-sm font-medium text-neutral-500">₹{product.price}</p>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 bg-neutral-100 rounded-full p-1">
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 rounded-full hover:bg-white hover:text-red-500"
                                        onClick={() => updateQuantity(product.name, -1)}
                                        disabled={!cart[product.name]}
                                    >
                                        <Minus className="w-4 h-4" />
                                    </Button>
                                    <span className="w-6 text-center font-bold text-neutral-900 tabular-nums">
                                        {cart[product.name] || 0}
                                    </span>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 rounded-full hover:bg-white hover:text-green-500"
                                        onClick={() => updateQuantity(product.name, 1)}
                                    >
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Footer / Submit Bar */}
                <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 z-50 md:relative md:bg-transparent md:border-t-0 md:p-0">
                    <div className="max-w-md mx-auto">
                        <form onSubmit={submitOrder} className="flex gap-3 shadow-lg md:shadow-none p-2 md:p-0 rounded-xl bg-white md:bg-transparent">
                            <Input
                                placeholder="Enter your full name"
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                required
                                className="flex-grow h-12 text-lg"
                            />
                            <Button
                                type="submit"
                                size="lg"
                                className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                                disabled={submitting || Object.keys(cart).length === 0}
                            >
                                {submitting ? <Loader2 className="animate-spin" /> : 'Order'}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
