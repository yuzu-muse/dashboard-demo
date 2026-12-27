import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CalendarDays,
  CheckSquare,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Cpu,
  GitBranch,
  Droplets,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Mail,
  RefreshCw,
  Sun,
  UserRound,
  Wind,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import {
  HourlyChart,
  type HourlyChartEntry,
  type HourlyMetric,
} from "@/components/hourly-chart";
import {
  CalendarSection,
  type CalendarEventLike,
  type CalendarView,
} from "@/components/calendar-section";
import { cn } from "@/lib/utils";

type SectionId = "ai" | "tech" | "school" | "personal";
type Filter = "all" | SectionId;

const stats = [
  {
    label: "Weather",
    value: "29°C",
    badge: "Partly cloudy",
    up: true,
    footer: "Next 24 hours below",
    detail: "Light showers possible in the late afternoon.",
    icon: CloudSun,
  },
  {
    label: "Events today",
    value: "4",
    badge: "+1 vs yesterday",
    up: true,
    footer: "Next at 10:30 AM",
    detail: "Two meetings, one class, one appointment.",
    icon: CalendarDays,
  },
  {
    label: "Tasks due",
    value: "3",
    badge: "1 overdue",
    up: false,
    footer: "Due by 6:00 PM",
    detail: "Finish the report outline first.",
    icon: CheckSquare,
  },
  {
    label: "Unread",
    value: "12",
    badge: "3 important",
    up: false,
    footer: "Across 2 inboxes",
    detail: "Mostly newsletters and notifications.",
    icon: Mail,
  },
];

const sections: {
  id: SectionId;
  title: string;
  icon: typeof Bot;
  items: { headline: string; source: string; time: string; detail: string }[];
}[] = [
  {
    id: "ai",
    title: "AI news",
    icon: Bot,
    items: [
      {
        headline: "A new open model tops a public reasoning benchmark",
        source: "Lab blog",
        time: "06:12",
        detail: "Placeholder summary of a model release and what changed.",
      },
      {
        headline: "Agent frameworks add native support for long-running tasks",
        source: "Dev news",
        time: "05:48",
        detail: "Placeholder summary covering resumable runs and tool tracing.",
      },
      {
        headline: "Inference costs fall again as smaller models improve",
        source: "Industry report",
        time: "04:30",
        detail: "Placeholder summary of pricing and quality trade-offs.",
      },
    ],
  },
  {
    id: "tech",
    title: "Tech news",
    icon: Cpu,
    items: [
      {
        headline: "A popular runtime ships a faster package installer",
        source: "Release notes",
        time: "06:02",
        detail: "Placeholder summary of the headline performance changes.",
      },
      {
        headline: "Next-generation laptop chips promise longer battery life",
        source: "Hardware press",
        time: "03:15",
        detail: "Placeholder summary of efficiency claims and availability.",
      },
      {
        headline: "A major browser release tightens tracking protections",
        source: "Browser blog",
        time: "01:40",
        detail: "Placeholder summary of what site owners need to check.",
      },
    ],
  },
  {
    id: "school",
    title: "School",
    icon: GraduationCap,
    items: [
      {
        headline: "Assembly moves to the hall this Friday",
        source: "Announcements",
        time: "Yesterday",
        detail: "Placeholder notice with reporting time and venue.",
      },
      {
        headline: "Project proposals are due next Monday",
        source: "Class board",
        time: "Yesterday",
        detail: "Placeholder reminder with the submission checklist.",
      },
      {
        headline: "Library extends opening hours during revision week",
        source: "Announcements",
        time: "Tue",
        detail: "Placeholder notice covering the revised schedule.",
      },
    ],
  },
  {
    id: "personal",
    title: "Personal",
    icon: UserRound,
    items: [
      {
        headline: "Dentist appointment confirmed for Saturday morning",
        source: "Calendar",
        time: "09:00 Sat",
        detail: "Placeholder event with travel time already blocked out.",
      },
      {
        headline: "Package arriving today by early evening",
        source: "Delivery",
        time: "By 18:00",
        detail: "Placeholder delivery update with tracking status.",
      },
      {
        headline: "Weekly review is ready to start",
        source: "Tasks",
        time: "Any time",
        detail: "Placeholder prompt to clear the inbox and plan the week.",
      },
    ],
  },
];

// Placeholder hourly data in the same shape the space renders from
// Open-Meteo (hour, condition, temperature, rain chance, wind). No real
// forecast and no location data; values are fixed demo numbers.
type HourlyPlaceholder = {
  hourLabel: string;
  dayLabel?: string;
  condition: string;
  icon: typeof Sun;
  tempC: number;
  rainChancePct: number;
  windKmh: number;
};

const hourlyConditions: { condition: string; icon: typeof Sun }[] = [
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Clear sky", icon: Sun },
  { condition: "Clear sky", icon: Sun },
  { condition: "Light rain showers", icon: CloudRain },
  { condition: "Rain showers", icon: CloudRain },
  { condition: "Drizzle", icon: CloudDrizzle },
  { condition: "Thunderstorm", icon: CloudLightning },
  { condition: "Rain showers", icon: CloudRain },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Overcast", icon: Cloud },
  { condition: "Clear sky", icon: Sun },
  { condition: "Clear sky", icon: Sun },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Light drizzle", icon: CloudDrizzle },
  { condition: "Drizzle", icon: CloudDrizzle },
  { condition: "Overcast", icon: Cloud },
  { condition: "Clear sky", icon: Sun },
  { condition: "Clear sky", icon: Sun },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Partly cloudy", icon: CloudSun },
  { condition: "Light rain showers", icon: CloudRain },
  { condition: "Rain showers", icon: CloudRain },
];

const hourlyTemps = [
  29, 29, 30, 30, 29, 28, 28, 27, 27, 26, 26, 26, 25, 25, 26, 27, 28, 29, 30,
  31, 31, 30, 29, 29,
];
const hourlyRain = [
  20, 20, 10, 10, 60, 70, 60, 80, 60, 30, 20, 10, 10, 20, 30, 40, 50, 30, 10,
  10, 20, 30, 50, 60,
];
const hourlyWind = [
  8, 9, 10, 11, 12, 12, 10, 14, 11, 9, 8, 7, 6, 7, 8, 9, 9, 10, 11, 12, 11, 10,
  10, 9,
];

const hourlyStartHour = 14;
const hourly: HourlyPlaceholder[] = hourlyConditions.map((entry, index) => {
  const hour = (hourlyStartHour + index) % 24;
  return {
    ...entry,
    hourLabel:
      index === 0 ? "Now" : `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`,
    ...(hour === 0 && index > 0 ? { dayLabel: "Next day" } : {}),
    tempC: hourlyTemps[index] ?? 27,
    rainChancePct: hourlyRain[index] ?? 20,
    windKmh: hourlyWind[index] ?? 8,
  };
});

/* Adapter: give the placeholder hours synthetic ISO times starting today
   at hourlyStartHour so the chart's Now / thinning / day-boundary logic
   (which reads timeIso) works on date-less demo data. The date itself is
   never displayed; the boundary label is overridden with "Next day". */
const chartHours: HourlyChartEntry[] = hourly.map((entry, index) => {
  const date = new Date(2026, 11, 27, hourlyStartHour + index);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    timeIso: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`,
    condition: entry.condition,
    tempC: entry.tempC,
    rainChancePct: entry.rainChancePct,
    windKmh: entry.windKmh,
  };
});

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All sections" },
  { id: "ai", label: "AI news" },
  { id: "tech", label: "Tech news" },
  { id: "school", label: "School" },
  { id: "personal", label: "Personal" },
];

// Placeholder calendar events in the same shape the Space renders from
// its calendar cache. Dates are relative to today so the month grid
// always has dots and an agenda; nothing here is real or personal.
function demoTodayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function demoAddDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const demoToday = demoTodayIso();
const demoCalendarEvents: CalendarEventLike[] = [
  {
    id: 1,
    externalId: "demo-standup",
    title: "Team standup",
    date: demoToday,
    endDate: null,
    timeLabel: "10:00am \u2013 10:30am",
    location: "Online",
    description: "Placeholder daily sync.",
    allDay: false,
  },
  {
    id: 2,
    externalId: "demo-appointment",
    title: "Appointment",
    date: demoToday,
    endDate: null,
    timeLabel: "3:00pm \u2013 4:00pm",
    location: "Clinic",
    description: "Placeholder afternoon appointment.",
    allDay: false,
  },
  {
    id: 3,
    externalId: "demo-proposals",
    title: "Project proposals due",
    date: demoAddDays(demoToday, 2),
    endDate: null,
    timeLabel: null,
    location: null,
    description: "Placeholder deadline, all day.",
    allDay: true,
  },
  {
    id: 4,
    externalId: "demo-review",
    title: "Design review",
    date: demoAddDays(demoToday, 5),
    endDate: null,
    timeLabel: "2:00pm \u2013 3:30pm",
    location: "Meeting room",
    description: "Placeholder review meeting.",
    allDay: false,
  },
  {
    id: 5,
    externalId: "demo-workshop",
    title: "Weekend workshop",
    date: demoAddDays(demoToday, 9),
    endDate: demoAddDays(demoToday, 10),
    timeLabel: "9:00am \u2013 5:00pm",
    location: "Training centre",
    description: "Placeholder two-day workshop.",
    allDay: false,
  },
  {
    id: 6,
    externalId: "demo-talk",
    title: "Library talk",
    date: demoAddDays(demoToday, 14),
    endDate: null,
    timeLabel: null,
    location: "Library",
    description: "Placeholder public talk.",
    allDay: true,
  },
];

// Session restore (demo equivalent of the Space ui_state blob): filter +
// hourly metric + calendar view/month/selected day under a versioned
// key, validated on read, 30-day expiry. parse/serialize mirror the
// Space App helpers.
const SESSION_KEY = "dashboard-demo:session:v1";
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const HOURLY_METRICS: HourlyMetric[] = ["temp", "precip", "wind"];
type WeekendSession = {
  filter: Filter;
  metric: HourlyMetric;
  calView: CalendarView;
  calMonth: string;
  calSelected: string;
};

function validIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function validIsoMonth(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}$/.test(s)) return false;
  const m = Number(s.slice(5, 7));
  return m >= 1 && m <= 12;
}

function parseSession(raw: string | null): WeekendSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      v?: unknown;
      savedAt?: unknown;
      state?: Partial<WeekendSession>;
    };
    if (parsed.v !== 1 || typeof parsed.savedAt !== "number") return null;
    if (Date.now() - parsed.savedAt > SESSION_MAX_AGE_MS) return null;
    if (parsed.savedAt > Date.now()) return null;
    const s = parsed.state;
    if (!s || typeof s !== "object") return null;
    const filter = filters.some((f) => f.id === s.filter)
      ? (s.filter as Filter)
      : "all";
    const metric = HOURLY_METRICS.includes(s.metric as HourlyMetric)
      ? (s.metric as HourlyMetric)
      : "temp";
    const today = demoTodayIso();
    const calView: CalendarView = s.calView === "agenda" ? "agenda" : "month";
    const calMonth = validIsoMonth(s.calMonth) ? s.calMonth : today.slice(0, 7);
    const calSelected = validIsoDate(s.calSelected) ? s.calSelected : today;
    return { filter, metric, calView, calMonth, calSelected };
  } catch {
    return null;
  }
}

function serializeSession(state: WeekendSession): string {
  return JSON.stringify({ v: 1, savedAt: Date.now(), state });
}

function readSession(): WeekendSession {
  const fallback: WeekendSession = {
    filter: "all",
    metric: "temp",
    calView: "month",
    calMonth: demoTodayIso().slice(0, 7),
    calSelected: demoTodayIso(),
  };
  try {
    return parseSession(localStorage.getItem(SESSION_KEY)) ?? fallback;
  } catch {
    return fallback;
  }
}

function StatSkeleton() {
  return (
    <Card className="rounded-none">
      <CardHeader>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-20" />
      </CardHeader>
      <CardFooter className="flex-col items-start gap-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-full" />
      </CardFooter>
    </Card>
  );
}

function SectionSkeleton() {
  return (
    <Card className="rounded-none">
      <CardHeader>
        <Skeleton className="h-4 w-32" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function App() {
  const [initialSession] = useState(readSession);
  const [filter, setFilter] = useState<Filter>(initialSession.filter);
  const [metric, setMetric] = useState<HourlyMetric>(initialSession.metric);
  const [calView, setCalView] = useState<CalendarView>(initialSession.calView);
  const [calMonth, setCalMonth] = useState(initialSession.calMonth);
  const [calSelected, setCalSelected] = useState(initialSession.calSelected);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date>(() => new Date());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSession = useRef<WeekendSession>({
    filter,
    metric,
    calView,
    calMonth,
    calSelected,
  });
  latestSession.current = { filter, metric, calView, calMonth, calSelected };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Debounced (400ms) session save; flushed immediately on unmount.
  useEffect(() => {
    sessionTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(
          SESSION_KEY,
          serializeSession({
            filter,
            metric,
            calView,
            calMonth,
            calSelected,
          }),
        );
      } catch {
        // Storage unavailable (private mode etc.) \u2014 restore is best-effort.
      }
    }, 400);
    return () => {
      if (sessionTimer.current) clearTimeout(sessionTimer.current);
    };
  }, [filter, metric, calView, calMonth, calSelected]);

  useEffect(
    () => () => {
      if (!sessionTimer.current) return;
      clearTimeout(sessionTimer.current);
      try {
        localStorage.setItem(
          SESSION_KEY,
          serializeSession(latestSession.current),
        );
      } catch {
        // Best-effort flush only.
      }
    },
    [],
  );

  const today = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    [],
  );

  const currentHourly = hourly[0];

  const visible = sections.filter(
    (section) => filter === "all" || section.id === filter,
  );

  function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    timer.current = setTimeout(() => {
      setRefreshing(false);
      setUpdatedAt(new Date());
    }, 900);
  }

  return (
    <div className="bg-background text-foreground flex h-dvh flex-col overflow-hidden">
      {/* Space composition: header pinned outside the internal scroller.
          Demo adaptation: pt-safe on the header replaces the Space-only
          SafeAreaTopScrim component (no @hatch/space-sdk in demos). */}
      <header className="bg-sidebar text-sidebar-foreground border-sidebar-border z-10 shrink-0 border-b pt-safe">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <LayoutDashboard className="size-5 shrink-0" aria-hidden />
            <span className="shrink-0 text-sm font-semibold">Daily brief</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="hidden truncate text-sm font-normal text-muted-foreground sm:inline"
              aria-live="polite"
            >
              {refreshing
                ? "Refreshing..."
                : `Updated ${updatedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}
            </span>
            <Button
              type="button"
              variant="ghost"
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
              aria-busy={refreshing}
              onClick={refresh}
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground size-11 shrink-0 rounded-none"
            >
              <RefreshCw
                className={cn(
                  refreshing && "animate-spin motion-reduce:animate-none",
                )}
                aria-hidden
              />
            </Button>
            <Badge variant="secondary" className="rounded-none">
              Demo
            </Badge>
            <a
              href="https://yuzu-muse.github.io/"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "h-11 px-3 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              Home
            </a>
            <a
              title="GitHub"
              aria-label="GitHub"
              href="https://github.com/yuzu-muse/dashboard-demo"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "h-11 px-3 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <GitBranch aria-hidden />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </div>
      </header>

      <main className="min-h-0 w-full flex-1 overflow-y-auto">
        <div className="@container/main mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:gap-6 md:pt-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:px-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Daily brief
            </h1>
            <p className="text-sm text-muted-foreground">{today}</p>
          </div>

          <section aria-label="At a glance">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {refreshing
                ? stats.map((stat) => <StatSkeleton key={stat.label} />)
                : stats.map((stat) => (
                    <Card key={stat.label} className="rounded-none">
                      <CardHeader>
                        <CardDescription className="flex items-center gap-2">
                          <stat.icon className="size-4" aria-hidden />
                          {stat.label}
                        </CardDescription>
                        <CardTitle className="text-2xl font-semibold tabular-nums">
                          {stat.value}
                        </CardTitle>
                        <CardAction>
                          <Badge variant="outline" className="rounded-none">
                            {stat.up ? (
                              <ArrowUpRight aria-hidden />
                            ) : (
                              <ArrowDownRight aria-hidden />
                            )}
                            {stat.badge}
                          </Badge>
                        </CardAction>
                      </CardHeader>
                      <CardFooter className="flex-col items-start gap-1 text-xs">
                        <span className="font-medium">{stat.footer}</span>
                        <span className="text-muted-foreground">
                          {stat.detail}
                        </span>
                      </CardFooter>
                    </Card>
                  ))}
            </div>
          </section>

          <nav
            aria-label="Filter brief sections"
            className="flex flex-wrap gap-2"
          >
            {filters.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant={filter === item.id ? "default" : "outline"}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className="min-h-11 rounded-none px-4"
              >
                {item.label}
              </Button>
            ))}
          </nav>

          <section
            aria-label="Brief sections"
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          >
            {refreshing
              ? visible.map((section) => <SectionSkeleton key={section.id} />)
              : visible.map((section) => (
                  <Card key={section.id} className="rounded-none">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <section.icon className="size-4" aria-hidden />
                        {section.title}
                      </CardTitle>
                      <CardAction>
                        <Badge variant="secondary" className="rounded-none">
                          {section.items.length} items
                        </Badge>
                      </CardAction>
                    </CardHeader>
                    <CardContent>
                      <ItemGroup className="gap-0">
                        {section.items.map((item, index) => (
                          <div key={item.headline}>
                            {index > 0 && <ItemSeparator />}
                            <Item className="rounded-none px-0">
                              <ItemMedia
                                variant="icon"
                                className="text-muted-foreground"
                              >
                                <section.icon aria-hidden />
                              </ItemMedia>
                              <ItemContent className="min-w-0">
                                <ItemTitle className="line-clamp-2 whitespace-normal">
                                  {item.headline}
                                </ItemTitle>
                                <ItemDescription>{item.detail}</ItemDescription>
                              </ItemContent>
                              <ItemActions className="flex-col items-end gap-1.5">
                                <Badge
                                  variant="outline"
                                  className="rounded-none"
                                >
                                  {item.source}
                                </Badge>
                                <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                  {item.time}
                                </span>
                              </ItemActions>
                            </Item>
                          </div>
                        ))}
                      </ItemGroup>
                    </CardContent>
                  </Card>
                ))}
          </section>

          <CalendarSection
            events={demoCalendarEvents}
            loading={refreshing}
            view={calView}
            onViewChange={setCalView}
            selectedDate={calSelected}
            onSelectedDateChange={setCalSelected}
            month={calMonth}
            onMonthChange={setCalMonth}
            todayIso={demoToday}
            fetchedLabel={refreshing ? null : "just now"}
            sourceName="Google Calendar"
          />

          <section aria-label="Next 24 hours weather" className="min-w-0">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CloudSun className="size-4" aria-hidden />
                  Next 24 hours
                </CardTitle>
                <CardDescription>
                  Placeholder hourly forecast. Nothing here is live.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 overflow-x-clip">
                {refreshing ? (
                  <Skeleton className="h-36 w-full rounded-none" />
                ) : (
                  <>
                    {currentHourly && (
                      <div className="flex flex-wrap items-center gap-3">
                        <currentHourly.icon
                          className="text-muted-foreground size-8 shrink-0"
                          aria-hidden
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-2xl font-semibold tabular-nums">
                            {currentHourly.tempC}°C
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {currentHourly.condition}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                          <Droplets className="size-3.5 shrink-0" aria-hidden />
                          Rain {currentHourly.rainChancePct}%
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                          <Wind className="size-3.5 shrink-0" aria-hidden />
                          Wind {currentHourly.windKmh} km/h
                        </span>
                      </div>
                    )}
                    <HourlyChart
                      hours={chartHours}
                      boundaryLabel="Next day"
                      metric={metric}
                      onMetricChange={setMetric}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </section>

          <section aria-label="Saved for later">
            <Empty className="rounded-none">
              <EmptyHeader>
                <EmptyMedia variant="icon" className="rounded-none">
                  <Inbox aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Nothing saved for later</EmptyTitle>
                <EmptyDescription>
                  This empty state is part of the demo. Items saved from the
                  brief would appear here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
            <span>
              Dashboard demo with static placeholder data. Nothing here is live.
            </span>
            <a
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
              href="https://yuzu-muse.github.io/"
            >
              More demos
            </a>
          </footer>
        </div>
      </main>
    </div>
  );
}
