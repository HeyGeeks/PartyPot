# Authentication System Implementation

## What's New

I've added a comprehensive authentication system to the Weekend Party Order Manager that allows both organizers and customers to create accounts and track their activities.

## Key Features

### 1. **User Authentication**
- **Login/Signup**: Users can create accounts with email and password
- **Secure**: Passwords are hashed using bcrypt
- **JWT Tokens**: Session management using JSON Web Tokens stored in cookies
- **Persistent Sessions**: Users stay logged in for 7 days

### 2. **For Event Organizers**
- **Dashboard**: View and manage all your created events in one place
- **Event Ownership**: Events are automatically linked to your account when logged in
- **Quick Access**: Direct links to admin panels for each event
- **Copy Share Links**: Easy one-click copying of event URLs

### 3. **For Event Participants**
- **Login or Guest Mode**: When opening an event link, users can choose to:
  - **Login/Sign Up**: Track all their orders across multiple events
  - **Continue as Guest**: Place orders without creating an account
- **Order History**: Logged-in users can view all events they've participated in
- **Payment Status**: See payment status for all their orders

### 4. **Smart Features**
- **Auto-fill**: Logged-in users have their name pre-filled
- **Cookie Persistence**: Orders are remembered even for guests (via event-specific cookies)
- **User Linking**: Orders placed while logged in are linked to your account

## How It Works

### New User Flow:
1. **Visit Home Page** → See Login button
2. **Click Login** → Enter email/password or sign up
3. **Create Event** → Event automatically linked to your account
4. **Access Dashboard** → View all your events and orders

### Event Participant Flow:
1. **Open Event Link** → See auth prompt
2. **Choice**:
   - **Login**: Create/login to track order history
   - **Guest**: Continue without account
3. **Place Order** → Order saved (with user ID if logged in)
4. **Return Anytime** → See your order status

## Pages Added

- `/login` - Login and signup page
- `/dashboard` - User dashboard showing events and orders

## API Routes Added

- `/api/auth/login` - User login
- `/api/auth/signup` - User registration
- `/api/auth/me` - Verify authentication
- `/api/users/events` - Get user's created events
- `/api/users/orders` - Get user's order history

## Try It Out

1. **Create an Account**: Go to `/login` and sign up
2. **Create an Event**: Return to home and create an event (it will be linked to you)
3. **Visit Dashboard**: Click "Dashboard" to see your events
4. **Test Guest Mode**: Open an event link in incognito - you'll see the login/guest prompt
5. **Track Orders**: Login and place orders - they'll show in your dashboard

## Security Notes

- Passwords are hashed with bcrypt
- JWT tokens are stored in httpOnly cookies (client-side for this demo)
- Admin passwords for events remain separate from user accounts
- For production: Set a strong `JWT_SECRET` environment variable

## Benefits

✅ **Organizers**: Manage multiple events from one dashboard
✅ **Participants**: Track participation across all events
✅ **Flexibility**: Guest mode still available for casual users
✅ **No Duplicates**: Logged-in users can't accidentally create duplicate orders
✅ **Better UX**: Auto-filled names, persistent sessions, order history
