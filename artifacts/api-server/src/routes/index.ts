import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import challengeRouter from "./challenge";
import logsRouter from "./logs";
import dashboardRouter from "./dashboard";
import integrationsRouter from "./integrations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(challengeRouter);
router.use(logsRouter);
router.use(dashboardRouter);
router.use(integrationsRouter);

export default router;
