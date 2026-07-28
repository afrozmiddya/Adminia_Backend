import "dotenv/config";
import { connectDB,disconnectDB} from './config/db.js';
import "./config/env.js";
import app from "../app.js";


const PORT=process.env.PORT||5001;

// Fail-safe: catch crashes
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err);
  process.exit(1);
});


async function startServer(){
    try{
        await connectDB();

        app.listen(PORT,()=>{
            console.log(`Server running on PORT${PORT}`);
        });
    }catch(error){
        console.log("Startup failed:",error);
        process.exit(1);
    }
}

startServer();



