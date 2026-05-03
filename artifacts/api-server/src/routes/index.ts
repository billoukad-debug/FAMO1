import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import productsRouter from "./products";
import ordersRouter from "./orders";
import invoicesRouter from "./invoices";
import trackingRouter from "./tracking";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(customersRouter);
router.use(productsRouter);
router.use(ordersRouter);
router.use(invoicesRouter);
router.use(trackingRouter);

export default router;
