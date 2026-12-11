
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");

    if (!username) {
      return NextResponse.json(
        { success: false, message: "Username is required" },
        { status: 400 }
      );
    }

    // Find the latest completed collection for this GitHub user.
    const runResult = await pool.query(
      `
      SELECT
        cr.run_id,
        cr.collection_year,
        cr.started_at,
        cr.completed_at
      FROM collection_runs cr
      JOIN github_users gu
        ON gu.github_user_id = cr.github_user_id
      WHERE LOWER(gu.username) = LOWER($1)
        AND cr.collection_status = 'completed'
      ORDER BY cr.completed_at DESC, cr.run_id DESC
      LIMIT 1
      `,
      [username]
    );

    if (runResult.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No completed collection found for this user."
        },
        { status: 404 }
      );
    }

    const run = runResult.rows[0];

    // Monthly commit activity
    const monthlyResult = await pool.query(
      `
      SELECT month_number, commit_count
      FROM monthly_commit_activity
      WHERE run_id = $1
      ORDER BY month_number
      `,
      [run.run_id]
    );

    // Hourly commit activity
    const hourlyResult = await pool.query(
      `
      SELECT hour_number, commit_count
      FROM hourly_commit_activity
      WHERE run_id = $1
      ORDER BY hour_number
      `,
      [run.run_id]
    );

    // Top repositories by commits
    const repositoryResult = await pool.query(
      `
      SELECT
        r.repository_name,
        COUNT(DISTINCT crc.commit_sha)::INTEGER AS total_commits
      FROM collection_run_commits crc
      JOIN repositories r
        ON r.github_repo_id = crc.github_repo_id
      WHERE crc.run_id = $1
      GROUP BY r.github_repo_id, r.repository_name
      ORDER BY total_commits DESC, r.repository_name
      LIMIT 10
      `,
      [run.run_id]
    );

    // Repository distribution by programming language
    const languageResult = await pool.query(
      `
      SELECT
        COALESCE(l.language_name, 'Unknown') AS language,
        COUNT(DISTINCT r.github_repo_id)::INTEGER AS total_repositories
      FROM collection_run_repositories crr
      JOIN repositories r
        ON r.github_repo_id = crr.github_repo_id
      LEFT JOIN languages l
        ON l.language_id = r.primary_language_id
      WHERE crr.run_id = $1
      GROUP BY COALESCE(l.language_name, 'Unknown')
      ORDER BY total_repositories DESC, language
      `,
      [run.run_id]
    );

    // Summary metrics
    const metricsResult = await pool.query(
      `
      SELECT *
      FROM collection_run_metrics
      WHERE run_id = $1
      `,
      [run.run_id]
    );

    return NextResponse.json({
      success: true,
      run,
      metrics: metricsResult.rows[0] || null,
      monthlyActivity: monthlyResult.rows,
      hourlyActivity: hourlyResult.rows,
      topRepositories: repositoryResult.rows,
      languageDistribution: languageResult.rows
    });

  } catch (error) {
    console.error("Gitify analytics error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve Gitify analytics",
        details: error.message
      },
      { status: 500 }
    );
  }
}

