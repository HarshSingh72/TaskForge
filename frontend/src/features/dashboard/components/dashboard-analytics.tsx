"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Membership, Project, Task } from "@/types";
import { TaskPriority, TaskStatus } from "@/types";

type Props = {
  projects: Project[];
  tasks: Task[];
  members?: Membership[];
};

const STATUS_CONFIG = [
  { key: TaskStatus.TODO, label: "To do", color: "#94a3b8" },
  { key: TaskStatus.IN_PROGRESS, label: "In progress", color: "#3b82f6" },
  { key: TaskStatus.READY_FOR_REVIEW, label: "Ready for review", color: "#8b5cf6" },
  { key: TaskStatus.READY_FOR_QA, label: "Ready for QA", color: "#f59e0b" },
  { key: TaskStatus.IN_QA, label: "In QA", color: "#06b6d4" },
  { key: TaskStatus.DONE, label: "Completed", color: "#1f7a6e" },
];

const PRIORITY_CONFIG = [
  { key: TaskPriority.URGENT, label: "Urgent", color: "#dc2626" },
  { key: TaskPriority.HIGH, label: "High", color: "#f97316" },
  { key: TaskPriority.MEDIUM, label: "Medium", color: "#eab308" },
  { key: TaskPriority.LOW, label: "Low", color: "#22c55e" },
];

const panel =
  "min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5";
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const dayKey = (value: string) => value.slice(0, 10);

function weekStart(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function buildTrendData(tasks: Task[], period: "week" | "month") {
  const now = new Date();
  const currentPeriod =
    period === "week"
      ? weekStart(now)
      : new Date(now.getFullYear(), now.getMonth(), 1);
  const periods = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(currentPeriod);
    if (period === "week") {
      date.setDate(date.getDate() - (11 - index) * 7);
    } else {
      date.setMonth(date.getMonth() - (11 - index));
    }

    return {
      key:
        period === "week"
          ? dateKey(date)
          : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString(undefined, {
        month: "short",
        ...(period === "week" ? { day: "numeric" } : { year: "2-digit" }),
      }),
      created: 0,
      completed: 0,
    };
  });
  const indexByKey = new Map(periods.map((item, index) => [item.key, index]));

  const bucketKey = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return period === "week"
      ? dateKey(weekStart(date))
      : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  };

  for (const task of tasks) {
    const createdKey = bucketKey(task.createdAt);
    const createdIndex = createdKey ? indexByKey.get(createdKey) : undefined;
    if (createdIndex !== undefined) periods[createdIndex].created += 1;

    if (task.status === TaskStatus.DONE && task.completedAt) {
      const completedKey = bucketKey(task.completedAt);
      const completedIndex = completedKey
        ? indexByKey.get(completedKey)
        : undefined;
      if (completedIndex !== undefined) periods[completedIndex].completed += 1;
    }
  }

  return periods;
}

function MetricCard({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string | number;
  detail: string;
  tone: "teal" | "blue" | "violet" | "amber" | "red";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <article className={panel}>
      <div
        className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}
      >
        {label}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </article>
  );
}

function EmptyChartState({ children }: { children: string }) {
  return (
    <div className="flex h-full min-h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

function ChartHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function TrendChart({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: ReturnType<typeof buildTrendData>;
}) {
  const hasActivity = data.some((item) => item.created || item.completed);

  return (
    <article className={panel}>
      <ChartHeading title={title} description={description} />
      <div className="mt-4 h-64 sm:h-72">
        {hasActivity ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: -18, bottom: 0 }}
              barGap={3}
            >
              <CartesianGrid
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  borderColor: "#e2e8f0",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="created"
                name="Created"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                fill="#1f7a6e"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChartState>No task activity in this period yet.</EmptyChartState>
        )}
      </div>
    </article>
  );
}

export function DashboardAnalytics({
  projects,
  tasks,
  members = [],
}: Props) {
  const todayKey = dateKey(new Date());
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekKey = dateKey(nextWeek);

  const completedTasks = useMemo(
    () => tasks.filter((task) => task.status === TaskStatus.DONE),
    [tasks],
  );
  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;
  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      task.status !== TaskStatus.DONE &&
      dayKey(task.dueDate) < todayKey,
  );
  const upcomingTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      task.status !== TaskStatus.DONE &&
      dayKey(task.dueDate) >= todayKey &&
      dayKey(task.dueDate) <= nextWeekKey,
  );

  const statusData = STATUS_CONFIG.map((status) => ({
    name: status.label,
    value: tasks.filter((task) => task.status === status.key).length,
    color: status.color,
  }));
  const priorityData = PRIORITY_CONFIG.map((priority) => ({
    name: priority.label,
    value: tasks.filter((task) => task.priority === priority.key).length,
    color: priority.color,
  }));

  const completionData = useMemo(() => {
    const eligible = completedTasks.flatMap((task) =>
      task.completedAt && task.dueDate
        ? [
            {
              completedAt: dayKey(task.completedAt),
              dueDate: dayKey(task.dueDate),
            },
          ]
        : [],
    );
    const onTime = eligible.filter(
      (task) => task.completedAt <= task.dueDate,
    ).length;
    const late = eligible.length - onTime;

    return {
      eligible: eligible.length,
      onTime,
      late,
      excluded: completedTasks.length - eligible.length,
      onTimeRate: eligible.length
        ? Math.round((onTime / eligible.length) * 100)
        : 0,
      lateRate: eligible.length
        ? Math.round((late / eligible.length) * 100)
        : 0,
    };
  }, [completedTasks]);

  const weeklyTrend = useMemo(() => buildTrendData(tasks, "week"), [tasks]);
  const monthlyTrend = useMemo(() => buildTrendData(tasks, "month"), [tasks]);

  const tasksByAssignee = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.assignedTo) continue;
    const assigned = tasksByAssignee.get(task.assignedTo) ?? [];
    assigned.push(task);
    tasksByAssignee.set(task.assignedTo, assigned);
  }
  const teamData = members.map((member) => {
    const assigned = tasksByAssignee.get(member.userId) ?? [];
    const name =
      `${member.user?.firstName ?? ""} ${member.user?.lastName ?? ""}`.trim() ||
      member.user?.email ||
      "Member";

    return {
      name,
      assigned: assigned.length,
      pending: assigned.filter((task) => task.status !== TaskStatus.DONE).length,
      completed: assigned.filter((task) => task.status === TaskStatus.DONE)
        .length,
    };
  });

  const tasksByProject = new Map<string, Task[]>();
  for (const task of tasks) {
    const projectTasks = tasksByProject.get(task.projectId) ?? [];
    projectTasks.push(task);
    tasksByProject.set(task.projectId, projectTasks);
  }
  const projectData = projects.map((project) => {
    const projectTasks = tasksByProject.get(project.id) ?? [];
    const completed = projectTasks.filter(
      (task) => task.status === TaskStatus.DONE,
    ).length;

    return {
      id: project.id,
      name: project.name,
      total: projectTasks.length,
      completed,
      pending: projectTasks.length - completed,
      rate: projectTasks.length
        ? Math.round((completed / projectTasks.length) * 100)
        : 0,
    };
  });

  const memberChartHeight = Math.max(240, teamData.length * 44);

  return (
    <section className="space-y-5" aria-labelledby="workspace-analytics-heading">
      <header>
        <h2
          id="workspace-analytics-heading"
          className="text-xl font-bold tracking-tight text-slate-900"
        >
          Workspace analytics
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          A live view of project progress, deadlines, and team delivery.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Projects"
          value={projects.length}
          detail="In this workspace"
          tone="blue"
        />
        <MetricCard
          label="Tasks"
          value={tasks.length}
          detail="Across all projects"
          tone="violet"
        />
        <MetricCard
          label="Completed"
          value={completedTasks.length}
          detail="Currently marked done"
          tone="teal"
        />
        <MetricCard
          label="Completion rate"
          value={`${completionRate}%`}
          detail="Completed tasks across the workspace"
          tone="teal"
        />
        <MetricCard
          label="Overdue"
          value={overdueTasks.length}
          detail="Open tasks past their due date"
          tone="red"
        />
        <MetricCard
          label="Upcoming deadlines"
          value={upcomingTasks.length}
          detail="Open tasks due in the next 7 days"
          tone="amber"
        />
      </div>

      <section className={panel} aria-labelledby="delivery-timeliness-heading">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3
              id="delivery-timeliness-heading"
              className="text-base font-semibold text-slate-900"
            >
              On-time and late completion
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Based on completed tasks with a due date and recorded completion
              date. Completions on the due date count as on time.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {completionData.eligible} eligible tasks
          </span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {(
            [
              {
                label: "On time",
                count: completionData.onTime,
                rate: completionData.onTimeRate,
                color: "bg-teal-600",
                text: "text-teal-700",
              },
              {
                label: "Late",
                count: completionData.late,
                rate: completionData.lateRate,
                color: "bg-rose-500",
                text: "text-rose-700",
              },
            ] as const
          ).map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-600">
                    {item.label}
                  </p>
                  <p className={`mt-1 text-3xl font-bold tabular-nums ${item.text}`}>
                    {completionData.eligible ? `${item.rate}%` : "—"}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-slate-700">
                  {item.count} {item.count === 1 ? "task" : "tasks"}
                </p>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"
                role="img"
                aria-label={`${item.label}: ${item.rate}%`}
              >
                <div
                  className={`h-full rounded-full ${item.color}`}
                  style={{ width: `${item.rate}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {completionData.eligible
            ? `${completionData.excluded} completed ${completionData.excluded === 1 ? "task is" : "tasks are"} excluded because a due date or completion timestamp is missing.`
            : "No completed tasks with both dates recorded yet."}
        </p>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <TrendChart
          title="Weekly task trends"
          description="Tasks created and completed in each of the last 12 weeks."
          data={weeklyTrend}
        />
        <TrendChart
          title="Monthly task trends"
          description="Tasks created and completed in each of the last 12 months."
          data={monthlyTrend}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <article className={panel}>
          <ChartHeading
            title="Team workload"
            description="Assigned, pending, and completed tasks for each workspace member."
          />
          <div
            className="mt-4 max-h-[30rem] min-h-56 overflow-y-auto"
            style={{ height: Math.min(memberChartHeight, 480) }}
          >
            {teamData.length ? (
              <ResponsiveContainer width="100%" height={memberChartHeight}>
                <BarChart
                  data={teamData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
                  barGap={2}
                >
                  <CartesianGrid
                    stroke="#e2e8f0"
                    strokeDasharray="4 4"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={104}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(name: string) =>
                      name.length > 16 ? `${name.slice(0, 15)}…` : name
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#e2e8f0",
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="assigned"
                    name="Assigned"
                    fill="#6366f1"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={14}
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    fill="#f59e0b"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={14}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#1f7a6e"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChartState>No team members found in this workspace.</EmptyChartState>
            )}
          </div>
        </article>

        <article className={panel}>
          <ChartHeading
            title="Project progress"
            description="Task totals, pending work, and completion percentage by project."
          />
          <div className="mt-4 max-h-[30rem] space-y-3 overflow-y-auto pr-1">
            {projectData.length ? (
              projectData.map((project) => (
                <div
                  key={project.id}
                  className="rounded-xl border border-slate-100 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="min-w-0 truncate text-sm font-semibold text-slate-800">
                      {project.name}
                    </h4>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-teal-700">
                      {project.rate}%
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                    role="img"
                    aria-label={`${project.name}: ${project.rate}% complete`}
                  >
                    <div
                      className="h-full rounded-full bg-teal-600 transition-[width]"
                      style={{ width: `${project.rate}%` }}
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-slate-500">
                    <span>
                      Total{" "}
                      <strong className="font-semibold text-slate-700">
                        {project.total}
                      </strong>
                    </span>
                    <span>
                      Completed{" "}
                      <strong className="font-semibold text-slate-700">
                        {project.completed}
                      </strong>
                    </span>
                    <span>
                      Pending{" "}
                      <strong className="font-semibold text-slate-700">
                        {project.pending}
                      </strong>
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <EmptyChartState>
                Create a project to see project-level task analytics.
              </EmptyChartState>
            )}
          </div>
        </article>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DeadlineList
          title="Overdue tasks"
          description="Open tasks that have passed their due date."
          tasks={overdueTasks}
          tone="rose"
          emptyMessage="No overdue tasks. Great work!"
        />
        <DeadlineList
          title="Upcoming deadlines"
          description="Open tasks due within the next 7 days."
          tasks={upcomingTasks}
          tone="blue"
          emptyMessage="No upcoming deadlines."
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DistributionChart
          title="Task status"
          description="Tasks grouped by their current status."
          data={statusData}
          total={tasks.length}
          emptyMessage="Tasks will appear here as work is added."
        />
        <DistributionChart
          title="Task priority"
          description="Current task urgency across the workspace."
          data={priorityData}
          total={tasks.length}
          emptyMessage="Task priority distribution will appear here."
        />
      </div>
    </section>
  );
}

function DeadlineList({
  title,
  description,
  tasks,
  tone,
  emptyMessage,
}: {
  title: string;
  description: string;
  tasks: Task[];
  tone: "rose" | "blue";
  emptyMessage: string;
}) {
  const styles =
    tone === "rose"
      ? {
          badge: "bg-rose-50 text-rose-700",
          row: "bg-rose-50/60",
          tag: "bg-rose-100 text-rose-700",
          label: "Overdue",
        }
      : {
          badge: "bg-blue-50 text-blue-700",
          row: "bg-blue-50/60",
          tag: "bg-blue-100 text-blue-700",
          label: "Upcoming",
        };

  return (
    <article className={panel}>
      <div className="flex items-start justify-between gap-3">
        <ChartHeading title={title} description={description} />
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${styles.badge}`}>
          {tasks.length}
        </span>
      </div>
      <ul className="mt-4 space-y-2">
        {tasks.length ? (
          tasks.slice(0, 5).map((task) => (
            <li
              key={task.id}
              className={`flex items-center justify-between gap-3 rounded-lg p-3 ${styles.row}`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Due{" "}
                  {new Date(`${dayKey(task.dueDate!)}T00:00:00`).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric", year: "numeric" },
                  )}
                </p>
              </div>
              <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${styles.tag}`}>
                {styles.label}
              </span>
            </li>
          ))
        ) : (
          <li className="py-8 text-center text-sm text-slate-500">
            {emptyMessage}
          </li>
        )}
      </ul>
    </article>
  );
}

function DistributionChart({
  title,
  description,
  data,
  total,
  emptyMessage,
}: {
  title: string;
  description: string;
  data: Array<{ name: string; value: number; color: string }>;
  total: number;
  emptyMessage: string;
}) {
  return (
    <article className={panel}>
      <ChartHeading title={title} description={description} />
      <div className="mt-3 h-64">
        {total ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="46%"
                outerRadius={82}
                innerRadius={50}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  borderColor: "#e2e8f0",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChartState>{emptyMessage}</EmptyChartState>
        )}
      </div>
    </article>
  );
}
