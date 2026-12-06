import type { Request, Response } from 'express';
import type { CreateEmbeddingsDto } from '../dto/embeddings.dto';
import { ExceptionFactory } from '../exceptions/exception.factory';
import { embeddingsService } from '../services/embeddings.service';
import { asyncHandler } from '../utils/async-handler';

export class EmbeddingsController {
  create = asyncHandler(async (req: Request, res: Response) => {
    if (!req.apiKey) throw ExceptionFactory.unauthorized();
    const dto = req.body as CreateEmbeddingsDto;
    const out = await embeddingsService.create(dto, req.apiKey);
    res.status(200).json(out);
  });
}

export const embeddingsController = new EmbeddingsController();
