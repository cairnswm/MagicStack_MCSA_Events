import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

// GET /dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const data = await withConnection(async (conn) => {
      const [clubRows] = await conn.query(
        'SELECT id, name, description, email, phone, website, logo_image_code FROM club WHERE id = ?',
        [clubId]
      );
      const club = (clubRows as any[])[0] || null;
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

      const [statsRows] = await conn.query(
        `SELECT
          (SELECT COUNT(*) FROM event WHERE club_id = ? AND status = 'Published' AND start_at > ?) as upcoming_events,
          (SELECT COUNT(*) FROM event WHERE club_id = ? AND status = 'Completed') as completed_events,
          (SELECT COUNT(*) FROM registration WHERE club_id = ? AND status IN ('Confirmed', 'PendingPayment')) as registrations,
          (SELECT COALESCE(SUM(attendee_count), 0) FROM registration WHERE club_id = ? AND status = 'Confirmed') as attendees,
          (SELECT COALESCE(SUM(total_amount), 0) FROM registration WHERE club_id = ? AND status = 'Confirmed') as revenue`,
        [clubId, now, clubId, clubId, clubId, clubId]
      );

      const [upcomingEvents] = await conn.query(
        `SELECT id, title, summary, start_at, end_at, status, visibility, member_fee, guest_fee
         FROM event WHERE club_id = ? AND status = 'Published' AND start_at > ?
         ORDER BY start_at LIMIT 5`,
        [clubId, now]
      );

      const [recentRegs] = await conn.query(
        `SELECT r.id, r.booking_reference, r.booking_name, r.status, r.attendee_count,
          r.total_amount, r.registered_at, e.title as event_title
         FROM registration r JOIN event e ON r.event_id = e.id
         WHERE r.club_id = ? ORDER BY r.registered_at DESC LIMIT 10`,
        [clubId]
      );

      const [recentRatings] = await conn.query(
        `SELECT er.id, er.event_rating, er.leader_rating, er.location_rating, er.comments,
          er.submitted_at, e.title as event_title
         FROM event_rating er JOIN event e ON er.event_id = e.id
         WHERE e.club_id = ? ORDER BY er.submitted_at DESC LIMIT 5`,
        [clubId]
      );

      return {
        club,
        statistics: (statsRows as any[])[0],
        upcoming_events: upcomingEvents,
        recent_registrations: recentRegs,
        recent_ratings: recentRatings,
      };
    });

    return res.json(successResponse(data));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

export default router;
