# Camping Friends MVP

Application sociale pour campeurs : rencontres, amis et chat en temps reel.

## Project Structure
```
/CampsFriends_ final
  /backend
  /frontend
```

## Installation

### Backend
1. `cd /Users/lucas.lvnnt/Library/CloudStorage/OneDrive-Personnel/site/CampsFriends teste et dev/CampsFriends_ final/backend`
2. `cp .env.example .env` and set your values
3. `npm install`
4. `npm run dev`

### Frontend
1. `cd /Users/lucas.lvnnt/Library/CloudStorage/OneDrive-Personnel/site/CampsFriends teste et dev/CampsFriends_ final/frontend`
2. `cp .env.example .env.local`
3. `npm install`
4. `npm run dev`

## Environment Variables

### Backend (`backend/.env`)
- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `ADMIN_EMAILS` (liste d'emails admin separes par des virgules)

### Frontend (`frontend/.env.local`)
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_SOCKET_URL`

## Database Schema (MongoDB)

### User
- `email` (unique, optional)
- `phone` (unique, optional)
- `passwordHash`
- `name`, `surname`, `age`, `bio`
- `likes`, `dislikes`, `hobbies` (arrays)
- `campsite`
- `profilePicUrl`
- `likedUsers`, `dislikedUsers`, `friends`, `blockedUsers`
- timestamps

### FriendRequest
- `from`, `to`
- `status` (`pending`, `accepted`, `refused`)
- timestamps

### Chat
- `participants` (2 users)
- `lastMessage`
- timestamps

### Message
- `chatId`, `from`, `to`, `body`
- timestamps

### Report
- `reporter`, `reported`, `reason`
- timestamps

## API Routes

### Auth
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Users
- `GET /api/users/me`
- `PUT /api/users/me`
- `POST /api/users/upload`
- `GET /api/users/swipe-feed`
- `POST /api/users/:id/like`
- `POST /api/users/:id/dislike`
- `POST /api/users/:id/block`
- `POST /api/users/:id/report`

### Friends
- `GET /api/friends/requests`
- `POST /api/friends/requests/:id/accept`
- `POST /api/friends/requests/:id/refuse`
- `GET /api/friends/list`

### Chats
- `GET /api/chats`
- `GET /api/chats/:id/messages`
- `POST /api/chats/:id/messages`

### Admin (JWT + email admin)
- `GET /api/admin/users` (liste des utilisateurs)
- `DELETE /api/admin/users/:id` (supprime un utilisateur)
- `GET /api/admin/users/export` (CSV)

### Campsites
- `GET /api/campsites/companies`
- `GET /api/campsites/:companyId`

## Realtime (Socket.IO)
- `chat:join` -> join chat room
- `chat:send` -> send message
- `chat:new` -> receive new message
- `game:invite` -> invite friend
- `game:invited` -> receive invite
- `game:join` -> join match
- `game:move` -> make move
- `game:state` -> receive board state
- `game:reset` -> reset board

## Notes
- Passwords are hashed with bcrypt.
- Routes are protected with JWT middleware.
- File uploads stored in `backend/uploads` and served at `/uploads`.

## Deploiement gratuit
Voir `DEPLOYMENT_FR.md` pour la mise en ligne (Vercel + Render + MongoDB Atlas).
