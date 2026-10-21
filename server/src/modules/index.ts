import { Router } from "express";
import { authRouter } from "./auth/auth.routes.js";
import { userRouter } from "./user/user.routes.js";
import { categoryRouter } from "./category/category.routes.js";
import { productRouter } from "./product/product.routes.js";
import { cartRouter } from "./cart/cart.routes.js";
import { orderRouter } from "./order/order.routes.js";
import { paymentRouter } from "./payment/payment.routes.js";
import { settingRouter } from "./setting/setting.routes.js";
import { uploadRouter } from "./upload/upload.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/categories", categoryRouter);
apiRouter.use("/products", productRouter);
apiRouter.use("/cart", cartRouter);
apiRouter.use("/orders", orderRouter);
apiRouter.use("/payments", paymentRouter);
apiRouter.use("/settings", settingRouter);
apiRouter.use("/uploads", uploadRouter);
