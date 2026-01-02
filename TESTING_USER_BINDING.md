# User Binding Fix - Complete Solution

## Problem Statement
Events and orders were not being properly bound to logged-in users. The dashboard was showing empty lists even when events/orders were created while logged in.

## Root Cause
1. **Frontend was sending `userId` in request body** - This was unreliable as it was decoded client-side using `jwt.decode()` which can be spoofed
2. **Type mismatch** - JWT stores `userId` as a string, but MongoDB queries need ObjectId for proper matching
3. **Backend wasn't converting userId** - The backend extracted userId from JWT but stored it as a string, causing query mismatches

## Fixes Applied

### 1. **Events API** (`/api/events/route.js`)
- ✅ Imports `mongoose` for ObjectId conversion
- ✅ Deletes any client-sent `userId` from request body (prevents spoofing)
- ✅ Extracts `userId` from JWT cookie using `jwt.verify()`
- ✅ Converts `userId` string to `mongoose.Types.ObjectId` before saving
- ✅ Added detailed console logging

### 2. **Orders API** (`/api/orders/route.js`)
- ✅ Same fixes as Events API
- ✅ Properly converts userId to ObjectId for database storage

### 3. **User Events API** (`/api/users/events/route.js`)
- ✅ Converts decoded `userId` to ObjectId before querying
- ✅ Added logging to track query results

### 4. **User Orders API** (`/api/users/orders/route.js`)
- ✅ Converts decoded `userId` to ObjectId before querying
- ✅ Added logging to track query results

### 5. **Frontend Home Page** (`/app/page.tsx`)
- ✅ Removed `jsonwebtoken` import (no longer needed client-side)
- ✅ Removed `userId` state variable
- ✅ Removed `userId` from request body
- ✅ Added `credentials: 'include'` to fetch for cookie transmission
- ✅ Simplified login detection to just check token existence

### 6. **Frontend Event Page** (`/app/event/[id]/page.tsx`)
- ✅ Removed `jsonwebtoken` import
- ✅ Removed `userId` state variable
- ✅ Removed `userId` from order submission body
- ✅ Added `credentials: 'include'` to fetch
- ✅ Changed token parsing to use simple `atob()` for username pre-fill

## How It Works Now

### Event Creation Flow:
1. User creates event on homepage
2. Frontend sends event data (WITHOUT userId)
3. Backend extracts JWT from `wp_auth` cookie
4. Backend verifies JWT and extracts `userId`
5. Backend converts userId string to MongoDB ObjectId
6. Event is created with proper ObjectId reference to user

### Order Creation Flow:
1. User places order on event page
2. Frontend sends order data (WITHOUT userId)
3. Backend extracts JWT from `wp_auth` cookie
4. Backend verifies JWT and extracts `userId`
5. Backend converts userId string to MongoDB ObjectId
6. Order is created with proper ObjectId reference to user

### Dashboard Query Flow:
1. User visits dashboard
2. Frontend calls `/api/users/events` and `/api/users/orders`
3. Backend extracts JWT from cookie, verifies it
4. Backend converts userId string to MongoDB ObjectId
5. Backend queries using ObjectId (proper type matching)
6. Results are returned and displayed

## How to Test

### Test 1: Event Creation
1. **Login** at `/login`
2. **Go to Home** (`/`) and create an event
3. **Check Server Console** - should show: `Event created by authenticated user: [userId]`
4. **Visit Dashboard** (`/dashboard`)
5. **Verify** - Your event should appear under "My Events"

### Test 2: Order Creation
1. **Login** (if not already)
2. **Open an event** from dashboard or direct link
3. **Place an order** (add items, enter name, submit)
4. **Check Server Console** - should show: `Order created by authenticated user: [userId]`
5. **Visit Dashboard**
6. **Verify** - Your order should appear under "My Orders"

### Test 3: Guest Mode
1. **Logout** or use incognito
2. **Open an event link**
3. **Click "Continue as Guest"**
4. **Place an order**
5. **Check Server Console** - should show: `No auth token found, creating order without userId`
6. Order is created without userId (guest order)

## Console Logs to Watch

**Successful Event Creation (Logged In):**
```
Event created by authenticated user: 6789abc123def456
```

**Successful Order Creation (Logged In):**
```
Order created by authenticated user: 6789abc123def456
```

**Dashboard Queries:**
```
Found 3 events for user: 6789abc123def456
Found 5 orders for user: 6789abc123def456
```

**Guest Mode:**
```
No auth token found, creating event without userId (guest mode)
```

## Troubleshooting

### Events/Orders Not Showing in Dashboard?
1. Check browser DevTools → Application → Cookies
   - Look for `wp_auth` cookie
2. Check server console for authentication logs
3. Clear all cookies, login fresh, create new event/order
4. Check MongoDB directly to verify userId field is populated

### Token Issues?
1. The `wp_auth` cookie should be set with:
   - `httpOnly: false` (for client-side access)
   - `SameSite: Lax`
   - Path: `/`
2. Login/Signup APIs set this cookie automatically

## Technical Notes

- MongoDB ObjectId as string: `"6789abc123def456"`
- MongoDB ObjectId in database: `ObjectId("6789abc123def456")`
- These must match types for queries to work
- `mongoose.Types.ObjectId(string)` converts string to ObjectId
