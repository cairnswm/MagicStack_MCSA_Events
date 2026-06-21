import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';

const router = Router();

// GET /public/event/:token - get public event info for registration page
router.get('/public/event/:token', async (req: Request, res: Response) => {
  try {
    const token = req.params.token;
    const data = await withConnection(async (conn) => {
      const [events] = await conn.query(
        `SELECT e.*, l.name as location_name, l.description as location_desc,
          l.directions, l.latitude, l.longitude, l.parking_type, l.parking_notes, l.vehicle_required
         FROM event e LEFT JOIN location l ON e.location_id = l.id
         WHERE e.id = ? AND e.status IN ('Published', 'Closed')`,
        [token]
      );
      if (!(events as any[]).length) return null;
      const event = (events as any[])[0];

      const [leaders] = await conn.query(
        'SELECT user_id FROM event_leader WHERE event_id = ?',
        [event.id]
      );

      const [indemnities] = await conn.query(
        `SELECT i.id, i.name, i.description, i.file_code, i.version
         FROM indemnity i WHERE i.active = 1 AND i.id IN (
           SELECT indemnity_id FROM event_indemnity WHERE event_id = ?
           UNION SELECT indemnity_id FROM location_indemnity WHERE location_id = ?
         )`,
        [event.id, event.location_id || 0]
      );

      const [statsRows] = await conn.query(
        `SELECT COUNT(DISTINCT id) as registration_count,
          COALESCE(SUM(attendee_count), 0) as attendee_count
         FROM registration WHERE event_id = ? AND status IN ('Confirmed', 'PendingPayment')`,
        [event.id]
      );
      const s = (statsRows as any[])[0];
      const used = Number(s.attendee_count);
      const remaining = event.capacity != null ? Math.max(0, event.capacity - used) : null;

      return {
        event: {
          id: event.id, title: event.title, summary: event.summary,
          description: event.description, meeting_instructions: event.meeting_instructions,
          start_at: event.start_at, end_at: event.end_at, whatsapp_link: event.whatsapp_link,
          google_photos_link: event.google_photos_link, member_fee: event.member_fee,
          guest_fee: event.guest_fee, currency_code: event.currency_code,
          capacity: event.capacity, status: event.status,
        },
        location: {
          name: event.location_name, description: event.location_desc,
          directions: event.directions, latitude: event.latitude, longitude: event.longitude,
          parking_type: event.parking_type, parking_notes: event.parking_notes,
          vehicle_required: event.vehicle_required,
        },
        leaders,
        indemnities,
        stats: {
          attendee_count: used,
          registration_count: Number(s.registration_count),
          remaining_capacity: remaining,
        },
      };
    });

    if (!data) return res.status(404).json(errorResponse('Event not found'));
    return res.json(successResponse(data));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// POST /public/event/:token/register - submit a registration for an event
router.post('/public/event/:token/register', async (req: Request, res: Response) => {
  try {
    const token = req.params.token;
    const {
      booking_name, booking_email, booking_mobile,
      vehicle_registration, vehicle_description,
      attendees, accepted_indemnity_ids,
    } = req.body;

    if (!booking_name || !booking_email || !booking_mobile) {
      return res.status(400).json(errorResponse('booking_name, booking_email and booking_mobile are required'));
    }
    if (!Array.isArray(attendees) || attendees.length === 0) {
      return res.status(400).json(errorResponse('At least one attendee is required'));
    }

    const result = await withConnection(async (conn) => {
      const [events] = await conn.query(
        "SELECT * FROM event WHERE id = ? AND status = 'Published'",
        [token]
      );
      if (!(events as any[]).length) throw new Error('Event not found or not open for registration');
      const event = (events as any[])[0];

      const memberCount = (attendees as any[]).filter((a) => a.membership_number).length;
      const guestCount = attendees.length - memberCount;
      const totalAmount = memberCount * Number(event.member_fee) + guestCount * Number(event.guest_fee);
      const bookingRef = `REG-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      let status = totalAmount > 0 ? 'PendingPayment' : 'Confirmed';
      let waitlistPosition: number | null = null;

      if (event.capacity != null) {
        const [capRows] = await conn.query(
          "SELECT COALESCE(SUM(attendee_count), 0) as used FROM registration WHERE event_id = ? AND status IN ('Confirmed', 'PendingPayment')",
          [event.id]
        );
        const used = Number((capRows as any[])[0].used);
        if (event.capacity - used < attendees.length) {
          status = 'Waitlisted';
          const [wlRows] = await conn.query(
            "SELECT COUNT(*) as cnt FROM registration WHERE event_id = ? AND status = 'Waitlisted'",
            [event.id]
          );
          waitlistPosition = Number((wlRows as any[])[0].cnt) + 1;
        }
      }

      const [regResult] = await conn.query(
        `INSERT INTO registration (club_id, event_id, status, booking_reference, booking_name, booking_email,
          booking_mobile, attendee_count, member_count, guest_count, total_amount, currency_code,
          vehicle_registration, vehicle_description, waitlist_position, registered_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), NOW())`,
        [event.club_id, event.id, status, bookingRef, booking_name, booking_email, booking_mobile,
          attendees.length, memberCount, guestCount, totalAmount, event.currency_code,
          vehicle_registration || null, vehicle_description || null, waitlistPosition]
      );
      const registrationId = (regResult as any).insertId;

      for (const a of attendees as any[]) {
        await conn.query(
          `INSERT INTO registration_attendee (registration_id, first_name, surname, email, mobile,
            membership_number, is_minor, attendee_type, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [registrationId, a.first_name, a.surname, a.email, a.mobile,
            a.membership_number || null, a.is_minor ? 1 : 0, a.membership_number ? 'member' : 'guest']
        );
      }

      if (Array.isArray(accepted_indemnity_ids)) {
        for (const id of accepted_indemnity_ids) {
          await conn.query(
            'INSERT IGNORE INTO registration_indemnity (registration_id, indemnity_id, accepted_at) VALUES (?, ?, NOW())',
            [registrationId, id]
          );
        }
      }

      return {
        registration_id: registrationId,
        booking_reference: bookingRef,
        status,
        total_amount: totalAmount,
        payment_id: null,
        payment_url: null,
      };
    });

    return res.status(201).json(successResponse(result));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

export default router;
