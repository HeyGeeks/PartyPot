'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Loader2, PartyPopper, ArrowRight, Sparkles, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

interface Product {
    name: string;
    price: number;
}

export default function CreateEventPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [eventName, setEventName] = useState('');
    const [upiId, setUpiId] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [products, setProducts] = useState<Product[]>([{ name: '', price: 0 }]);

    const addProduct = () => {
        setProducts([...products, { name: '', price: 0 }]);
    };

    const removeProduct = (index: number) => {
        const newProducts = products.filter((_, i) => i !== index);
        setProducts(newProducts);
    };

    const updateProduct = (index: number, field: keyof Product, value: string | number) => {
        const newProducts = [...products];
        (newProducts[index] as any)[field] = value;
        setProducts(newProducts);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch('/api/events', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    name: eventName,
                    upiId,
                    adminPassword,
                    products: products.filter(p => p.name.trim() !== ''),
                }),
            });

            const data = await res.json();
            if (data.success) {
                toast.success('Event created successfully!');
                router.push(`/event/${data.data._id}/admin`);
            } else {
                toast.error('Error creating event: ' + data.error);
            }
        } catch (error) {
            toast.error('Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 py-8 px-4">
            {/* Navigation */}
            <div className="max-w-3xl mx-auto mb-8">
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors group">
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Dashboard
                </Link>
            </div>

            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10">
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
                        Create New Event
                    </h1>
                    <p className="text-gray-400 text-lg">
                        Set up your event details and menu items
                    </p>
                </div>

                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-2xl font-bold text-center text-white flex items-center justify-center gap-2">
                            <PartyPopper className="w-6 h-6 text-purple-400" />
                            Event Details
                        </CardTitle>
                        <CardDescription className="text-center text-gray-400">
                            Fill in the information below to get started
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="eventName" className="text-gray-300">Event Name</Label>
                                <Input
                                    id="eventName"
                                    placeholder="e.g. Friday Pizza Night"
                                    value={eventName}
                                    onChange={(e) => setEventName(e.target.value)}
                                    required
                                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="upiId" className="text-gray-300">UPI ID (for payments)</Label>
                                    <Input
                                        id="upiId"
                                        placeholder="user@okhdfcbank"
                                        value={upiId}
                                        onChange={(e) => setUpiId(e.target.value)}
                                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="adminPassword" className="text-gray-300">Admin Password</Label>
                                    <Input
                                        id="adminPassword"
                                        type="password"
                                        placeholder="Secret code to manage event"
                                        value={adminPassword}
                                        onChange={(e) => setAdminPassword(e.target.value)}
                                        required
                                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                                    />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <Label className="text-gray-300">Menu Items</Label>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addProduct}
                                        className="bg-transparent border-purple-500/50 text-purple-300 hover:bg-purple-500/20 hover:text-white"
                                    >
                                        <Plus className="w-4 h-4 mr-2" /> Add Item
                                    </Button>
                                </div>

                                <div className="space-y-3">
                                    {products.map((product, index) => (
                                        <div key={index} className="flex gap-2 items-center">
                                            <Input
                                                placeholder="Item Name (e.g. Veg Pizza)"
                                                value={product.name}
                                                onChange={(e) => updateProduct(index, 'name', e.target.value)}
                                                required
                                                className="flex-grow bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                                            />
                                            <Input
                                                type="number"
                                                placeholder="Price"
                                                value={product.price}
                                                onChange={(e) => updateProduct(index, 'price', e.target.value)}
                                                className="w-24 bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/20"
                                            />
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeProduct(index)}
                                                disabled={products.length === 1}
                                                className="text-red-400 hover:text-red-300 hover:bg-red-500/20 disabled:opacity-30"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-4">
                                <Button
                                    type="submit"
                                    className="w-full text-lg py-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-xl shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-300"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                            Creating Event...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-5 h-5 mr-2" />
                                            Create Event
                                            <ArrowRight className="w-5 h-5 ml-2" />
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
