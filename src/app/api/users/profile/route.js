import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function PUT(request) {
    try {
        const token = request.cookies.get('wp_auth')?.value;

        if (!token) {
            return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        await dbConnect();

        const { name, email, password } = await request.json();

        // Find user
        const user = await User.findById(decoded.userId);
        if (!user) {
            return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
        }

        // Update fields if provided
        if (name) user.name = name;
        if (email) user.email = email.toLowerCase();

        // Handle password update
        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            user.password = hashedPassword;
        }

        await user.save();

        return NextResponse.json({
            success: true,
            data: {
                _id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Profile update error:', error);
        if (error.code === 11000) {
            return NextResponse.json({ success: false, error: 'Email already in use' }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 });
    }
}
