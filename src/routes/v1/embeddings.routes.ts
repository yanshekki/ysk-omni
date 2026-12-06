import { Router } from 'express';
import { embeddingsController } from '../../controllers/embeddings.controller';
import { createEmbeddingsSchema } from '../../dto/embeddings.dto';
import { requireApiKey } from '../../middlewares/auth.middleware';
import { chatRateLimiter } from '../../middlewares/rate-limit.middleware';
import { validate } from '../../middlewares/validate.middleware';

const router = Router();

router.post(
  '/',
  requireApiKey,
  chatRateLimiter,
  validate(createEmbeddingsSchema, 'body'),
  embeddingsController.create,
);

export default router;
