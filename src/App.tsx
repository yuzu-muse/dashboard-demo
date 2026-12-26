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
import { Button } from "@/components/ui/button";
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

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All sections" },
  { id: "ai", label: "AI news" },
  { id: "tech", label: "Tech news" },
  { id: "school", label: "School" },
  { id: "personal", label: "Personal" },
];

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
  const [filter, setFilter] = useState<Filter>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date>(() => new Date());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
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
    <div className="min-h-svh overflow-x-clip bg-background text-foreground">
      <header className="bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 z-10 border-b">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <LayoutDashboard className="size-5 shrink-0" aria-hidden />
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-sm font-semibold">
                Daily brief
              </span>
              <span
                className="text-muted-foreground hidden min-w-0 truncate font-normal sm:inline"
                aria-live="polite"
              >
                {refreshing
                  ? "Refreshing..."
                  : `Updated ${updatedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}
              </span>
            </div>
          </div>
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
        </div>
      </header>

      <main className="@container/main mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 md:gap-6 md:py-6 lg:px-8">
        <div className="flex flex-col gap-1">
          <h1 className="scroll-mt-[calc(3.5rem+env(safe-area-inset-top,0px))] text-2xl font-semibold tracking-tight sm:text-3xl">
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
                              <Badge variant="outline" className="rounded-none">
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
                  <ol
                    aria-label="Hourly forecast for the next 24 hours. Scroll sideways to see all hours."
                    className="flex min-w-0 gap-px overflow-x-auto pb-1"
                  >
                    {hourly.map((entry) => (
                      <li
                        key={entry.hourLabel + (entry.dayLabel ?? "")}
                        aria-label={`${entry.dayLabel ?? entry.hourLabel}, ${entry.condition}, ${entry.tempC} degrees Celsius, rain chance ${entry.rainChancePct} percent, wind ${entry.windKmh} kilometres per hour`}
                        className="bg-muted/40 flex w-16 shrink-0 flex-col items-center gap-1 px-2 py-3 text-center"
                      >
                        <span className="text-muted-foreground h-4 text-[11px] leading-4 font-medium whitespace-nowrap">
                          {entry.dayLabel ?? ""}
                        </span>
                        <span className="whitespace-nowrap text-xs font-medium">
                          {entry.hourLabel}
                        </span>
                        <entry.icon
                          className="text-muted-foreground my-1 size-5"
                          aria-hidden
                        />
                        <span className="font-semibold whitespace-nowrap tabular-nums text-sm">
                          {entry.tempC}°C
                        </span>
                        <span className="sr-only">{entry.condition}</span>
                        <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                          <Droplets className="size-3 shrink-0" aria-hidden />
                          {entry.rainChancePct}%
                        </span>
                        <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                          <Wind className="size-3 shrink-0" aria-hidden />
                          {entry.windKmh} km/h
                        </span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </CardContent>
          </Card>
        </section>

        <section aria-label="Saved for later">
          <Empty className="rounded-none">
            <EmptyMedia>
              <Inbox aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Nothing saved for later</EmptyTitle>
            <EmptyDescription>
              This empty state is part of the demo. Items saved from the brief
              would appear here.
            </EmptyDescription>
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
      </main>
    </div>
  );
}
