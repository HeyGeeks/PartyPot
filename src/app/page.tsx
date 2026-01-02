'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Loader2, LogIn, LayoutDashboard, PartyPopper, Users, CreditCard, ClipboardList, Sparkles, Menu, X, ChevronDown, Zap, Shield, Clock, ArrowRight, Heart, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { getAuthToken } from '@/lib/auth';
import Link from 'next/link';
import Image from 'next/image';

interface Product {
  name: string;
  price: number;
}

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [eventName, setEventName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [products, setProducts] = useState<Product[]>([{ name: '', price: 0 }]);

  // useEffect(() => {
  //   const token = getAuthToken();
  //   if (token) {
  //     router.push('/dashboard');
  //   }
  //   setIsLoggedIn(!!token);
  // }, [router]);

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

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  const features = [
    {
      icon: <PartyPopper className="w-8 h-8" />,
      title: 'Create Events Instantly',
      description: 'Set up your party or event in seconds with our intuitive interface.'
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: 'Manage Orders',
      description: 'Track all attendee orders in real-time with our powerful dashboard.'
    },
    {
      icon: <CreditCard className="w-8 h-8" />,
      title: 'UPI Payments',
      description: 'Seamless payment integration with UPI for quick and easy transactions.'
    },
    {
      icon: <ClipboardList className="w-8 h-8" />,
      title: 'Custom Menus',
      description: 'Create personalized menus with unlimited items and pricing options.'
    }
  ];

  const steps = [
    { number: '01', title: 'Create Event', description: 'Fill in event details and set your menu items' },
    { number: '02', title: 'Share Link', description: 'Send the unique event link to your guests' },
    { number: '03', title: 'Collect Orders', description: 'Watch orders come in through your dashboard' },
    { number: '04', title: 'Party Time!', description: 'Use the summary to fulfill all orders perfectly' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-slate-900/70 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl blur-lg opacity-60"></div>
                <div className="relative bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                  <PartyPopper className="w-6 h-6 text-white" />
                </div>
              </div>
              <span className="text-xl md:text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                PartyPot
              </span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <button onClick={() => scrollToSection('features')} className="text-gray-300 hover:text-white transition-colors text-sm font-medium">
                Features
              </button>
              <button onClick={() => scrollToSection('how-it-works')} className="text-gray-300 hover:text-white transition-colors text-sm font-medium">
                How It Works
              </button>
              <button onClick={() => scrollToSection('create-event')} className="text-gray-300 hover:text-white transition-colors text-sm font-medium">
                Create Event
              </button>
            </div>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-3">
              {isLoggedIn ? (
                <Link href="/dashboard">
                  <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-purple-500/25">
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button variant="outline" className="bg-transparent border-purple-500/50 text-purple-300 hover:bg-purple-500/20 hover:text-white">
                    <LogIn className="w-4 h-4 mr-2" />
                    Login
                  </Button>
                </Link>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 text-gray-300 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900/95 backdrop-blur-xl border-t border-white/10">
            <div className="px-4 py-4 space-y-3">
              <button
                onClick={() => scrollToSection('features')}
                className="block w-full text-left px-4 py-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection('how-it-works')}
                className="block w-full text-left px-4 py-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection('create-event')}
                className="block w-full text-left px-4 py-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                Create Event
              </button>
              <div className="pt-3 border-t border-white/10">
                {isLoggedIn ? (
                  <Link href="/dashboard" className="block">
                    <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      Dashboard
                    </Button>
                  </Link>
                ) : (
                  <Link href="/login" className="block">
                    <Button variant="outline" className="w-full bg-transparent border-purple-500/50 text-purple-300 hover:bg-purple-500/20">
                      <LogIn className="w-4 h-4 mr-2" />
                      Login
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 md:pt-40 pb-20 md:pb-32 px-4 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>

        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-full px-4 py-2 mb-8">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-purple-300">Manage your party orders effortlessly</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
            <span className="text-white">Weekend Parties</span>
            <br />
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Create events, collect orders, and manage payments all in one place.
            Perfect for pizza nights, potlucks, and any group gathering.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              onClick={() => scrollToSection('create-event')}
              className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-8 py-6 text-lg shadow-2xl shadow-purple-500/30 hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Your Event
            </Button>
            <Button
              variant="outline"
              onClick={() => scrollToSection('how-it-works')}
              className="w-full sm:w-auto bg-transparent border-white/20 text-gray-300 hover:bg-white/10 px-8 py-6 text-lg"
            >
              See How It Works
              <ChevronDown className="w-5 h-5 ml-2" />
            </Button>
          </div>

          {/* Stats */}
          {/* <div className="mt-16 md:mt-24 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 max-w-4xl mx-auto">
            {[
              { value: '10K+', label: 'Events Created' },
              { value: '50K+', label: 'Orders Managed' },
              { value: '₹5L+', label: 'Transactions' },
              { value: '4.9★', label: 'User Rating' }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div> */}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-10 md:py-20 px-2 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/30 to-transparent pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              How It Works
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Get started in just 4 simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-1/2 w-full h-0.5 bg-gradient-to-r from-purple-500/50 to-transparent"></div>
                )}
                <div className="relative text-center p-6">
                  <div className="inline-block mb-6">
                    <span className="text-6xl md:text-7xl font-bold bg-gradient-to-b from-purple-400/40 to-transparent bg-clip-text text-transparent">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{step.title}</h3>
                  <p className="text-gray-400">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Create Event Form Section */}
      <section id="create-event" className="py-10 md:py-20 px-2 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/50 to-transparent pointer-events-none"></div>

        <div className="max-w-3xl mx-auto relative z-10">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              Create Your Event
            </h2>
            <p className="text-gray-400 text-lg">
              Fill in the details below to get started
            </p>
          </div>

          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-center text-white flex items-center justify-center gap-2">
                <PartyPopper className="w-6 h-6 text-purple-400" />
                Event Details
              </CardTitle>
              <CardDescription className="text-center text-gray-400">
                Set up your event and start collecting orders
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
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-10 md:py-20 px-2 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              Everything You Need
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Powerful features to make your event management a breeze
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group relative p-6 md:p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/50 transition-all duration-300 hover:bg-white/10 hover:scale-105"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-6 shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/50 transition-shadow">
                    <div className="text-white">{feature.icon}</div>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                  <p className="text-gray-400">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Highlights Section */}
      <section className="py-10 px-2">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: <Zap className="w-6 h-6" />, title: 'Lightning Fast', desc: 'Create events in under 60 seconds' },
              { icon: <Shield className="w-6 h-6" />, title: 'Secure & Private', desc: 'Your data is always protected' },
              { icon: <Clock className="w-6 h-6" />, title: 'Real-time Updates', desc: 'See orders as they come in' }
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-4 p-6 rounded-xl bg-gradient-to-br from-white/5 to-white/0 border border-white/10">
                <div className="p-3 rounded-lg bg-purple-500/20 text-purple-400">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-white mb-1">{item.title}</h4>
                  <p className="text-gray-400 text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/10">
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-4 py-12 md:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            {/* Brand */}
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                  <PartyPopper className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  PartyPot
                </span>
              </div>
              <p className="text-gray-400 max-w-sm mb-6">
                The ultimate platform for managing party orders. Create events, collect orders, and make your gatherings unforgettable.
              </p>
              <div className="flex gap-4">
                {/* <a href="#" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
                  <Twitter className="w-5 h-5" />
                </a>
                <a href="#" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
                  <Instagram className="w-5 h-5" />
                </a>
                <a href="#" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
                  <Github className="w-5 h-5" />
                </a> */}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-3">
                <li>
                  <button onClick={() => scrollToSection('features')} className="text-gray-400 hover:text-purple-400 transition-colors">
                    Features
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('how-it-works')} className="text-gray-400 hover:text-purple-400 transition-colors">
                    How It Works
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('create-event')} className="text-gray-400 hover:text-purple-400 transition-colors">
                    Create Event
                  </button>
                </li>
                {isLoggedIn && (
                  <li>
                    <Link href="/dashboard" className="text-gray-400 hover:text-purple-400 transition-colors">
                      Dashboard
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            {/* More Apps */}
            <div>
              <Image
                src="/pertypot-mini-app.png"
                alt="More Mini Apps"
                width={200}
                height={200}
              />
              <h4 className="text-white font-semibold mb-4">More Mini Apps</h4>
              <span className="text-gray-400 opacity-50 cursor-not-allowed">
                Coming Soon
              </span>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <a href="https://heygeeks.in" target="_blank" className="text-gray-500 text-sm">
              © {new Date().getFullYear()} HeyGeeks. All rights reserved.
            </a>
            <p className="text-gray-500 text-sm flex items-center gap-1">
              Made with <Heart className="w-4 h-4 text-pink-500 fill-pink-500" /> in India
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
