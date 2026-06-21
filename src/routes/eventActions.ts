import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

async function setEventStatus(eventId: number, clubId: string, status: string, extraSql: string = ''): Promise<void> {
  await withConnection(async (conn) => {
    const [check] = await conn.query('SELECT id FROM event WHERE id = ? AND club_id = ?', [eventId, clubId]);
    if (!(check as any[]).length) throw new Error('Event not found');
    await conn.query(`UPDATE event SET status = ?, updated_at = NOW() ${extraSql} WHERE id = ?`, [status, eventId]);
  });
}

// POST /event/:id/publish
router.post('/event/:id/publish', async (req: Request, res: Response) => {
  try {
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));
    await setEventStatus(eventId, clubId, 'Published', ', published_at = NOW()');
    return res.json(successResponse({ status: 'Published' }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /event/:id/close
router.post('/event/:id/close', async (req: Request, res: Response) => {
  try {
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));
    await setEventStatus(eventId, clubId, 'Closed');
    return res.json(successResponse({ status: 'Closed' }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /event/:id/complete
router.post('/event/:id/complete', async (req: Request, res: Response) => {
  try {
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));
    await setEventStatus(eventId, clubId, 'Completed', ', completed_at = NOW()');
    return res.json(successResponse({ status: 'Completed' }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /event/:id/cancel
router.post('/event/:id/cancel', async (req: Request, res: Response) => {
  try {
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));
    await setEventStatus(eventId, clubId, 'Cancelled', ', cancelled_at = NOW()');
    return res.json(successResponse({ status: 'Cancelled' }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /event/:id/rating
router.post('/event/:id/rating', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));

    const { registration_id, event_rating, leader_rating, location_rating, comments } = req.body;
    if (!registration_id || event_rating == null || leader_rating == null || location_rating == null) {
      return res.status(400).json(errorResponse('registration_id, event_rating, leader_rating and location_rating are required'));
    }

    const ratingId = await withConnection(async (conn) => {
      const [regCheck] = await conn.query(
        "SELECT id FROM registration WHERE id = ? AND event_id = ? AND status = 'Confirmed'",
        [registration_id, eventId]
      );
      if (!(regCheck as any[]).length) throw new Error('Registration not found or not confirmed');

      const [existing] = await conn.query('SELECT id FROM event_rating WHERE registration_id = ?', [registration_id]);
      if ((existing as any[]).length) {
        const existingId = (existing as any[])[0].id;
        await conn.query(
          'UPDATE event_rating SET event_rating = ?, leader_rating = ?, location_rating = ?, comments = ?, submitted_at = NOW() WHERE id = ?',
          [event_rating, leader_rating, location_rating, comments || null, existingId]
        );
        return existingId;
      }

      const [result] = await conn.query(
        `INSERT INTO event_rating (event_id, registration_id, event_rating, leader_rating, location_rating, comments, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [eventId, registration_id, event_rating, leader_rating, location_rating, comments || null]
      );
      return (result as any).insertId;
    });

    return res.status(201).json(successResponse({ rating_id: ratingId }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg.includes('not found') ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /event/:id/attendance-register
router.post('/event/:id/attendance-register', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));
    const eventId = Number(req.params.id);
    if (!eventId) return res.status(400).json(errorResponse('Invalid event id'));

    const fileCode = `REGISTER-${eventId}-${Date.now()}`;

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM event WHERE id = ? AND club_id = ?', [eventId, clubId]);
      if (!(check as any[]).length) throw new Error('Event not found');
      await conn.query(
        'INSERT INTO attendance_register (event_id, file_code, generated_by_user_id, generated_at) VALUES (?, ?, 0, NOW())',
        [eventId, fileCode]
      );
    });

    return res.status(201).json(successResponse({ file_code: fileCode }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Event not found' ? 404 : 500).json(errorResponse(msg));
  }
});

export default router;
