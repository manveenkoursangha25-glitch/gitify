
'use client';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr',
  'May', 'Jun', 'Jul', 'Aug',
  'Sep', 'Oct', 'Nov', 'Dec',
];

export default function YearlyProgressChart({
  monthlyCommits = [],
}) {
  // Safely handle missing or invalid data.
  const safeData = Array.isArray(monthlyCommits)
    ? monthlyCommits
    : [];

  const monthlyData = MONTH_NAMES.map((month, index) => {
    const item = safeData[index];

    // Support either numeric values or objects.
    const value =
      typeof item === 'number'
        ? item
        : Number(
            item?.commits ??
            item?.count ??
            item?.total ??
            0
          );

    return {
      month,
      commits: Number.isFinite(value) ? Math.max(0, value) : 0,
    };
  });

  const maxCommits = Math.max(
    ...monthlyData.map((item) => item.commits),
    1
  );

  const totalCommits = monthlyData.reduce(
    (total, item) => total + item.commits,
    0
  );

  const activeMonths = monthlyData.filter(
    (item) => item.commits > 0
  ).length;

  return (
    <div className="w-full">

      {/* Summary */}
      <div className="flex flex-wrap gap-8 mb-8">
        <div>
          <p className="secondary-text text-sm">
            Total commits shown
          </p>
          <h3 className="text-3xl font-bold mt-1">
            {totalCommits.toLocaleString()}
          </h3>
        </div>

        <div>
          <p className="secondary-text text-sm">
            Active months
          </p>
          <h3 className="text-3xl font-bold mt-1">
            {activeMonths}/12
          </h3>
        </div>
      </div>

      {/* Monthly chart */}
      <div className="w-full">
        <div className="flex items-end justify-between gap-2 h-64">

          {monthlyData.map((item) => {
            const height =
              item.commits > 0
                ? Math.max(
                    (item.commits / maxCommits) * 100,
                    4
                  )
                : 0;

            return (
              <div
                key={item.month}
                className="flex-1 h-full flex flex-col items-center justify-end min-w-0"
              >
                <span className="text-xs secondary-text mb-2">
                  {item.commits > 0
                    ? item.commits.toLocaleString()
                    : ''}
                </span>

                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-purple-700 to-pink-500 transition-all duration-500"
                    style={{
                      height: `${height}%`,
                      minHeight:
                        item.commits > 0 ? '4px' : '0px',
                    }}
                    title={`${item.month}: ${item.commits} commits`}
                  />
                </div>

                <span className="text-xs secondary-text mt-3">
                  {item.month}
                </span>
              </div>
            );
          })}

        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-6">
        <div className="w-3 h-3 rounded-sm bg-purple-500" />
        <span className="text-xs secondary-text">
          Monthly commits
        </span>
      </div>

    </div>
  );
}
