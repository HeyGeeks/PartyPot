import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import Event from '@/models/Event';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function GET(request) {
    try {
        await dbConnect();

        const token = request.cookies.get('wp_auth')?.value;
        if (!token) {
            return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        // Convert userId string to MongoDB ObjectId for proper querying
        const userObjectId = new mongoose.Types.ObjectId(decoded.userId);
        const orders = await Order.find({ userId: userObjectId })
            .populate('eventId', 'name createdAt')
            .sort({ createdAt: -1 });

        console.log(`Found ${orders.length} orders for user: ${decoded.userId}`);
        return NextResponse.json({ success: true, data: orders });
    } catch (error) {
        console.error('Error fetching user orders:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
