import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";

// Live check to verify that FoodWise can reach MongoDB Atlas.
// Never exposes secret connection strings in the response.
export async function GET() {
  const hasMongoUri = Boolean(process.env.MONGODB_URI);

  if (!hasMongoUri) {
    return NextResponse.json(
      {
        status: "setup_required",
        database: "not_configured",
        message:
          "MONGODB_URI is not set yet. Copy .env.example to .env.local and add your MongoDB Atlas connection string.",
        checkedAt: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    const mongooseInstance = await dbConnect();
    await mongooseInstance.connection.db.admin().ping();

    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        databaseName: mongooseInstance.connection.name,
        message: "Connected to MongoDB Atlas successfully.",
        checkedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        message:
          "Could not connect to MongoDB Atlas. Double-check your username, password, and Network Access IP rules.",
        checkedAt: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
