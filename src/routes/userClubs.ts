import { Router, Request, Response } from 'express';
import { withConnection } from '../utils/db';
import { errorResponse, successResponse } from '../utils/formatters';
import { getTenantId } from '../utils/tenant';

const router = Router();

// GET /user/:id/clubs
router.get('/user/:id/clubs', async (req: Request, res: Response) => {
  try {
    if (!getTenantId(req)) return res.status(400).json(errorResponse('Tenant id is required'));

    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json(errorResponse('A valid numeric user id is required'));
    }

    const clubs = await withConnection(async (conn) => {
      const [rows] = await conn.query(
        `SELECT
          c.id,
          c.code,
          c.name,
          c.description,
          c.email,
          c.phone,
          c.website,
          c.logo_image_code,
          cu.role,
          cu.created_at as joined_at
         FROM club_user cu
         JOIN club c ON c.id = cu.club_id
         WHERE cu.user_id = ?
         ORDER BY c.name ASC`,
        [userId]
      );

      return rows as any[];
    });

    return res.json(successResponse({ user_id: userId, clubs }));
  } catch (err) {
    return res.status(500).json(errorResponse(err instanceof Error ? err.message : 'Unknown error'));
  }
});

export default router;