# Event Management SaaS Backend API

This repository is the backend API for a multi-tenant Event Management SaaS platform used by clubs and organizations to manage events, registrations, payments, attendance, and feedback.

The backend is built with Node.js, Express, and TypeScript and acts as an orchestration layer over:

- Internal event, location, registration, attendance, and reporting data
- External authentication services (JWT validation)
- External payment services (payment request + callback lifecycle)
- External image/media services (image references and metadata)

## What The System Does

The backend supports the full event lifecycle for each club (tenant):

- Club-scoped event and location management
- Public and unlisted event registration via tokenized links
- Multi-attendee bookings with member vs guest pricing rules
- Capacity tracking by attendee count (not booking count)
- Waitlist handling and registration state transitions
- Payment initiation and payment status synchronization
- Indemnity capture and historical indemnity traceability
- Attendance register generation and storage
- Event ratings and comments after completion
- Audit logging and operational reporting data

## Multi-Tenant Model

Data isolation is tenant-first and club-scoped:

- Every secured API request includes tenant and club context headers
- Public registration endpoints resolve tenant/club from an event token
- Each club has independent events, locations, leaders, indemnities, and reports

## Core Backend Workflows

1. Club admins create and manage locations and events.
2. Events are published with a public registration token.
3. Participants register one or more attendees per booking.
4. The API calculates pricing per attendee using membership presence.
5. For paid bookings, the API creates a payment request in the payment service.
6. Payment callbacks update registration/payment status.
7. Leaders/admins access registrations, vehicle info, and attendance data.
8. Completed events accept ratings and feedback for reporting.

## Domain Model (Database)

The schema in `.github/database.sql` defines the backend domain entities and relationships, including:

- Tenant/club and membership: `club`, `club_user`
- Locations and media: `location`, `location_image`
- Indemnities: `indemnity`, `location_indemnity`, `event_indemnity`, `registration_indemnity`
- Events and leadership: `event`, `event_image`, `event_leader`
- Registrations and attendees: `registration`, `registration_attendee`
- Post-event quality and attendance artifacts: `event_rating`, `attendance_register`
- Platform traceability: `audit_log`

This model supports historical integrity requirements such as preserving registration and indemnity context even when event/location metadata changes later.

## API Surface (Specification-Driven)

Based on `.github/api-specification.md`, the backend exposes workflow-centric APIs such as:

- Public registration:
	- `GET /public/event/{token}`
	- `POST /public/event/{token}/register`
- Admin dashboard:
	- `GET /dashboard`
- Event management:
	- `GET /events`, `POST /events`, `GET /event/{id}`, `PUT /event/{id}`, `DELETE /event/{id}`
	- `POST /event/{id}/publish`, `/close`, `/complete`, `/cancel`
- Location management:
	- `GET /locations`, `POST /locations`, `GET /location/{id}`, `PUT /location/{id}`

Secured endpoints require:

- `X-Tenant-Id`
- `X-Club-Id`
- `Authorization: Bearer <JWT>`

Public endpoints are token-based and intentionally do not require those headers.

## Current Infrastructure Endpoints

This codebase currently includes foundational service and integration endpoints:

- `GET /<serverpath>/` - service status
- `GET /<serverpath>/health` - API health
- `GET /<serverpath>/db/health` - database connectivity health
- `POST /<serverpath>/payment` - payment request proxy
- `POST /<serverpath>/payment/webhook` - payment webhook processing

## Installation

```bash
npm install
```

## Environment Variables

Create `.env` in the project root using `example.env` as the template.

Important values include:

- `BASE_PATH` - must match deployment path
- `MAGICSTACK_PAYMENTS_API` - payments service base URL
- `PAYMENT_APIKEY` - API key sent as `X-APIKEY`

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

Build output:

- Compiles TypeScript into `dist/js/`
- Copies `package.json` into `dist/`
- Copies `.env` into `dist/`

## Run Production

```bash
npm start
```

## Deployment

### Server Setup

1. Create the deployment directory.
2. Create an FTP user rooted at that directory.
3. Deploy artifacts.
4. Configure a Node.js app to point to the directory.
5. Ensure Node.js version 20 is selected.
6. Start the app with `npm start`.

### Deploy Command

```bash
npm run deploy
```

This command does not restart the running app; restart must be performed separately.