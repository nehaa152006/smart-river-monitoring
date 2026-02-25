import { Router } from 'express';
const router = Router();
router.get('/', (req, res) => res.status(501).json({ message: 'Sensor data routes not implemented yet' }));
export default router;