import dbConnect from '@/lib/db';
import Event from '@/models/Event';
import Order from '@/models/Order';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function GET(request, { params }) {
    try {
        await dbConnect();
        const { id } = await params;
        const orders = await Order.find({ eventId: id });

        // Securely fetch event password for owner
        let eventSecret = null;
        const event = await Event.findById(id);

        const token = request.cookies.get('wp_auth')?.value;
        if (token && event) {
            try {
                const decoded = jwt.verify(token, JWT_SECRET);
                if (decoded.userId === event.userId?.toString()) {
                    eventSecret = {
                        adminPassword: event.adminPassword
                    };
                }
            } catch (e) { }
        }

        return NextResponse.json({ success: true, data: orders, eventSecret });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function PUT(request, { params }) {
    try {
        await dbConnect();
        const { id } = await params;
        const body = await request.json();
        // Can update products (prices) or close event
        const event = await Event.findByIdAndUpdate(id, body, { new: true });
        return NextResponse.json({ success: true, data: event });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function DELETE(request, { params }) {
    try {
        await dbConnect();
        const { id } = await params;

        // Delete the event
        const event = await Event.findByIdAndDelete(id);
        if (!event) {
            return NextResponse.json({ success: false, error: 'Event not found' }, { status: 404 });
        }

        // Delete associated orders
        await Order.deleteMany({ eventId: id });

        return NextResponse.json({ success: true, message: 'Event and associated orders deleted successfully' });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
