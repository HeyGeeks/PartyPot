import dbConnect from '@/lib/db';
import Event from '@/models/Event';
import { NextResponse } from 'next/server';

export async function POST(request, { params }) {
    try {
        await dbConnect();
        const { id } = await params;
        const { password } = await request.json();

        if (!password) {
            return NextResponse.json(
                { success: false, error: 'Password is required' },
                { status: 400 }
            );
        }

        const event = await Event.findById(id).select('adminPassword');

        if (!event) {
            return NextResponse.json(
                { success: false, error: 'Event not found' },
                { status: 404 }
            );
        }

        // Verify the password matches
        if (event.adminPassword === password) {
            return NextResponse.json({ success: true, message: 'Access granted' });
        } else {
            return NextResponse.json(
                { success: false, error: 'Incorrect password' },
                { status: 401 }
            );
        }
    } catch (error) {
        console.error('Error verifying password:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
        );
    }
}
