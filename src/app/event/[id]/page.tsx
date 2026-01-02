'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Minus, Plus, Loader2, Receipt, LogIn, UserCircle, PartyPopper, ArrowLeft, CheckCircle2, Clock, Sparkles, Lock, Unlock, Smartphone } from 'lucide-react';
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
    userId?: string;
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
    const [loggedInUserId, setLoggedInUserId] = useState<string | null>(null);
    const [eventPassword, setEventPassword] = useState('');
    const [isEventAccessGranted, setIsEventAccessGranted] = useState(false);
    const [verifyingPassword, setVerifyingPassword] = useState(false);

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

            // Check if user is logged in and extract userId
            const token = getAuthToken();
            let currentUserId: string | null = null;

            if (token) {
                setIsLoggedIn(true);
                // Try to get email and userId from token
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    if (payload.email) {
                        setUserName(payload.email.split('@')[0] || '');
                    }
                    if (payload.userId) {
                        currentUserId = payload.userId;
                        setLoggedInUserId(payload.userId);
                    }
                } catch (e) {
                    // Token parsing failed, that's okay
                }
            }

            // 1. Fetch Event
            let fetchedEvent = null;
            try {
                const res = await fetch(`/api/events/${params.id}`);
                const data = await res.json();
                console.log("Event fetch result:", data);
                if (data.success) {
                    setEvent(data.data);
                    fetchedEvent = data.data;
                } else {
                    toast.error("Failed to load event data");
                }
            } catch (error) {
                console.error("Failed to fetch event", error);
                toast.error("Network error loading event");
            }

            // 2. Determine event access
            // Access is granted if:
            // - User is logged in (any logged-in user can view without password)
            // - OR User is the event owner (their userId matches event's userId)
            // 2. Determine event access
            // Access is granted if:
            // - User is the event owner (logged in matches event owner)
            // - OR User has a valid access cookie (entered password)
            let isOwner = false;
            if (token && fetchedEvent && fetchedEvent.userId && currentUserId) {
                if (fetchedEvent.userId.toString() === currentUserId.toString()) {
                    isOwner = true;
                }
            }

            if (isOwner) {
                setIsEventAccessGranted(true);
                console.log("Access granted: User is event owner");
            } else {
                // Check if they have a stored access cookie
                const accessCookie = Cookies.get(`wp_event_access_${params.id}`);
                if (accessCookie === 'true') {
                    setIsEventAccessGranted(true);
                    console.log("Access granted: Valid access cookie found");
                } else {
                    setIsEventAccessGranted(false);
                    console.log("Access denied: Password required");
                }
            }

            // 3. Check Cookie for existing order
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

    const verifyEventPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!eventPassword.trim()) {
            toast.error('Please enter the event password');
            return;
        }

        setVerifyingPassword(true);
        try {
            const res = await fetch(`/api/events/${params.id}/verify-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: eventPassword }),
            });

            const data = await res.json();
            if (data.success) {
                setIsEventAccessGranted(true);
                // Store access in cookie for 1 day
                Cookies.set(`wp_event_access_${params.id}`, 'true', { expires: 1 });
                toast.success('Access granted!');
            } else {
                toast.error(data.error || 'Incorrect password');
            }
        } catch (error) {
            toast.error('Error verifying password');
        } finally {
            setVerifyingPassword(false);
        }
    };

    const cartTotal = Object.entries(cart).reduce((total, [productName, quantity]) => {
        const product = event?.products.find(p => p.name === productName);
        return total + (product ? product.price * quantity : 0);
    }, 0);

    const cartItemCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

    if (loading || checkingOrder) return (
        <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
            <Loader2 className="animate-spin text-purple-400 w-8 h-8" />
        </div>
    );

    if (!event) return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center">
            <Card className="bg-white/5 border-white/10 max-w-md mx-4">
                <CardContent className="py-12 text-center">
                    <PartyPopper className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-white text-lg mb-2">Event not found</p>
                    <p className="text-gray-400 mb-6">This event may have been deleted or the link is incorrect.</p>
                    <Link href="/">
                        <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                            Go to Homepage
                        </Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
    );

    // --- VIEW: Password Required for Guest Users (and non-owner logged-in users) ---
    if (!isEventAccessGranted && event) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
                {/* Animated Background */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
                </div>

                <Card className="w-full max-w-md bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10 relative z-10">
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
                            <CardTitle className="text-2xl font-bold text-white">{event.name}</CardTitle>
                            <CardDescription className="text-gray-400 mt-2 text-base">
                                This event requires a password to view.
                                <br />
                                <span className="text-sm text-gray-500">Ask the event organizer for the password.</span>
                            </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form onSubmit={verifyEventPassword} className="space-y-4">
                            <Input
                                type="password"
                                placeholder="Enter event password"
                                value={eventPassword}
                                onChange={(e) => setEventPassword(e.target.value)}
                                className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20 h-12"
                            />
                            <Button
                                type="submit"
                                className="w-full h-12 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/25"
                                disabled={verifyingPassword}
                            >
                                {verifyingPassword ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Unlock className="w-4 h-4 mr-2" />
                                )}
                                {verifyingPassword ? 'Verifying...' : 'Unlock Event'}
                            </Button>
                        </form>

                        {!isLoggedIn && (
                            <>
                                <div className="relative">
                                    <div className="absolute inset-0 flex items-center">
                                        <span className="w-full border-t border-white/10" />
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-slate-900 px-2 text-gray-500">or</span>
                                    </div>
                                </div>

                                <Link href="/login">
                                    <Button
                                        variant="outline"
                                        className="w-full h-12 border-white/20 text-gray-300 hover:bg-white/10 hover:text-white"
                                    >
                                        <LogIn className="w-4 h-4 mr-2" />
                                        Are you the organizer? Login
                                    </Button>
                                </Link>
                            </>
                        )}

                        <p className="text-xs text-center text-gray-500">
                            Please enter the password provided by the host.
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- VIEW: My Order / Bill ---
    if (myOrder) {
        const totalAmount = calculateTotal(myOrder);

        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 p-4 flex items-center justify-center">
                {/* Animated Background */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl"></div>
                </div>

                <Card className="w-full max-w-md bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10 relative z-10">
                    <CardHeader className="border-b border-white/10">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                                    <PartyPopper className="w-5 h-5 text-white" />
                                </div>
                                <CardTitle className="text-xl text-white">{event.name}</CardTitle>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearSession}
                                className="text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/10"
                            >
                                Not {myOrder.userName}?
                            </Button>
                        </div>
                        <CardDescription className="text-gray-400 mt-2">
                            Order for <span className="font-semibold text-purple-400">{myOrder.userName}</span>
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        {/* Order Details */}
                        <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                            {myOrder.items.map((item, i) => {
                                const product = event.products.find(p => p.name === item.productName);
                                const price = product ? product.price : 0;
                                return (
                                    <div key={i} className="flex justify-between text-sm py-3 border-b border-white/5 last:border-0">
                                        <span className="text-gray-300">{item.quantity} x {item.productName}</span>
                                        <div className="flex flex-col items-end">
                                            {price > 0 ? (
                                                <span className="font-medium text-white">₹{price * item.quantity}</span>
                                            ) : (
                                                <span className="text-xs text-yellow-400 italic flex items-center gap-1">
                                                    <Clock className="w-3 h-3" /> Price pending
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}

                            <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
                                <span className="font-bold text-lg text-gray-300">Total Due</span>
                                <span className="font-bold text-2xl bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                                    ₹{totalAmount}
                                </span>
                            </div>
                        </div>

                        {/* Payment Section */}
                        <div className="flex flex-col items-center space-y-4">
                            {myOrder.isPaid ? (
                                <div className="w-full bg-green-500/10 border border-green-500/30 p-6 rounded-xl flex flex-col items-center">
                                    <div className="bg-green-500/20 p-4 rounded-full mb-4">
                                        <CheckCircle2 className="w-10 h-10 text-green-400" />
                                    </div>
                                    <h3 className="text-xl font-bold text-green-400">Payment Complete</h3>
                                    <p className="text-green-300/70 text-sm mt-1">Thank you for your contribution!</p>
                                </div>
                            ) : (
                                <>
                                    {totalAmount > 0 && event.upiId ? (
                                        <>
                                            <div className="bg-white p-4 rounded-xl shadow-lg">
                                                <QRCode
                                                    value={`upi://pay?pa=${event.upiId}&pn=WeekendParty&am=${totalAmount}&tr=${myOrder._id}&cu=INR`}
                                                    size={180}
                                                    className="mx-auto"
                                                />
                                                <p className="text-center mt-3 text-xs text-gray-500">Scan via GPay, PhonePe, Paytm</p>
                                            </div>

                                            <a
                                                href={`upi://pay?pa=${event.upiId}&pn=WeekendParty&am=${totalAmount}&tr=${myOrder._id}&cu=INR`}
                                                className="w-full block"
                                            >
                                                <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold shadow-lg shadow-purple-500/25">
                                                    <Smartphone className="w-4 h-4 mr-2" />
                                                    Pay via Any UPI App
                                                </Button>
                                            </a>
                                        </>
                                    ) : (
                                        <div className="text-center py-6 px-6 bg-yellow-500/10 rounded-xl border border-yellow-500/30 w-full">
                                            <Loader2 className="w-8 h-8 text-yellow-400 animate-spin mx-auto mb-3" />
                                            <p className="text-yellow-300 font-medium">Waiting for organizer to finalize prices...</p>
                                        </div>
                                    )}

                                    {event.upiId && totalAmount > 0 && (
                                        <div className="text-center w-full">
                                            <p className="text-xs text-gray-500 mb-1">UPI ID</p>
                                            <code className="bg-white/10 px-4 py-2 rounded-lg text-sm text-purple-300 select-all block">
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
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
                {/* Animated Background */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
                </div>

                <Card className="w-full max-w-md bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10 relative z-10">
                    <CardHeader className="text-center space-y-4 pb-2">
                        <div className="mx-auto">
                            <div className="relative inline-block">
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl blur-lg opacity-60"></div>
                                <div className="relative bg-gradient-to-r from-purple-500 to-pink-500 p-4 rounded-2xl">
                                    <UserCircle className="w-10 h-10 text-white" />
                                </div>
                            </div>
                        </div>
                        <div>
                            <CardTitle className="text-2xl font-bold text-white">{event?.name}</CardTitle>
                            <CardDescription className="text-gray-400 mt-2 text-base">
                                Join as a logged-in user to track all your event orders, or continue as a guest.
                            </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-6">
                        <Link href="/login">
                            <Button className="w-full h-14 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-lg shadow-lg shadow-purple-500/25">
                                <LogIn className="w-5 h-5 mr-2" />
                                Login / Sign Up
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            className="w-full h-14 text-lg border-white/20 text-gray-300 hover:bg-white/10 hover:text-white"
                            onClick={() => setShowAuthPrompt(false)}
                        >
                            Continue as Guest
                        </Button>
                        <p className="text-xs text-center text-gray-500 mt-4">
                            Logged-in users can view order history across all events
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- VIEW: Event Closed ---
    if (event.isClosed) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
                <Card className="w-full max-w-md bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10">
                    <CardHeader className="text-center pb-2">
                        <div className="mx-auto mb-4">
                            <div className="relative inline-block">
                                <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl blur-lg opacity-60"></div>
                                <div className="relative bg-gradient-to-r from-red-500 to-orange-500 p-4 rounded-2xl">
                                    <Lock className="w-8 h-8 text-white" />
                                </div>
                            </div>
                        </div>
                        <CardTitle className="text-2xl font-bold text-white">{event.name}</CardTitle>
                        <CardDescription className="text-gray-400 mt-2 text-lg">
                            This event is now closed.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="text-center space-y-6 pt-2">
                        <p className="text-gray-500">
                            The organizer is no longer accepting new orders for this event.
                        </p>
                        <Link href="/">
                            <Button className="bg-white/10 hover:bg-white/20 text-white border border-white/20 w-full">
                                Go to Homepage
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- VIEW: New Order Form ---
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 pb-32 md:pb-8">
            {/* Header */}
            <div className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/10">
                <div className="max-w-md mx-auto px-4 py-4">
                    <div className="flex items-center gap-3">
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                            <PartyPopper className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">{event.name}</h1>
                            <p className="text-sm text-gray-400">What would you like to have?</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-md mx-auto px-4 py-6 space-y-4">
                {event.products.map((product) => (
                    <Card
                        key={product._id}
                        className={`bg-white/5 border-white/10 transition-all duration-300 hover:bg-white/10 ${cart[product.name] > 0 ? 'border-purple-500/50 bg-purple-500/10' : ''
                            }`}
                    >
                        <CardContent className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-semibold text-lg text-white">{product.name}</h3>
                                {product.price > 0 && (
                                    <p className="text-sm font-medium text-purple-400">₹{product.price}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-3 bg-white/10 rounded-full p-1">
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-9 w-9 rounded-full hover:bg-white/20 text-gray-400 hover:text-red-400"
                                    onClick={() => updateQuantity(product.name, -1)}
                                    disabled={!cart[product.name]}
                                >
                                    <Minus className="w-4 h-4" />
                                </Button>
                                <span className="w-8 text-center font-bold text-white tabular-nums text-lg">
                                    {cart[product.name] || 0}
                                </span>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-9 w-9 rounded-full hover:bg-white/20 text-gray-400 hover:text-green-400"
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
            <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-xl border-t border-white/10 z-50">
                <div className="max-w-md mx-auto p-4">
                    {cartItemCount > 0 && cartTotal > 0 && (
                        <div className="flex justify-between items-center mb-3 text-sm">
                            <span className="text-gray-400">{cartItemCount} items</span>
                            <span className="font-bold text-white">₹{cartTotal}</span>
                        </div>
                    )}
                    <form onSubmit={submitOrder} className="flex gap-3">
                        <Input
                            placeholder="Enter your name"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                            required
                            className="flex-grow h-12 text-lg bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                        />
                        <Button
                            type="submit"
                            size="lg"
                            className="h-12 px-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold shadow-lg shadow-purple-500/25"
                            disabled={submitting || Object.keys(cart).length === 0}
                        >
                            {submitting ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4 mr-2" />
                                    Order
                                </>
                            )}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
