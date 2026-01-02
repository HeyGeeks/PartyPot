import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function POST(request) {
    try {
        await dbConnect();
        const body = await request.json();

        // Remove any userId from body - we only trust the JWT token
        delete body.userId;

        // Extract userId from JWT token if user is authenticated
        const token = request.cookies.get('wp_auth')?.value;
        if (token) {
            try {
                const decoded = jwt.verify(token, JWT_SECRET);
                // Convert userId string to MongoDB ObjectId
                if (decoded.userId) {
                    body.userId = new mongoose.Types.ObjectId(decoded.userId);
                    console.log('Order created by authenticated user:', decoded.userId);
                }
            } catch (e) {
                console.warn('Invalid token, creating order without userId:', e.message);
            }
        } else {
            console.log('No auth token found, creating order without userId (guest mode)');
        }

        // Check for duplicate username for guest users (or should we check for everyone to avoid confusion?)
        // User request: "if user is in guest mode then user name not duplicate"
        // It's safer to enforce uniqueness for the event regardless, but strictly required for guests.
        // Let's enforce it for guests as requested. 
        if (!body.userId && body.userName) {
            const existingOrder = await Order.findOne({
                eventId: body.eventId,
                userName: { $regex: new RegExp(`^${body.userName}$`, 'i') } // Case insensitive check
            });

            if (existingOrder) {
                return NextResponse.json(
                    { success: false, error: 'Username already taken for this event. Please choose another name.' },
                    { status: 400 }
                );
            }
        }

        const order = await Order.create(body);
        return NextResponse.json({ success: true, data: order }, { status: 201 });
    } catch (error) {
        console.error('Error creating order:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
