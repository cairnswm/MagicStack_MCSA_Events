import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

// GET /events
router.get('/events', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const { status, visibility, from_date, to_date } = req.query;
    const params: any[] = [clubId];
    let where = 'WHERE e.club_id = ?';
    if (status) { where += ' AND e.status = ?'; params.push(status); }
    if (visibility) { where += ' AND e.visibility = ?'; params.push(visibility); }
    if (from_date) { where += ' AND e.start_at >= ?'; params.push(from_date); }
    if (to_date) { where += ' AND e.start_at <= ?'; params.push(to_date); }

    const events = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT e.id, e.title, e.summary, e.status, e.visibility, e.start_at, e.end_at,
          e.member_fee, e.guest_fee, e.capacity, e.location_id, l.name as location_name,
          (SELECT COUNT(*) FROM registration r WHERE r.event_id = e.id AND r.status IN ('Confirmed','PendingPayment')) as registration_count,
          (SELECT COALESCE(SUM(r2.attendee_count), 0) FROM registration r2 WHERE r2.event_id = e.id AND r2.status = 'Confirmed') as attendee_count
         FROM event e LEFT JOIN location l ON e.location_id = l.id
         ${where} ORDER BY e.start_at DESC`,
        params
      );
      return rows;
    });

    return res.json(successResponse({ events }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// POST /events
router.post('/events', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const {
      status = 'Draft', visibility = 'Public', title, summary, description,
      meeting_instructions, location_id, whatsapp_link, google_photos_link,
      start_at, end_at, capacity, member_fee = 0, guest_fee = 0,
      leaders = [], images = [], indemnities = [],
    } = req.body;

    if (!title || !start_at) return res.status(400).json(errorResponse('title and start_at are required'));

    const eventId = await withConnection(async (conn) => {
      const [result] = await conn.query(
        `INSERT INTO event (club_id, location_id, status, visibility, title, summary, description,
          meeting_instructions, whatsapp_link, google_photos_link, start_at, end_at, capacity,
          member_fee, guest_fee, created_by_user_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW(), NOW())`,
        [clubId, location_id || null, status, visibility, title, summary || null, description || null,
          meeting_instructions || null, whatsapp_link || null, google_photos_link || null,
          start_at, end_at || null, capacity || null, member_fee, guest_fee]
      );
      const id = (result as any).insertId;

      for (const l of leaders as any[]) {
        await conn.query('INSERT IGNORE INTO event_leader (event_id, user_id, created_at) VALUES (?, ?, NOW())', [id, l.user_id]);
      }
      for (const img of images as any[]) {
        await conn.query('INSERT INTO event_image (event_id, image_code, display_order, created_at) VALUES (?, ?, ?, NOW())', [id, img.image_code, img.display_order || 0]);
      }
      for (const ind of indemnities as any[]) {
        await conn.query('INSERT IGNORE INTO event_indemnity (event_id, indemnity_id, created_at) VALUES (?, ?, NOW())', [id, ind.indemnity_id]);
      }
      return id;
    });

    return res.status(201).json(successResponse({ event_id: eventId }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /event/:id
router.get('/event/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));

    const data = await withConnection(async (conn) => {
      const [events] = await conn.query(
        `SELECT e.*, l.name as loc_name, l.description as loc_desc, l.directions,
          l.latitude, l.longitude, l.parking_type, l.parking_notes, l.vehicle_required
         FROM event e LEFT JOIN location l ON e.location_id = l.id
         WHERE e.id = ? AND e.club_id = ?`,
        [eventId, clubId]
      );
      if (!(events as any[]).length) return null;
      const event = (events as any[])[0];

      const [leaders] = await conn.query('SELECT * FROM event_leader WHERE event_id = ?', [eventId]);
      const [images] = await conn.query('SELECT * FROM event_image WHERE event_id = ? ORDER BY display_order', [eventId]);
      const [indemnities] = await conn.query(
        `SELECT i.id, i.name, i.description, i.file_code, i.version
         FROM indemnity i WHERE i.active = 1 AND i.id IN (
           SELECT indemnity_id FROM event_indemnity WHERE event_id = ?
           UNION SELECT indemnity_id FROM location_indemnity WHERE location_id = ?
         )`,
        [eventId, event.location_id || 0]
      );
      const [registrations] = await conn.query(
        `SELECT id, booking_reference, booking_name, status, attendee_count, total_amount, registered_at
         FROM registration WHERE event_id = ? ORDER BY registered_at DESC`,
        [eventId]
      );
      const [ratings] = await conn.query(
        'SELECT id, event_rating, leader_rating, location_rating, comments, submitted_at FROM event_rating WHERE event_id = ?',
        [eventId]
      );
      const [statsRows] = await conn.query(
        `SELECT COUNT(DISTINCT r.id) as registration_count, COALESCE(SUM(r.attendee_count), 0) as attendee_count,
          COUNT(DISTINCT CASE WHEN r.status = 'Waitlisted' THEN r.id END) as waitlist_count,
          COALESCE(SUM(CASE WHEN r.status = 'Confirmed' THEN r.total_amount ELSE 0 END), 0) as revenue_total
         FROM registration r WHERE r.event_id = ?`,
        [eventId]
      );
      const s = (statsRows as any[])[0];
      const used = Number(s.attendee_count);
      const remaining = event.capacity != null ? Math.max(0, event.capacity - used) : null;

      return {
        event,
        location: {
          name: event.loc_name, description: event.loc_desc, directions: event.directions,
          latitude: event.latitude, longitude: event.longitude, parking_type: event.parking_type,
          parking_notes: event.parking_notes, vehicle_required: event.vehicle_required,
        },
        leaders, images, indemnities, registrations, ratings,
        stats: {
          views: 0, whatsapp_clicks: 0, registration_link_clicks: 0,
          registration_count: Number(s.registration_count), attendee_count: used,
          waitlist_count: Number(s.waitlist_count), remaining_capacity: remaining,
          revenue_total: Number(s.revenue_total),
        },
      };
    });

    if (!data) return res.status(404).json(errorResponse('Event not found'));
    return res.json(successResponse(data));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// PUT /event/:id
router.put('/event/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));

    const {
      status, visibility, title, summary, description, meeting_instructions,
      location_id, whatsapp_link, google_photos_link, start_at, end_at,
      capacity, member_fee, guest_fee, leaders = [], images = [], indemnities = [],
    } = req.body;

    if (!title || !start_at) return res.status(400).json(errorResponse('title and start_at are required'));

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM event WHERE id = ? AND club_id = ?', [eventId, clubId]);
      if (!(check as any[]).length) throw new Error('Event not found');

      await conn.query(
        `UPDATE event SET status = ?, visibility = ?, title = ?, summary = ?, description = ?,
          meeting_instructions = ?, location_id = ?, whatsapp_link = ?, google_photos_link = ?,
          start_at = ?, end_at = ?, capacity = ?, member_fee = ?, guest_fee = ?, updated_at = NOW()
         WHERE id = ?`,
        [status, visibility, title, summary || null, description || null, meeting_instructions || null,
          location_id || null, whatsapp_link || null, google_photos_link || null, start_at,
          end_at || null, capacity || null, member_fee || 0, guest_fee || 0, eventId]
      );

      await conn.query('DELETE FROM event_leader WHERE event_id = ?', [eventId]);
      for (const l of leaders as any[]) {
        await conn.query('INSERT IGNORE INTO event_leader (event_id, user_id, created_at) VALUES (?, ?, NOW())', [eventId, l.user_id]);
      }

      await conn.query('DELETE FROM event_image WHERE event_id = ?', [eventId]);
      for (const img of images as any[]) {
        await conn.query('INSERT INTO event_image (event_id, image_code, display_order, created_at) VALUES (?, ?, ?, NOW())', [eventId, img.image_code, img.display_order || 0]);
      }

      await conn.query('DELETE FROM event_indemnity WHERE event_id = ?', [eventId]);
      for (const ind of indemnities as any[]) {
        await conn.query('INSERT IGNORE INTO event_indemnity (event_id, indemnity_id, created_at) VALUES (?, ?, NOW())', [eventId, ind.indemnity_id]);
      }
    });

    return res.json(successResponse({ event_id: eventId }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// DELETE /event/:id
router.delete('/event/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM event WHERE id = ? AND club_id = ?', [eventId, clubId]);
      if (!(check as any[]).length) throw new Error('Event not found');

      const [regCheck] = await conn.query(
        "SELECT COUNT(*) as cnt FROM registration WHERE event_id = ? AND status NOT IN ('Cancelled')",
        [eventId]
      );
      if (Number((regCheck as any[])[0].cnt) > 0) {
        throw new Error('Cannot delete event with active registrations. Cancel the event instead.');
      }

      await conn.query('DELETE FROM event_leader WHERE event_id = ?', [eventId]);
      await conn.query('DELETE FROM event_image WHERE event_id = ?', [eventId]);
      await conn.query('DELETE FROM event_indemnity WHERE event_id = ?', [eventId]);
      await conn.query('DELETE FROM event WHERE id = ?', [eventId]);
    });

    return res.json(successResponse({ success: true }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 400).json(errorResponse(msg));
  }
});

export default router;
