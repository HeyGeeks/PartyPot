'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Loader2, LogIn, LayoutDashboard } from 'lucide-react';
import { toast } from 'sonner';
import { getAuthToken } from '@/lib/auth';
import Link from 'next/link';

interface Product {
  name: string;
  price: number;
}

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [eventName, setEventName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [products, setProducts] = useState<Product[]>([{ name: '', price: 0 }]);

  useEffect(() => {
    // Check if user is logged in (for UI display only)
    const token = getAuthToken();
    setIsLoggedIn(!!token);
  }, []);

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
      // Note: userId is automatically extracted from auth cookie on the server
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Ensure cookies are sent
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
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl shadow-xl">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-3xl font-bold text-center text-neutral-800">Weekend Party Order Manager</CardTitle>
              <CardDescription className="text-center">Create a new event and start taking orders!</CardDescription>
            </div>
            <div className="flex gap-2">
              {isLoggedIn ? (
                <Link href="/dashboard">
                  <Button variant="outline" size="sm">
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    <LogIn className="w-4 h-4 mr-2" />
                    Login
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="eventName">Event Name</Label>
              <Input
                id="eventName"
                placeholder="e.g. Friday Pizza Night"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="upiId">UPI ID (for payments)</Label>
                <Input
                  id="upiId"
                  placeholder="user@okhdfcbank"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminPassword">Admin Password</Label>
                <Input
                  id="adminPassword"
                  type="password"
                  placeholder="Secret code to manage event"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Menu Items</Label>
                <Button type="button" variant="outline" size="sm" onClick={addProduct}>
                  <Plus className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </div>

              {products.map((product, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <Input
                    placeholder="Item Name (e.g. Veg Pizza)"
                    value={product.name}
                    onChange={(e) => updateProduct(index, 'name', e.target.value)}
                    required
                    className="flex-grow"
                  />
                  <Input
                    type="number"
                    placeholder="Price (Optional)"
                    value={product.price}
                    onChange={(e) => updateProduct(index, 'price', e.target.value)}
                    className="w-24"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeProduct(index)}
                    disabled={products.length === 1}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button type="submit" className="w-full text-lg" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Create Event
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
