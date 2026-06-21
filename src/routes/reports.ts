import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

function requireClubAndDates(req: Request, res: Response): { clubId: string; from_date: string; to_date: string } | null {
  const tenantId = getTenantId(req);
  if (!tenantId) { res.status(400).json(errorResponse('Tenant id is required')); return null; }
  const clubId = getClubId(req);
  if (!clubId) { res.status(400).json(errorResponse('Club id is required (X-Club-Id header)')); return null; }
  const { from_date, to_date } = req.query as { from_date?: string; to_date?: string };
  if (!from_date || !to_date) { res.status(400).json(errorResponse('from_date and to_date are required')); return null; }
  return { clubId, from_date, to_date };
}

// GET /reports/events
router.get('/reports/events', async (req: Request, res: Response) => {
  try {
    const params = requireClubAndDates(req, res);
    if (!params) return;
    const { clubId, from_date, to_date } = params;

    const events = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT e.id, e.title, e.status, e.start_at, e.end_at,
          COUNT(DISTINCT r.id) as registration_count,
          COALESCE(SUM(r.attendee_count), 0) as attendee_count,
          COALESCE(SUM(CASE WHEN r.status = 'Confirmed' THEN r.total_amount ELSE 0 END), 0) as revenue,
          COALESCE(AVG(er.event_rating), 0) as avg_event_rating
         FROM event e
         LEFT JOIN registration r ON r.event_id = e.id AND r.status IN ('Confirmed', 'PendingPayment')
         LEFT JOIN event_rating er ON er.event_id = e.id
         WHERE e.club_id = ? AND e.start_at >= ? AND e.start_at <= ?
         GROUP BY e.id ORDER BY e.start_at`,
        [clubId, from_date, to_date]
      );
      return rows;
    });

    return res.json(successResponse({ events }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /reports/registrations
router.get('/reports/registrations', async (req: Request, res: Response) => {
  try {
    const params = requireClubAndDates(req, res);
    if (!params) return;
    const { clubId, from_date, to_date } = params;

    const registrations = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT r.id, r.booking_reference, r.booking_name, r.status, r.attendee_count,
          r.member_count, r.guest_count, r.total_amount, r.registered_at,
          e.title as event_title, e.start_at as event_start_at
         FROM registration r JOIN event e ON r.event_id = e.id
         WHERE r.club_id = ? AND r.registered_at >= ? AND r.registered_at <= ?
         ORDER BY r.registered_at`,
        [clubId, from_date, to_date]
      );
      return rows;
    });

    return res.json(successResponse({ registrations }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /reports/payments
router.get('/reports/payments', async (req: Request, res: Response) => {
  try {
    const params = requireClubAndDates(req, res);
    if (!params) return;
    const { clubId, from_date, to_date } = params;

    const payments = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT r.id, r.booking_reference, r.booking_name, r.total_amount, r.currency_code,
          r.payment_reference, r.payment_id, r.payment_status, r.registered_at,
          e.title as event_title
         FROM registration r JOIN event e ON r.event_id = e.id
         WHERE r.club_id = ? AND r.total_amount > 0 AND r.registered_at >= ? AND r.registered_at <= ?
         ORDER BY r.registered_at`,
        [clubId, from_date, to_date]
      );
      return rows;
    });

    return res.json(successResponse({ payments }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /reports/leaders
router.get('/reports/leaders', async (req: Request, res: Response) => {
  try {
    const params = requireClubAndDates(req, res);
    if (!params) return;
    const { clubId, from_date, to_date } = params;

    const leaders = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT el.user_id, COUNT(DISTINCT el.event_id) as event_count,
          COALESCE(SUM(r.attendee_count), 0) as total_attendees,
          COALESCE(AVG(er.leader_rating), 0) as avg_leader_rating
         FROM event_leader el
         JOIN event e ON e.id = el.event_id AND e.club_id = ? AND e.start_at >= ? AND e.start_at <= ?
         LEFT JOIN registration r ON r.event_id = e.id AND r.status = 'Confirmed'
         LEFT JOIN event_rating er ON er.event_id = e.id
         GROUP BY el.user_id ORDER BY event_count DESC`,
        [clubId, from_date, to_date]
      );
      return rows;
    });

    return res.json(successResponse({ leaders }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /reports/locations
router.get('/reports/locations', async (req: Request, res: Response) => {
  try {
    const params = requireClubAndDates(req, res);
    if (!params) return;
    const { clubId, from_date, to_date } = params;

    const locations = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT l.id, l.name, COUNT(DISTINCT e.id) as event_count,
          COALESCE(SUM(r.attendee_count), 0) as attendee_count,
          COALESCE(AVG(er.location_rating), 0) as avg_location_rating
         FROM location l
         JOIN event e ON e.location_id = l.id AND e.club_id = ? AND e.start_at >= ? AND e.start_at <= ?
         LEFT JOIN registration r ON r.event_id = e.id AND r.status = 'Confirmed'
         LEFT JOIN event_rating er ON er.event_id = e.id
         GROUP BY l.id ORDER BY event_count DESC`,
        [clubId, from_date, to_date]
      );
      return rows;
    });

    return res.json(successResponse({ locations }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

export default router;
