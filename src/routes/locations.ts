import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

function getClubId(req: Request): string {
  return req.header('x-club-id') || req.header('X-Club-Id') || (req.query.clubId as string) || '';
}

// GET /locations
router.get('/locations', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const locations = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT id, name, description, directions, latitude, longitude, parking_type,
          parking_notes, vehicle_required, active
         FROM location WHERE club_id = ? AND active = 1 ORDER BY name`,
        [clubId]
      );
      return rows;
    });

    return res.json(successResponse({ locations }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// POST /locations
router.post('/locations', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const {
      name, description, directions, latitude, longitude,
      parking_type = 'None', parking_notes, vehicle_required = false,
      images = [], indemnities = [],
    } = req.body;
    if (!name) return res.status(400).json(errorResponse('name is required'));

    const locationId = await withConnection(async (conn) => {
      const [result] = await conn.query(
        `INSERT INTO location (club_id, name, description, directions, latitude, longitude,
          parking_type, parking_notes, vehicle_required, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
        [clubId, name, description || null, directions || null, latitude || null, longitude || null,
          parking_type, parking_notes || null, vehicle_required ? 1 : 0]
      );
      const id = (result as any).insertId;

      for (const img of images as any[]) {
        await conn.query(
          'INSERT INTO location_image (location_id, image_code, display_order, created_at) VALUES (?, ?, ?, NOW())',
          [id, img.image_code, img.display_order || 0]
        );
      }
      for (const ind of indemnities as any[]) {
        await conn.query(
          'INSERT IGNORE INTO location_indemnity (location_id, indemnity_id, created_at) VALUES (?, ?, NOW())',
          [id, ind.indemnity_id]
        );
      }
      return id;
    });

    return res.status(201).json(successResponse({ location_id: locationId }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// GET /location/:id
router.get('/location/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const locationId = Number(req.params.id);
    if (!locationId) return res.status(400).json(errorResponse('Invalid location id'));

    const data = await withConnection(async (conn) => {
      const [locations] = await conn.query(
        'SELECT * FROM location WHERE id = ? AND club_id = ?',
        [locationId, clubId]
      );
      if (!(locations as any[]).length) return null;
      const location = (locations as any[])[0];

      const [images] = await conn.query(
        'SELECT * FROM location_image WHERE location_id = ? ORDER BY display_order',
        [locationId]
      );
      const [indemnities] = await conn.query(
        `SELECT i.id, i.name, i.description, i.file_code, i.version
         FROM indemnity i JOIN location_indemnity li ON i.id = li.indemnity_id
         WHERE li.location_id = ? AND i.active = 1`,
        [locationId]
      );
      const [statsRows] = await conn.query(
        `SELECT COUNT(DISTINCT e.id) as event_count,
          COALESCE(SUM(r.attendee_count), 0) as attendee_count,
          COALESCE(AVG(er.location_rating), 0) as average_rating
         FROM event e
         LEFT JOIN registration r ON r.event_id = e.id AND r.status = 'Confirmed'
         LEFT JOIN event_rating er ON er.event_id = e.id
         WHERE e.location_id = ?`,
        [locationId]
      );
      const [recentEvents] = await conn.query(
        'SELECT id, title, summary, start_at, end_at, status FROM event WHERE location_id = ? ORDER BY start_at DESC LIMIT 5',
        [locationId]
      );

      return {
        location, images, indemnities,
        statistics: (statsRows as any[])[0],
        recent_events: recentEvents,
      };
    });

    if (!data) return res.status(404).json(errorResponse('Location not found'));
    return res.json(successResponse(data));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

// PUT /location/:id
router.put('/location/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const locationId = Number(req.params.id);
    if (!locationId) return res.status(400).json(errorResponse('Invalid location id'));

    const {
      name, description, directions, latitude, longitude,
      parking_type, parking_notes, vehicle_required,
      images = [], indemnities = [],
    } = req.body;
    if (!name) return res.status(400).json(errorResponse('name is required'));

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM location WHERE id = ? AND club_id = ?', [locationId, clubId]);
      if (!(check as any[]).length) throw new Error('Location not found');

      await conn.query(
        `UPDATE location SET name = ?, description = ?, directions = ?, latitude = ?, longitude = ?,
          parking_type = ?, parking_notes = ?, vehicle_required = ?, updated_at = NOW()
         WHERE id = ?`,
        [name, description || null, directions || null, latitude || null, longitude || null,
          parking_type || 'None', parking_notes || null, vehicle_required ? 1 : 0, locationId]
      );

      await conn.query('DELETE FROM location_image WHERE location_id = ?', [locationId]);
      for (const img of images as any[]) {
        await conn.query(
          'INSERT INTO location_image (location_id, image_code, display_order, created_at) VALUES (?, ?, ?, NOW())',
          [locationId, img.image_code, img.display_order || 0]
        );
      }

      await conn.query('DELETE FROM location_indemnity WHERE location_id = ?', [locationId]);
      for (const ind of indemnities as any[]) {
        await conn.query(
          'INSERT IGNORE INTO location_indemnity (location_id, indemnity_id, created_at) VALUES (?, ?, NOW())',
          [locationId, ind.indemnity_id]
        );
      }
    });

    return res.json(successResponse({ location_id: locationId }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Location not found' ? 404 : 500).json(errorResponse(msg));
  }
});

// DELETE /location/:id
router.delete('/location/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!tenantId) return res.status(400).json(errorResponse('Tenant id is required'));
    const clubId = getClubId(req);
    if (!clubId) return res.status(400).json(errorResponse('Club id is required (X-Club-Id header)'));

    const locationId = Number(req.params.id);
    if (!locationId) return res.status(400).json(errorResponse('Invalid location id'));

    await withConnection(async (conn) => {
      const [check] = await conn.query('SELECT id FROM location WHERE id = ? AND club_id = ?', [locationId, clubId]);
      if (!(check as any[]).length) throw new Error('Location not found');

      const [evtCheck] = await conn.query(
        "SELECT COUNT(*) as cnt FROM event WHERE location_id = ? AND status NOT IN ('Cancelled', 'Completed')",
        [locationId]
      );
      if (Number((evtCheck as any[])[0].cnt) > 0) {
        throw new Error('Cannot delete location with active events');
      }

      await conn.query('DELETE FROM location_image WHERE location_id = ?', [locationId]);
      await conn.query('DELETE FROM location_indemnity WHERE location_id = ?', [locationId]);
      await conn.query('DELETE FROM location WHERE id = ?', [locationId]);
    });

    return res.json(successResponse({ success: true }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(msg === 'Location not found' ? 404 : 400).json(errorResponse(msg));
  }
});

export default router;
