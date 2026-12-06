import { prisma } from '../config/database';
import { env } from '../config/env';
import { engineSlotService } from './engine-slot.service';
import { ipBlacklistService } from './ip-blacklist.service';
import { ddosPolicyService } from './ddos-policy.service';
import { abuseGuardService } from './abuse-guard.service';
import { settingsService } from './settings.service';
import { hardwareService } from './hardware.service';
import { vramScheduler } from './vram-scheduler';
import { engineManager } from './runtimes/engine-manager';
import { llamaServerBin } from './runtimes/llama-server';
import { mlxAvailable } from './runtimes/mlx';
import {
  getAbuseCounters,
  getConnectionsSnapshot,
} from '../middlewares/connection-tracker.middleware';
import { DEFAULT_PORT } from '../cli/lib/paths';

export class StatsService {
  async getDashboard() {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const now = new Date();

    const [
      totalChats,
      successChats,
      errorChats,
      chats24h,
      success24h,
      error24h,
      activeKeys,
      totalKeys,
      totalDocs,
      totalConversations,
      conversations24h,
      adminSessionsActive,
      mediaAssets,
      mediaAssets24h,
      mediaJobs,
      recentChats,
      statusGroups,
      model24h,
      banList,
      settings,
      raw24hSamples,
    ] = await Promise.all([
      prisma.chatRequest.count(),
      prisma.chatRequest.count({ where: { status: 'success' } }),
      prisma.chatRequest.count({
        where: { status: { in: ['error', 'timeout'] } },
      }),
      prisma.chatRequest.count({ where: { createdAt: { gte: since24h } } }),
      prisma.chatRequest.count({
        where: { createdAt: { gte: since24h }, status: 'success' },
      }),
      prisma.chatRequest.count({
        where: {
          createdAt: { gte: since24h },
          status: { in: ['error', 'timeout'] },
        },
      }),
      prisma.apiKey.count({ where: { isActive: true } }),
      prisma.apiKey.count(),
      prisma.document.count({ where: { deletedAt: null } }),
      prisma.chatConversation.count(),
      prisma.chatConversation.count({
        where: { updatedAt: { gte: since24h } },
      }),
      prisma.adminSession.count({ where: { expiresAt: { gt: now } } }),
      prisma.mediaAsset.count({ where: { deletedAt: null } }).catch(() => 0),
      prisma.mediaAsset
        .count({ where: { deletedAt: null, createdAt: { gte: since24h } } })
        .catch(() => 0),
      prisma.mediaJob.count().catch(() => 0),
      prisma.chatRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 12,
        select: {
          id: true,
          requestId: true,
          model: true,
          status: true,
          durationMs: true,
          policyMode: true,
          createdAt: true,
          stream: true,
          apiKey: { select: { name: true, keyPrefix: true } },
        },
      }),
      prisma.chatRequest.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.chatRequest.groupBy({
        by: ['model'],
        where: { createdAt: { gte: since24h } },
        _count: { _all: true },
        orderBy: { _count: { model: 'desc' } },
        take: 6,
      }),
      ipBlacklistService.list().catch(() => []),
      settingsService.getAll().catch(() => null),
      prisma.chatRequest
        .findMany({
          where: { createdAt: { gte: since24h } },
          select: { createdAt: true, status: true, durationMs: true },
          orderBy: { createdAt: 'asc' },
          take: 5000,
        })
        .catch(() => []),
    ]);

    const policy = await ddosPolicyService.get().catch(() =>
      ddosPolicyService.getSync(),
    );
    const snap = getConnectionsSnapshot();
    const counters = getAbuseCounters();

    const successRateAll =
      totalChats > 0 ? Math.round((successChats / totalChats) * 1000) / 10 : 0;
    const successRate24h =
      chats24h > 0 ? Math.round((success24h / chats24h) * 1000) / 10 : 0;

    const encryptionReady = env.encryptionKey?.length === 32;

    // Build 24 hourly buckets ending at current hour + latency percentiles
    const bucketEndHour = new Date(now);
    bucketEndHour.setMinutes(0, 0, 0);
    const buckets = Array.from({ length: 24 }, (_, idx) => {
      const startMs = bucketEndHour.getTime() - (23 - idx) * 3_600_000;
      const d = new Date(startMs);
      const hh = `${String(d.getHours()).padStart(2, '0')}:00`;
      return {
        hour: hh,
        startMs,
        ok: 0,
        err: 0,
        durSum: 0,
        durCount: 0,
      };
    });
    const durations: number[] = [];
    for (const row of raw24hSamples) {
      const ts = new Date(row.createdAt).getTime();
      const diffHours = Math.floor((ts - buckets[0].startMs) / 3_600_000);
      const slot = Math.min(23, Math.max(0, diffHours));
      if (row.status === 'success') buckets[slot].ok += 1;
      else if (row.status === 'error' || row.status === 'timeout')
        buckets[slot].err += 1;
      if (typeof row.durationMs === 'number' && row.durationMs > 0) {
        buckets[slot].durSum += row.durationMs;
        buckets[slot].durCount += 1;
        durations.push(row.durationMs);
      }
    }
    durations.sort((a, b) => a - b);
    const avgLatencyMs24h = durations.length
      ? Math.round(durations.reduce((s, n) => s + n, 0) / durations.length)
      : 0;
    const p95LatencyMs24h = durations.length
      ? durations[Math.min(durations.length - 1, Math.floor(durations.length * 0.95))]
      : 0;
    const hourly24h = buckets.map((b) => ({
      hour: b.hour,
      ok: b.ok,
      err: b.err,
      avgMs: b.durCount > 0 ? Math.round(b.durSum / b.durCount) : 0,
    }));

    const hw = hardwareService.getProfile();
    const vramSnap = vramScheduler.snapshot();
    const loadedEngines = engineManager.list();

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        chats: totalChats,
        success: successChats,
        errors: errorChats,
        chats24h,
        success24h,
        error24h,
        successRate: successRateAll,
        successRate24h,
        avgLatencyMs24h,
        p95LatencyMs24h,
        activeKeys,
        totalKeys,
        documents: totalDocs,
        conversations: totalConversations,
        conversations24h,
        adminSessions: adminSessionsActive,
        mediaAssets,
        mediaAssets24h,
        mediaJobs,
        bans: Array.isArray(banList) ? banList.length : 0,
        autoBanTotal: abuseGuardService.getAutoBanTotal(),
      },
      hourly24h,
      compute: {
        hardware: hw,
        usedMb: vramSnap.usedMb,
        budgetMb: vramSnap.budgetMb || hw.recommendedBudgetMb,
        loaded: loadedEngines,
        hasLocalRuntime: Boolean(llamaServerBin() || mlxAvailable()),
      },
      statusBreakdown: Object.fromEntries(
        statusGroups.map((g) => [g.status, g._count.status]),
      ),
      models24h: model24h.map((m) => ({
        model: m.model,
        requests: m._count._all,
      })),
      concurrency: {
        active: engineSlotService.activeCount,
        max: engineSlotService.maxConcurrent,
      },
      queue: await this.getQueueSnapshot(),
      safety: settings
        ? {
            globalSafeMode: settings.globalSafeMode,
            safeToolsMode: settings.safeToolsMode,
            safeMaxTurns: settings.safeMaxTurns,
            safeTimeoutMs: settings.safeTimeoutMs,
            defaultModel: settings.defaultModel,
          }
        : null,
      protection: {
        autoBanEnabled: policy.autoBanEnabled,
        autoAuthEnabled: policy.autoAuthEnabled,
        autoRateEnabled: policy.autoRateEnabled,
        autoConnEnabled: policy.autoConnEnabled,
        autoVelocityEnabled: policy.autoVelocityEnabled,
        proxyTrustHops: policy.proxyTrustHops,
        proxyIpSource: policy.proxyIpSource,
        rateLimitMax: policy.rateLimitMax,
        rateLimitIpMax: policy.rateLimitIpMax,
        whitelistCount: policy.whitelist?.length ?? 0,
        bans: Array.isArray(banList) ? banList.length : 0,
        rateLimitedHits: counters.rateLimitedHits,
        blockedHits: counters.blockedHits,
        activeConnections: snap.counts.active,
      },
      runtime: {
        port: env.PORT || DEFAULT_PORT,
        host: env.HOST,
        env: env.NODE_ENV,
        defaultPort: DEFAULT_PORT,
        encryptionReady,
        adminPanelEnabled: env.ADMIN_PANEL_ENABLED,
        adminSessions: adminSessionsActive,
        authMode: 'otp_session',
      },
      recentChats,
    };
  }

  private async getQueueSnapshot() {
    try {
      const { chatQueueService } = await import('./queue/chat-queue.service');
      const { chatWorkerService } = await import('./queue/chat-worker.service');
      const { queuePolicyService } = await import('./queue/queue-policy.service');
      const s = await chatQueueService.stats();
      const pol = await queuePolicyService.get();
      const by = s.byStatus || {};
      return {
        enabled: pol.enabled,
        paused: pol.paused,
        drainMode: pol.drainMode,
        depth: s.depth,
        queued: s.queued,
        leased: s.leased,
        running: s.running,
        dead: s.dead,
        succeeded: by.succeeded ?? 0,
        failed: by.failed ?? 0,
        cancelled: by.cancelled ?? 0,
        oldestQueuedAgeMs: s.oldestQueuedAgeMs,
        globalConcurrency: pol.globalConcurrency,
        workerActive: chatWorkerService.getActiveCount(),
        workerId: s.workerId || chatQueueService.workerId,
      };
    } catch {
      return null;
    }
  }
}

export const statsService = new StatsService();
