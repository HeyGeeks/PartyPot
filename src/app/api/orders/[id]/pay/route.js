import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import { NextResponse } from 'next/server';

export async function PATCH(request, { params }) {
    try {
        await dbConnect();
        const { id } = await params;
        const { isPaid } = await request.json();
        const order = await Order.findByIdAndUpdate(id, { isPaid }, { new: true });
        return NextResponse.json({ success: true, data: order });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
