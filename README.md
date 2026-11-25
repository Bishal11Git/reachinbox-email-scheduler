# MailFlow – Email Scheduler

A full-stack email scheduling and monitoring application developed for the Outbox Labs SDE Intern assignment.

## Features

- Google OAuth authentication
- Multiple email senders
- CSV and TXT recipient upload
- Configurable email scheduling
- Persistent BullMQ delayed jobs
- Configurable worker concurrency
- Redis-based hourly rate limiting
- Minimum delay between email sending permits
- Scheduled and sent email dashboards
- Elasticsearch-powered search
- Bull Board queue monitoring
- Ethereal SMTP email testing
- Scheduled job recovery after server restart
- Duplicate-send protection for completed emails

## Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL, Prisma ORM
- Queue: BullMQ, Redis
- Search: Elasticsearch
- Authentication: Google OAuth
- Email: Nodemailer, Ethereal SMTP
- Infrastructure: Docker Compose

## Architecture

```text
React Frontend
      |
Express REST API
      |
PostgreSQL + Prisma
      |
BullMQ + Redis
      |
Email Worker
      |
Ethereal SMTP
```

Elasticsearch provides email search, while Bull Board provides queue monitoring.

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/Bishal11Git/reachinbox-email-scheduler.git
cd reachinbox-email-scheduler
```

### 2. Start infrastructure

```bash
docker compose up -d
```

### 3. Configure environment variables

Create backend/.env with PostgreSQL, Redis, SMTP, Google OAuth, session, encryption and Elasticsearch configuration.

Create frontend/.env with:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
node dist/scripts/initializeElasticsearch.js
node dist/scripts/syncElasticsearch.js
npm start
```

### 5. Start frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Scheduling Implementation

Emails are stored in PostgreSQL and scheduled using persistent BullMQ delayed jobs without cron.

Redis-based rate limiting controls sending permits. Jobs exceeding the configured hourly limit are delayed rather than discarded.

Scheduled jobs missing from the queue are recovered during server startup.

## Live Application

https://toilet-make-lace-club.trycloudflare.com

## Known Limitations

- Hosting uses a temporary Cloudflare tunnel.
- Slack OAuth and notification integration are not completed.
- Exactly-once SMTP delivery is not guaranteed during unexpected interruptions.
- Elasticsearch synchronization may require manual recovery after indexing failures.
- Google OAuth access may be restricted by test-user configuration.

## Developer

Bishal Pandit

B.Tech Information Technology

Narula Institute of Technology

Batch 2027