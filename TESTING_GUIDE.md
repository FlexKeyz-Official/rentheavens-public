# Testing Guide for RentHeavens Fixes

## Quick Start Testing

### Prerequisites
- Dev server running: `npm run dev` (running on http://localhost:3000)
- Test users created with different roles
- Database populated with test listings

---

## Test Flow 1: Landlord Dashboard Activation

### Steps
1. **Open Browser Developer Tools** (F12)
   - Go to Network tab
   - Go to Console tab for any errors

2. **Scenario A: Create New Landlord User**
   ```
   - Sign up as new user: landlord_test@example.com / password123
   - Note the user ID (check database or dev logs)
   ```

3. **Promote User to Landlord Role**
   ```
   Option 1: Via Admin
   - Log in as admin
   - Go to /admin
   - Find user in database and update role to "LANDLORD"
   
   Option 2: Via Database
   - Execute: UPDATE User SET role = 'LANDLORD' WHERE email = 'landlord_test@example.com'
   ```

4. **Verify Dashboard Change**
   - Log in as the landlord user
   - Navigate to `/dashboard`
   - **Expected Result**: 
     ✅ Sidebar should show:
       - Conversations (instead of Messages)
       - My Listings (instead of Overview)
       - Notifications
       - Settings
   - Click "Conversations" → Should navigate to `/dashboard/landlord`

### Success Criteria
- ✅ Sidebar menu changes to landlord menu
- ✅ No 401/403 errors in Network tab
- ✅ Navigation to `/dashboard/landlord` works
- ✅ Page loads without errors

---

## Test Flow 2: Message System (Landlord to Client)

### Setup
1. **Create Two Test Users**
   ```
   User A (Client): client@test.com / password123
   User B (Landlord): landlord@test.com / password123
   ```

2. **Create Test Listing**
   - Log in as User B (Landlord)
   - Create a new listing OR
   - Have admin assign an existing listing to User B

3. **Promote User B to Landlord**
   - Execute: UPDATE User SET role = 'LANDLORD' WHERE email = 'landlord@test.com'

### Test Message Flow

#### Part 1: Client Sends Message to Landlord

1. **Log in as Client (User A)**
   - Go to `/listings` 
   - Find the listing created by User B
   - Click on the listing (opens `/listings/[id]`)

2. **Send Message**
   - Look for "Message Landlord" button (or chat button)
   - Click it → Modal/form should appear
   - Type message: "Hi, is this still available?"
   - Click Send/Submit
   - **Check Network Tab**: POST /api/chats should return 201 (created)
   - **Check Network Tab**: POST /api/messages should also succeed

3. **Verify Chat Created**
   - Message should appear in the modal
   - Modal should close or show success

#### Part 2: Landlord Views and Replies

1. **Log in as Landlord (User B)**
   - Navigate to `/dashboard`
   - Click "Conversations" in sidebar
   - Navigate to `/dashboard/landlord`

2. **Verify Chat List Loads**
   - **Expected**: Left column shows chat with Client (User A)
   - Shows: Listing name, Client email, Last message time
   - **Check Network Tab**: GET /api/chats should return the chat
   - **If nothing loads**:
     - Check Console for errors
     - Verify credentials: 'include' is being sent (should see rh_token in Request Headers)
     - Verify `/api/chats` returns data in Network response

3. **Open Chat and View Messages**
   - Click the chat in the left column
   - **Expected**: Right column loads messages
   - Shows: Client's message "Hi, is this still available?"
   - **Check Network Tab**: GET /api/messages?chatId=X should return messages

4. **Send Reply**
   - Type in message input: "Yes, it's available! When would you like to visit?"
   - Click Send button
   - **Expected**: 
     - Message appears immediately in conversation
     - Message shows as sent by landlord (different styling)
     - Check Network Tab: POST /api/messages returns 201

5. **Verify Notification Created**
   - A notification should be created for the client
   - Check database: Notification where userId=client_id, type='MESSAGE'

#### Part 3: Client Sees Reply

1. **Log in as Client (User A)**
   - Go to `/dashboard`
   - Click "Notifications" in sidebar
   - **Expected**: See notification about landlord's reply

2. **View Reply**
   - Navigate back to the listing OR
   - Click message notification
   - Open chat modal/view
   - Should see landlord's reply message

### Success Criteria
- ✅ Client can send initial message to landlord
- ✅ Chat created in database with both users
- ✅ Landlord can view chat in `/dashboard/landlord`
- ✅ Messages load properly with credentials
- ✅ Landlord can reply to messages
- ✅ Messages appear in real-time (or after refresh)
- ✅ Both users see complete message history
- ✅ Notifications created for both parties

### Debugging Tips
If messages don't load:

1. **Check Browser Network Tab**
   ```
   GET /api/chats - Should return 200 with chat list
   GET /api/messages?chatId=X - Should return 200 with messages
   POST /api/messages - Should return 201 on send
   ```

2. **Check Request Headers**
   - Cookie header should include `rh_token`
   - If missing, credentials: 'include' not working

3. **Check Response Status**
   - 401 = Auth failed (JWT not found or invalid)
   - 403 = Forbidden (user not authorized)
   - 404 = Chat/message not found (typo in chatId)
   - 500 = Server error (check server logs)

4. **Check Server Logs**
   - Should see "GET /api/chats 200" in dev server output
   - Look for any error messages

---

## Test Flow 3: Admin Landlord Assignment

### Setup
1. **Create Admin User** (if doesn't exist)
   ```
   Email: admin@test.com
   Role: ADMIN
   ```

2. **Create Multiple Landlord Users**
   ```
   landlord1@test.com → role: LANDLORD
   landlord2@test.com → role: LANDLORD
   landlord3@test.com → role: LANDLORD
   ```

3. **Have Multiple Listings**
   - Create or ensure several listings exist in database
   - Can be owned by any user, admin will reassign

### Test Assignment Flow

1. **Log in as Admin**
   - Email: admin@test.com
   - Navigate to `/admin`

2. **Find "Assign Landlord" Link**
   - Should be in left sidebar (new menu item with Users icon)
   - Click it → Navigate to `/admin/listings/assign-landlord`
   - **Check Network Tab**: 
     - GET /api/listings should load
     - GET /api/landlords should load

3. **View Listings List**
   - Left column should show all listings
   - Each listing shows:
     - Title
     - Current owner email
     - Location and price (optional)
   - **If empty**: 
     - Check Network response for /api/listings
     - Verify listings exist in database

4. **Select a Listing**
   - Click any listing in left column
   - **Expected**:
     - Listing highlights/selects
     - Right column updates to show "Selected Listing:"
     - Shows listing title and current owner

5. **Search for Landlord**
   - Type in search box: "landlord" or "landlord1@"
   - **Expected**:
     - Dropdown appears
     - Shows matching landlords
     - Search is case-insensitive

6. **Assign Landlord**
   - Click on a landlord email in dropdown
   - **Check Network Tab**: PATCH /api/admin/listings/[id] should return 200
   - **Expected UI Changes**:
     - Dropdown closes
     - Right column updates showing new owner
     - Left column listing shows new owner
     - Success message displayed

7. **Verify Assignment Persists**
   - Refresh the page (F5)
   - Go back to listings list
   - Verify the listing now shows new owner
   - Go to `/api/listings` directly and confirm in response

### Success Criteria
- ✅ Admin can navigate to assign-landlord page
- ✅ All listings load in left column
- ✅ Search filters landlords by email
- ✅ Admin can select and assign landlords
- ✅ Assignment persists after page refresh
- ✅ Only LANDLORD role users are shown in dropdown
- ✅ No 401/403 errors in Network tab
- ✅ Listing owner updates in database

### Debugging Tips

**Page doesn't load**:
- Check if user has ADMIN role
- Check Network tab for 403 Forbidden

**Listings empty**:
- Check Network /api/listings response
- Verify database has RentHeavenUnit records
- Check if user is authenticated

**Landlords not showing**:
- Check Network /api/landlords response
- Verify database has Users with role='LANDLORD'
- Check if user has proper permissions

**Assignment fails**:
- Check Network PATCH response for error message
- Verify selected user has role='LANDLORD'
- Check Network request includes listingId and userId

---

## Database Verification Queries

Run these in your database client to verify state:

### Check User Roles
```sql
SELECT id, email, role FROM User WHERE email LIKE '%test%' OR email LIKE '%admin%' OR email LIKE '%landlord%' LIMIT 20;
```

### Check Listings and Owners
```sql
SELECT 
  u.id, 
  u.title, 
  u.status, 
  u.userId, 
  owner.email as owner_email
FROM RentHeavenUnit u
LEFT JOIN User owner ON u.userId = owner.id
LIMIT 20;
```

### Check Chats
```sql
SELECT 
  c.id,
  c.listingId,
  c.landlordId,
  c.clientId,
  landlord.email as landlord_email,
  client.email as client_email,
  COUNT(m.id) as message_count,
  c.createdAt
FROM Chat c
LEFT JOIN User landlord ON c.landlordId = landlord.id
LEFT JOIN User client ON c.clientId = client.id
LEFT JOIN Message m ON c.id = m.chatId
GROUP BY c.id
LIMIT 20;
```

### Check Messages
```sql
SELECT 
  m.id,
  m.chatId,
  m.senderId,
  sender.email as sender_email,
  SUBSTRING(m.content, 1, 50) as content_preview,
  m.createdAt
FROM Message m
LEFT JOIN User sender ON m.senderId = sender.id
ORDER BY m.createdAt DESC
LIMIT 20;
```

### Check Notifications
```sql
SELECT 
  n.id,
  n.userId,
  user.email as user_email,
  n.type,
  n.message,
  n.read,
  n.createdAt
FROM Notification n
LEFT JOIN User user ON n.userId = user.id
ORDER BY n.createdAt DESC
LIMIT 20;
```

---

## Browser Console Commands

While on the dashboard, you can test API calls directly:

### Test Fetch Chats
```javascript
fetch('/api/chats', { credentials: 'include' })
  .then(r => r.json())
  .then(d => console.log('Chats:', d))
  .catch(e => console.error('Error:', e));
```

### Test Fetch Messages
```javascript
// Replace CHAT_ID with actual chat ID
fetch('/api/messages?chatId=CHAT_ID', { credentials: 'include' })
  .then(r => r.json())
  .then(d => console.log('Messages:', d))
  .catch(e => console.error('Error:', e));
```

### Test Send Message
```javascript
// Replace CHAT_ID with actual chat ID
fetch('/api/messages', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ chatId: 'CHAT_ID', content: 'Test message from console' })
})
  .then(r => r.json())
  .then(d => console.log('Sent:', d))
  .catch(e => console.error('Error:', e));
```

### Check JWT Token
```javascript
document.cookie.split('; ').find(c => c.startsWith('rh_token'))
```

---

## Common Issues and Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| 401 Unauthorized | JWT token missing or invalid | Check rh_token cookie exists, clear cache and re-login |
| 403 Forbidden | User role not sufficient | Verify user has correct role (LANDLORD/ADMIN) |
| Empty listings/landlords | Data not in database | Create test data or check query filtering |
| Messages not loading | credentials not included | Verify fetch calls have `credentials: 'include'` |
| Chat not creating | Landlord and client same user | Use different test users |
| Dropdown not showing | CSS or React state issue | Check browser DevTools for errors |
| Page 404 | Route not created | Verify file exists at `/app/admin/listings/assign-landlord/page.tsx` |
| No notifications | Notification creation failing | Check /api/messages endpoint logs |

---

## Performance Notes

- Chat loading: ~200-500ms per fetch
- Message history: Loads all messages (consider pagination for large chats)
- Landlord list: O(n) search, should be fine for < 1000 landlords
- Listing assignment: Real-time update, no page refresh needed

---

## Final Checklist

- [ ] Dev server running without errors
- [ ] Test users created with correct roles
- [ ] Landlord dashboard activates correctly
- [ ] Messages send and receive properly
- [ ] Admin can assign landlords to listings
- [ ] All features persist across page refreshes
- [ ] No TypeScript errors in build
- [ ] No 401/403 errors in Network tab
- [ ] Database reflects all changes
