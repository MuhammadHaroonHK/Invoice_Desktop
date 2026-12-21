import { Router } from "express"

import { authRouter } from "../modules/auth/auth.routes.js"
import { healthRouter } from "../modules/health/index.js"
import { invoicesRouter } from "../modules/invoices/invoice.routes.js"
import { paymentsRouter } from "../modules/payments/payment.routes.js"
import { planPaymentsRouter } from "../modules/plan-payments/plan-payment.routes.js"
import { platformRouter } from "../modules/platform/platform.routes.js"
import { reportsRouter } from "../modules/reports/report.routes.js"
import { servicesRouter } from "../modules/services/service.routes.js"
import { shopSettingsRouter } from "../modules/shop-settings/shop-settings.routes.js"
import { shopsRouter } from "../modules/shops/shop.routes.js"
import { signupRouter } from "../modules/signup/signup.routes.js"
import { supportRouter } from "../modules/support/support.routes.js"
import { uploadsRouter } from "../modules/uploads/upload.routes.js"

/**
 * API version root. Feature routers mount here. Keep the order stable so more
 * specific prefixes are not shadowed by broader ones.
 */
export const apiRouter: Router = Router()

apiRouter.use("/health", healthRouter)
apiRouter.use("/auth", authRouter)
apiRouter.use("/signup", signupRouter)
apiRouter.use("/platform", platformRouter)
apiRouter.use("/shops", shopsRouter)
apiRouter.use("/shop", shopSettingsRouter)
apiRouter.use("/uploads", uploadsRouter)
apiRouter.use("/services", servicesRouter)
apiRouter.use("/invoices", invoicesRouter)
apiRouter.use("/payments", paymentsRouter)
apiRouter.use("/plan-payments", planPaymentsRouter)
apiRouter.use("/reports", reportsRouter)
apiRouter.use("/support", supportRouter)
