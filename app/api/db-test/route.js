
import { NextResponse } from "next/server";
import pool from "../../../lib/db";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database,
        current_user AS username,
        NOW() AS server_time
    `);

    return NextResponse.json({
      success: true,
      message: "Gitify connected to PostgreSQL!",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("PostgreSQL connection error:", error.message);

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 500 }
    );
  }
}
