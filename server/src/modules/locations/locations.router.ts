import { Router } from 'express';
import { getLocations } from './locations.service';

export function createLocationsRouter() {
  const router = Router();
  router.get('/locations', (_req, res) => {
    res.status(200).json({ data: getLocations() });
  });
  return router;
}
