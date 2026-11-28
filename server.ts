import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { BackendError, StudioBackendEngine } from './src/server/studioBackend';

const PORT = 3000;
const DATA_FILE_PATH = path.resolve(
  process.cwd(),
  '.data',
  'studio-state-v2.json'
);

const studioEngine = new StudioBackendEngine({
  persistFilePath: DATA_FILE_PATH,
});

function createStudioRouter() {
  const router = express.Router();

  // Security headers for API responses
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Health & contract info endpoint
  router.get('/health', (_req: Request, res: Response) => {
    const studio = studioEngine.getStudio();
    res.json({
      ok: true,
      service: 'agent-studio-backend-v2',
      contractVersion: 'v2.0',
      actionsCount: 12,
      counts: {
        jobs: studio.jobs.length,
        dispatches: studio.dispatches.length,
        approvals: studio.approvals.length,
        questions: studio.questions.length,
        presences: studio.presences.length,
        resources: studio.resources.length,
      },
    });
  });

  // 1/12: getStudio (GET or POST)
  router.get('/getStudio', (_req: Request, res: Response) => {
    res.json({ ok: true, action: 'getStudio', data: studioEngine.getStudio() });
  });

  router.post('/getStudio', (_req: Request, res: Response) => {
    res.json({ ok: true, action: 'getStudio', data: studioEngine.getStudio() });
  });

  // 2/12: addDispatch
  router.post('/addDispatch', (req: Request, res: Response) => {
    const data = studioEngine.addDispatch({
      brief: req.body?.brief,
      roleKey: req.body?.roleKey,
      nextRoleKey: req.body?.nextRoleKey,
    });
    res.json({ ok: true, action: 'addDispatch', data });
  });

  // 3/12: deleteDispatch
  router.post('/deleteDispatch', (req: Request, res: Response) => {
    const data = studioEngine.deleteDispatch({
      id: req.body?.id,
    });
    res.json({ ok: true, action: 'deleteDispatch', data });
  });

  // 4/12: promoteDispatch
  router.post('/promoteDispatch', (req: Request, res: Response) => {
    const data = studioEngine.promoteDispatch({
      id: req.body?.id,
    });
    res.json({ ok: true, action: 'promoteDispatch', data });
  });

  // 5/12: updateJobStatus
  router.post('/updateJobStatus', (req: Request, res: Response) => {
    const data = studioEngine.updateJobStatus({
      id: req.body?.id,
      status: req.body?.status,
    });
    res.json({ ok: true, action: 'updateJobStatus', data });
  });

  // 6/12: bumpJobProgress
  router.post('/bumpJobProgress', (req: Request, res: Response) => {
    const data = studioEngine.bumpJobProgress({
      id: req.body?.id,
    });
    res.json({ ok: true, action: 'bumpJobProgress', data });
  });

  // 7/12: submitForApproval
  router.post('/submitForApproval', (req: Request, res: Response) => {
    const data = studioEngine.submitForApproval({
      jobId: req.body?.jobId,
      fromRoleKey: req.body?.fromRoleKey,
      suggestedNextRoleKey: req.body?.suggestedNextRoleKey,
      summary: req.body?.summary,
      suggestedNextBrief: req.body?.suggestedNextBrief,
      artifactIds: req.body?.artifactIds,
    });
    res.json({ ok: true, action: 'submitForApproval', data });
  });

  // 8/12: approveAndHandoff
  router.post('/approveAndHandoff', (req: Request, res: Response) => {
    const data = studioEngine.approveAndHandoff({
      approvalId: req.body?.approvalId,
      targetRoleKey: req.body?.targetRoleKey,
      overrideBrief: req.body?.overrideBrief,
      autoStart: req.body?.autoStart,
    });
    res.json({ ok: true, action: 'approveAndHandoff', data });
  });

  // 9/12: requestRevision
  router.post('/requestRevision', (req: Request, res: Response) => {
    const data = studioEngine.requestRevision({
      approvalId: req.body?.approvalId,
      feedback: req.body?.feedback,
    });
    res.json({ ok: true, action: 'requestRevision', data });
  });

  // 10/12: raiseQuestion
  router.post('/raiseQuestion', (req: Request, res: Response) => {
    const data = studioEngine.raiseQuestion({
      jobId: req.body?.jobId,
      fromRoleKey: req.body?.fromRoleKey,
      question: req.body?.question,
      quickOptions: req.body?.quickOptions,
      checkpointId: req.body?.checkpointId,
    });
    res.json({ ok: true, action: 'raiseQuestion', data });
  });

  // 11/12: answerQuestion
  router.post('/answerQuestion', (req: Request, res: Response) => {
    const data = studioEngine.answerQuestion({
      questionId: req.body?.questionId,
      reply: req.body?.reply,
    });
    res.json({ ok: true, action: 'answerQuestion', data });
  });

  // 12/12: checkResourceHealth
  router.post('/checkResourceHealth', (req: Request, res: Response) => {
    const data = studioEngine.checkResourceHealth({
      providerIds: req.body?.providerIds,
    });
    res.json({ ok: true, action: 'checkResourceHealth', data });
  });

  // Preview helper endpoint: setJobPolicyViolationsForPreview
  router.post(
    '/setJobPolicyViolationsForPreview',
    (req: Request, res: Response) => {
      const data = studioEngine.setJobPolicyViolationsForPreview({
        jobId: req.body?.jobId,
        violations: req.body?.violations,
      });
      res.json({
        ok: true,
        action: 'setJobPolicyViolationsForPreview',
        data,
      });
    }
  );

  // Unified RPC action dispatcher (`/api/studio/rpc`)
  router.post('/rpc', (req: Request, res: Response) => {
    const action = req.body?.action;
    const params = req.body?.params ?? {};

    switch (action) {
      case 'getStudio':
        res.json({ ok: true, action, data: studioEngine.getStudio() });
        return;
      case 'addDispatch':
        res.json({ ok: true, action, data: studioEngine.addDispatch(params) });
        return;
      case 'deleteDispatch':
        res.json({
          ok: true,
          action,
          data: studioEngine.deleteDispatch(params),
        });
        return;
      case 'promoteDispatch':
        res.json({
          ok: true,
          action,
          data: studioEngine.promoteDispatch(params),
        });
        return;
      case 'updateJobStatus':
        res.json({
          ok: true,
          action,
          data: studioEngine.updateJobStatus(params),
        });
        return;
      case 'bumpJobProgress':
        res.json({
          ok: true,
          action,
          data: studioEngine.bumpJobProgress(params),
        });
        return;
      case 'submitForApproval':
        res.json({
          ok: true,
          action,
          data: studioEngine.submitForApproval(params),
        });
        return;
      case 'approveAndHandoff':
        res.json({
          ok: true,
          action,
          data: studioEngine.approveAndHandoff(params),
        });
        return;
      case 'requestRevision':
        res.json({
          ok: true,
          action,
          data: studioEngine.requestRevision(params),
        });
        return;
      case 'raiseQuestion':
        res.json({
          ok: true,
          action,
          data: studioEngine.raiseQuestion(params),
        });
        return;
      case 'answerQuestion':
        res.json({
          ok: true,
          action,
          data: studioEngine.answerQuestion(params),
        });
        return;
      case 'checkResourceHealth':
        res.json({
          ok: true,
          action,
          data: studioEngine.checkResourceHealth(params),
        });
        return;
      case 'setJobPolicyViolationsForPreview':
        res.json({
          ok: true,
          action,
          data: studioEngine.setJobPolicyViolationsForPreview(params),
        });
        return;
      default:
        throw new BackendError(`Action không được hỗ trợ: ${String(action)}`, {
          statusCode: 400,
          code: 'UNKNOWN_ACTION',
        });
    }
  });

  // Centralized error handler for `/api/studio/*`
  router.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof BackendError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          error: err.message,
          violations: err.violations ?? [],
        });
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Lỗi máy chủ không xác định.';
      res.status(400).json({
        ok: false,
        code: 'BACKEND_ERROR',
        error: message,
      });
    }
  );

  return router;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.use('/api/studio', createStudioRouter());

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Agent Studio V2 Backend] Running on http://0.0.0.0:${PORT} (persistent store: ${DATA_FILE_PATH})`
    );
  });
}

void startServer();
