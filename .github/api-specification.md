# API Design Principles

All secured endpoints require:

```http
X-Tenant-Id
X-Club-Id
Authorization: Bearer {JWT}
```

Public event registration endpoints do not require authentication and do not require club identifiers. Public access is provided through an event token.

All child collections are managed through their parent objects. Separate APIs do not exist for event images, event leaders, event indemnities, location images, location indemnities, registration attendees, or registration indemnities.

Responses are designed around screens and workflows rather than individual database tables. Detail endpoints return compound objects containing all information required to render the corresponding screen.

---

# Public Event Registration

## GET /public/event/{token}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  event: EventPublic;
  location: LocationPublic;
  leaders: EventLeaderPublic[];
  indemnities: IndemnitySummary[];
  stats: {
    attendee_count: number;
    registration_count: number;
    remaining_capacity: number;
  };
}
```

### Description

Returns all information required to display the public event registration page. The event token resolves the event, club, and tenant internally. Only publicly visible event information is returned.

---

## POST /public/event/{token}/register

### Request

```typescript
type Request = {
  booking_name: string;
  booking_email: string;
  booking_mobile: string;
  vehicle_registration?: string;
  vehicle_description?: string;

  attendees: {
    first_name: string;
    surname: string;
    email: string;
    mobile: string;
    membership_number?: string;
    is_minor: boolean;
  }[];

  accepted_indemnity_ids: number[];
}
```

### Response

```typescript
type Response = {
  registration_id: number;
  booking_reference: string;
  status: 'PendingPayment' | 'Confirmed' | 'Waitlisted';
  payment_id?: string;
  payment_url?: string;
  total_amount: number;
}
```

### Description

Creates a registration for the event. Capacity is validated using attendee count. Pricing is calculated per attendee based on the presence of a membership number. Applicable indemnities are recorded against the registration. If payment is required a payment request is created through the Payments service.

---

# Dashboard

## GET /dashboard

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  club: ClubSummary;

  statistics: {
    upcoming_events: number;
    completed_events: number;
    registrations: number;
    attendees: number;
    revenue: number;
  };

  upcoming_events: EventCard[];
  recent_registrations: RegistrationSummary[];
  recent_ratings: RatingSummary[];
}
```

### Description

Returns all information required to render the administration dashboard for the selected club.

---

# Events

## GET /events

### Request

```typescript
type Request = {
  status?: string;
  visibility?: string;
  from_date?: string;
  to_date?: string;
}
```

### Response

```typescript
type Response = {
  events: EventListItem[];
}
```

### Description

Returns events matching the supplied filters together with summary statistics used by event listing screens.

---

## POST /events

### Request

```typescript
type Request = EventUpsert;
```

### Response

```typescript
type Response = {
  event_id: number;
}
```

### Description

Creates a new event together with its leaders, images, indemnities, pricing, location association, capacity settings, and public registration token.

---

## GET /event/{id}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  event: EventDetails;

  location: LocationDetails;

  leaders: EventLeader[];

  images: EventImage[];

  indemnities: IndemnitySummary[];

  registrations?: RegistrationDetails[];

  ratings?: RatingSummary[];

  vehicles?: VehicleSummary[];

  payments?: PaymentSummary[];

  current_user_registration?: RegistrationSummary;

  stats: {
    views: number;
    whatsapp_clicks: number;
    registration_link_clicks: number;
    registration_count: number;
    attendee_count: number;
    waitlist_count: number;
    remaining_capacity: number;
    revenue_total: number;
  };
}
```

### Description

Returns the complete event screen. The response varies according to permissions. Leaders and administrators receive registration, vehicle, payment, and rating information. Normal users receive event information together with their own registration and public statistics.

---

## PUT /event/{id}

### Request

```typescript
type EventUpsert = {
  status: string;
  visibility: string;

  title: string;
  summary: string;
  description: string;
  meeting_instructions: string;

  location_id: number;

  whatsapp_link?: string;
  google_photos_link?: string;

  start_at: string;
  end_at?: string;

  capacity?: number;

  member_fee: number;
  guest_fee: number;

  leaders: {
    user_id: number;
  }[];

  images: {
    image_code: string;
    display_order: number;
  }[];

  indemnities: {
    indemnity_id: number;
  }[];
}
```

### Response

```typescript
type Response = {
  event_id: number;
}
```

### Description

Updates the event and reconciles all child collections. Existing registrations remain unchanged.

---

## DELETE /event/{id}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  success: boolean;
}
```

### Description

Deletes an event that has no registrations. Events containing registrations should be cancelled rather than deleted.

---

## POST /event/{id}/publish

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  status: 'Published';
}
```

### Description

Moves an event into the Published state and makes the registration link active.

---

## POST /event/{id}/close

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  status: 'Closed';
}
```

### Description

Closes registrations while retaining access to event information.

---

## POST /event/{id}/complete

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  status: 'Completed';
}
```

### Description

Marks an event as completed and enables participant ratings.

---

## POST /event/{id}/cancel

### Request

```typescript
type Request = {
  reason: string;
}
```

### Response

```typescript
type Response = {
  status: 'Cancelled';
}
```

### Description

Cancels the event and prevents further registrations.

---

# Locations

## GET /locations

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  locations: LocationSummary[];
}
```

### Description

Returns all locations available within the selected club.

---

## POST /locations

### Request

```typescript
type Request = LocationUpsert;
```

### Response

```typescript
type Response = {
  location_id: number;
}
```

### Description

Creates a location together with its images, parking configuration, and indemnities.

---

## GET /location/{id}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  location: LocationDetails;

  images: LocationImage[];

  indemnities: IndemnitySummary[];

  statistics: {
    event_count: number;
    attendee_count: number;
    average_rating: number;
  };

  recent_events: EventSummary[];
}
```

### Description

Returns the complete location screen.

---

## PUT /location/{id}

### Request

```typescript
type Request = LocationUpsert;
```

### Response

```typescript
type Response = {
  location_id: number;
}
```

### Description

Updates the location and reconciles all child collections.

---

## DELETE /location/{id}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  success: boolean;
}
```

### Description

Deletes a location that is not referenced by active events.

---

# Registrations

## GET /registration/{id}

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  registration: RegistrationDetails;

  attendees: RegistrationAttendee[];

  indemnities: AcceptedIndemnity[];

  payment: PaymentSummary;

  event: EventSummary;
}
```

### Description

Returns the complete registration screen.

---

## PUT /registration/{id}

### Request

```typescript
type Request = {
  vehicle_registration?: string;
  vehicle_description?: string;
}
```

### Response

```typescript
type Response = {
  registration_id: number;
}
```

### Description

Updates registration information that is permitted after registration.

---

## POST /registration/{id}/cancel

### Request

```typescript
type Request = {
  reason?: string;
}
```

### Response

```typescript
type Response = {
  status: 'Cancelled';
}
```

### Description

Cancels a registration and releases event capacity. Waiting-list promotion rules are applied automatically.

---

# Ratings

## POST /event/{id}/rating

### Request

```typescript
type Request = {
  registration_id: number;

  event_rating: number;
  leader_rating: number;
  location_rating: number;

  comments?: string;
}
```

### Response

```typescript
type Response = {
  rating_id: number;
}
```

### Description

Creates or updates a rating for a completed event.

---

# Attendance Registers

## POST /event/{id}/attendance-register

### Request

```typescript
type Request = {}
```

### Response

```typescript
type Response = {
  file_code: string;
}
```

### Description

Generates a PDF attendance register containing attendees, vehicles, leaders, event details, and applicable indemnities. The resulting PDF is stored through the Files service and returned as a file code.

---

# Reports

## GET /reports/events

### Request

```typescript
type Request = {
  from_date: string;
  to_date: string;
}
```

### Response

```typescript
type Response = {
  events: EventReportRow[];
}
```

### Description

Returns event performance and attendance statistics.

---

## GET /reports/registrations

### Request

```typescript
type Request = {
  from_date: string;
  to_date: string;
}
```

### Response

```typescript
type Response = {
  registrations: RegistrationReportRow[];
}
```

### Description

Returns registration and attendance information.

---

## GET /reports/payments

### Request

```typescript
type Request = {
  from_date: string;
  to_date: string;
}
```

### Response

```typescript
type Response = {
  payments: PaymentReportRow[];
}
```

### Description

Returns payment and revenue information obtained from registration records and payment service references.

---

## GET /reports/leaders

### Request

```typescript
type Request = {
  from_date: string;
  to_date: string;
}
```

### Response

```typescript
type Response = {
  leaders: LeaderReportRow[];
}
```

### Description

Returns leader participation, attendance, and rating statistics.

---

## GET /reports/locations

### Request

```typescript
type Request = {
  from_date: string;
  to_date: string;
}
```

### Response

```typescript
type Response = {
  locations: LocationReportRow[];
}
```

### Description

Returns location utilization, attendance, and rating statistics.
