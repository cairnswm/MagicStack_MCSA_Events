import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

// GET /registration/:id
router.get('/registration/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const regId = Number(req.params.id);
    if (!regId) return res.status(400).json(errorResponse('Invalid registration id'));

    const data = await withConnection(async (conn) => {
      const [regs] = await conn.query('SELECT * FROM registration WHERE id = ? AND club_id = ?', [regId, clubId]);
      if (!(regs as any[]).length) return null;
      const registration = (regs as any[])[0];

      const [attendees] = await conn.query(
        `SELECT id, first_name, surname, email, mobile, membership_number, is_minor, attendee_type
         FROM registration_attendee WHERE registration_id = ?`,
        [regId]
      );
      const [indemnities] = await conn.query(
        `SELECT i.id, i.name, i.file_code, i.version, ri.accepted_at
         FROM indemnity i JOIN registration_indemnity ri ON i.id = ri.indemnity_id
         WHERE ri.registration_id = ?`,
        [regId]
      );
      const [events] = await conn.query(
        'SELECT id, title, summary, start_at, status FROM event WHERE id = ?',
        [registration.event_id]
      );

      return {
        registration,
        attendees,
        indemnities,
        payment: {
          payment_id: registration.payment_id,
          payment_reference: registration.payment_reference,
          payment_status: registration.payment_status,
          total_amount: registration.total_amount,
          currency_code: registration.currency_code,
        },
        event: (events as any[])[0] || null,
      };
    });

    if (!data) return res.status(404).json(errorResponse('Registration not found'));
    return res.json(successResponse(data));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// PUT /registration/:id - update vehicle details
router.put('/registration/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const regId = Number(req.params.id);
    if (!regId) return res.status(400).json(errorResponse('Invalid registration id'));

    const { vehicle_registration, vehicle_description } = req.body;

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM registration WHERE id = ? AND club_id = ?', [regId, clubId]);
      if (!(check as any[]).length) throw new Error('Registration not found');
      await conn.query(
        'UPDATE registration SET vehicle_registration = ?, vehicle_description = ?, updated_at = NOW() WHERE id = ?',
        [vehicle_registration || null, vehicle_description || null, regId]
      );
    });

    return res.json(successResponse({ registration_id: regId }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Registration not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// POST /registration/:id/cancel
router.post('/registration/:id/cancel', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const regId = Number(req.params.id);
    if (!regId) return res.status(400).json(errorResponse('Invalid registration id'));

    await withConnection(async (conn) => {
      const [regs] = await conn.query('SELECT * FROM registration WHERE id = ? AND club_id = ?', [regId, clubId]);
      if (!(regs as any[]).length) throw new Error('Registration not found');
      const reg = (regs as any[])[0];
      if (reg.status === 'Cancelled') throw new Error('Registration is already cancelled');

      await conn.query(
        "UPDATE registration SET status = 'Cancelled', cancelled_at = NOW(), updated_at = NOW() WHERE id = ?",
        [regId]
      );

      // Promote first eligible waitlisted registration when capacity becomes available
      const [evtRows] = await conn.query('SELECT capacity FROM event WHERE id = ?', [reg.event_id]);
      const evt = (evtRows as any[])[0];
      if (evt && evt.capacity != null) {
        const [capRows] = await conn.query(
          "SELECT COALESCE(SUM(attendee_count), 0) as used FROM registration WHERE event_id = ? AND status IN ('Confirmed', 'PendingPayment')",
          [reg.event_id]
        );
        const used = Number((capRows as any[])[0].used);
        if (evt.capacity > used) {
          const [waitlisted] = await conn.query(
            "SELECT id, attendee_count FROM registration WHERE event_id = ? AND status = 'Waitlisted' ORDER BY waitlist_position ASC LIMIT 1",
            [reg.event_id]
          );
          if ((waitlisted as any[]).length) {
            const next = (waitlisted as any[])[0];
            if (evt.capacity - used >= next.attendee_count) {
              await conn.query(
                "UPDATE registration SET status = 'Confirmed', confirmed_at = NOW(), waitlist_position = NULL, updated_at = NOW() WHERE id = ?",
                [next.id]
              );
            }
          }
        }
      }
    });

    return res.json(successResponse({ status: 'Cancelled' }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Registration not found' ? 404 : 400).json(errorResponse(msg));
  }
});

export default router;
