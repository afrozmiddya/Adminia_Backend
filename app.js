import express from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import path from "path";

import authRoutes from "./src/modules/auth/auth.routes.js";
import collegeRoutes from "./src/modules/college/college.routes.js";
import studentRoutes from "./src/modules/student/student.routes.js";
import phaseRoutes from "./src/modules/phase/phase..routes.js";
import applicationRoutes from "./src/modules/application/application.routes.js";
import reviewRoutes from "./src/modules/review/review.routes.js";
import phase2Routes from "./src/modules/phase2/phase2.routes.js";
import documentRoutes from "./src/modules/document/document.routes.js";
import superAdminRoutes from "./src/modules/superAdmin/superAdmin.routes.js";

import { errorHandler } from "./src/middlewares/error.middleware.js";
import { requestContext } from "./src/middlewares/requestContext.middleware.js";
import { globalRateLimiter } from "./src/middlewares/rateLimit.middleware.js";
import { errorResponse } from "./src/utils/response.js";

const app = express();

app.set("trust proxy", 1);

/* ----------------------------------------------------
   Helmet
---------------------------------------------------- */

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: [
          "'self'",
          "data:",
          "https://your-project.supabase.co",
          "https://admininiafrontend.netlify.app",
        ],
        connectSrc: [
          "'self'",
          "https://adminia-backend-m71j.onrender.com",
        ],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false,
  })
);

/* ----------------------------------------------------
   Compression
---------------------------------------------------- */

app.use(
  compression({
    threshold: 1024,
  })
);

/* ----------------------------------------------------
   Body Parser
---------------------------------------------------- */

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestContext);

/* ----------------------------------------------------
   CORS
---------------------------------------------------- */

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",

  "https://admininiafrontend.netlify.app",

  "https://admininiafrontend.netlify.app/",

  "https://adminiafrontend.netlify.app",

  "https://adminiafrontend.netlify.app/",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error(
          "The CORS policy for this site does not allow access from the specified Origin."
        )
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 200,
  })
);

/* ----------------------------------------------------
   Rate Limiter
---------------------------------------------------- */

app.use("/api", globalRateLimiter);

/* ----------------------------------------------------
   Static Files
---------------------------------------------------- */

app.use("/uploads", express.static(path.resolve("uploads")));

/* ----------------------------------------------------
   API Routes
---------------------------------------------------- */

app.use("/api/auth", authRoutes);

app.use("/api/super-admin", superAdminRoutes);

app.use("/api/college", collegeRoutes);

app.use("/api/student", studentRoutes);

app.use("/api/phase", phaseRoutes);

app.use("/api/application", applicationRoutes);

app.use("/api/review", reviewRoutes);

app.use("/api/phase2", phase2Routes);

app.use("/api/document", documentRoutes);

/* ----------------------------------------------------
   404 Handler
---------------------------------------------------- */

app.use((req, res) => {
  return errorResponse(res, {
    status: 404,
    message: "Route not found",
  });
});

/* ----------------------------------------------------
   Error Handler
---------------------------------------------------- */

app.use(errorHandler);

export default app;
