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
import {errorHandler} from "./src/middlewares/error.middleware.js";
import { requestContext } from "./src/middlewares/requestContext.middleware.js";
import { errorResponse } from "./src/utils/response.js";
import { globalRateLimiter } from "./src/middlewares/rateLimit.middleware.js";


const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https://your-project.supabase.co", "https://admininiafrontend.netlify.app"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false,
  })
);

//compression
app.use(
    compression({
        threshold:1024,
    })
);

//Middlewares
app.use(express.json());
app.use(requestContext);
app.use(express.urlencoded({extended:true}));

const allowedOrigins = [
  "http://localhost:5173", // Local frontend
  "http://localhost:3000",
  "https://adminiia.netlify.app", // Production frontend
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) === -1) {
        const msg = "The CORS policy for this site does not allow access from the specified Origin.";
        return callback(new Error(msg), false);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

// Apply global rate limiting
app.use("/api", globalRateLimiter);

// Serve uploaded documents
app.use(
  "/uploads",
  express.static(path.resolve("uploads"))
);

//Routes
app.use("/api/auth", authRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/college", collegeRoutes);

app.use("/api/student", studentRoutes);

app.use("/api/phase", phaseRoutes);

app.use("/api/application",applicationRoutes);

app.use("/api/review", reviewRoutes);

app.use("/api/phase2",phase2Routes);

app.use("/api/document",documentRoutes);


//error handling
app.use((req, res) => {

  return errorResponse(res, {
    status: 404,
    message: "Route not found"
  });

});

app.use(errorHandler);

export default app;

const allowedOrigins = [
  ...
];

app.use(
  cors({
    ...
  })
);
