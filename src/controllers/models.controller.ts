import type { Request, Response } from 'express';
import path from 'node:path';
import { omniHome } from '../config/omni-home';
import { env } from '../config/env';
import { AUDIT_ACTIONS, ROLES } from '../config/constants';
import { modelsService } from '../services/models.service';
import { asyncHandler } from '../utils/async-handler';
import { pullModel } from '../services/hf/client';
import { recordPullIfOk } from '../services/hf/record-pull';
import { makeEntryId } from '../services/hf/registry';
import { parseHfSpec } from '../services/hf/spec';
import { ExceptionFactory } from '../exceptions/exception.factory';
import { isModelAllowed } from '../utils/model-allowlist';
import { normalizeApiKeyRole } from '../utils/role-normalize';
import { auditService } from '../services/audit.service';
import { requestIp } from '../utils/client-ip';

function assertPullModelAllowed(req: Request, specRaw: string): void {
  const key = req.apiKey;
  if (!key) throw ExceptionFactory.unauthorized();
  const role = normalizeApiKeyRole(key.role);
  if (!env.OMNI_CLIENT_MODEL_PULL && role !== ROLES.ADMIN) {
    throw ExceptionFactory.forbidden(
      'Model pull is disabled for client keys (OMNI_CLIENT_MODEL_PULL=false)',
    );
  }
  const list = key.allowedModels;
  if (!list || list.length === 0) return;
  let spec: { repoId: string; quant?: string };
  try {
    spec = parseHfSpec(specRaw);
  } catch {
    throw ExceptionFactory.modelNotAllowed(specRaw);
  }
  const candidates = [
    specRaw.trim(),
    spec.repoId,
    spec.quant ? `${spec.repoId}:${spec.quant}` : '',
    makeEntryId(spec.repoId, spec.quant),
  ].filter(Boolean);
  if (candidates.some((id) => isModelAllowed(key, id))) return;
  throw ExceptionFactory.modelNotAllowed(specRaw);
}

export class ModelsController {
  list = asyncHandler(async (req: Request, res: Response) => {
    const body = await modelsService.list(req.apiKey?.allowedModels);
    res.status(200).json(body);
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const model = await modelsService.get(
      String(req.params.model),
      req.apiKey?.allowedModels,
    );
    res.status(200).json(model);
  });

  pull = asyncHandler(async (req: Request, res: Response) => {
    const model = String(
      (req.body as { model?: string })?.model || '',
    ).trim();
    if (!model) {
      throw ExceptionFactory.validation('model is required');
    }
    assertPullModelAllowed(req, model);
    await auditService.log({
      apiKeyId: req.apiKey?.id ?? null,
      action: AUDIT_ACTIONS.MODEL_PULL,
      resource: 'model',
      resourceId: model.slice(0, 200),
      meta: {
        role: req.apiKey?.role,
        keyPrefix: req.apiKey?.keyPrefix,
      },
      ip: requestIp(req),
    });
    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson');
    const home = omniHome();
    const destDir = path.join(home, 'models');
    const write = (obj: unknown) => {
      res.write(`${JSON.stringify(obj)}\n`);
    };
    const result = await pullModel(model, destDir, (p) => write(p));
    const entry = recordPullIfOk(
      model,
      result,
      path.join(home, 'registry.json'),
    );
    modelsService.clearCache();
    write({ status: result.status, entry, reason: result.reason });
    res.end();
  });
}

export const modelsController = new ModelsController();
