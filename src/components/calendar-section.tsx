import { CalendarDays, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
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
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Fragment } from "react";

export type CalendarView = "month" | "agenda";

export type CalendarEventLike = {
  id: number;
  externalId: string;
  title: string;
  // Local start date, YYYY-MM-DD. Multi-day events span date..endDate.
  date: string;
  endDate: string | null;
  timeLabel: string | null;
  location: string | null;
  description: string | null;
  allDay: boolean;
};

/* The events on one day: single-day events on their date, multi-day
   events on every day they span. Input order (date, then sort) holds. */
export function eventsOnDate(
  events: CalendarEventLike[],
  iso: string,
): CalendarEventLike[] {
  return events.filter((e) => e.date <= iso && iso <= (e.endDate ?? e.date));
}

/* Every day carrying a dot in the month grid, capped per event so a bad
   range cannot mint hundreds of fake days. */
export function expandEventDates(events: CalendarEventLike[]): Set<string> {
  const dates = new Set<string>();
  for (const e of events) {
    const start = new Date(`${e.date}T12:00:00Z`);
    if (Number.isNaN(start.getTime())) continue;
    const endIso = e.endDate ?? e.date;
    const end = new Date(`${endIso}T12:00:00Z`);
    if (Number.isNaN(end.getTime())) continue;
    const span = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    if (span < 0) continue;
    for (let i = 0; i <= Math.min(span, 62); i++) {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      dates.add(d.toISOString().slice(0, 10));
    }
  }
  return dates;
}

export type AgendaGroup = {
  date: string;
  label: string;
  events: CalendarEventLike[];
};

/* Upcoming events grouped by start day, from `fromIso` over the next
   `days` days, capped at `limit` events. Multi-day events group under
   their start day here; the month grid still dots every day spanned. */
export function upcomingGroups(
  events: CalendarEventLike[],
  fromIso: string,
  days = 60,
  limit = 40,
): AgendaGroup[] {
  const end = new Date(`${fromIso}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days);
  const toIso = end.toISOString().slice(0, 10);
  const picked = events
    .filter((e) => e.date >= fromIso && e.date <= toIso)
    .slice(0, limit);
  const groups: AgendaGroup[] = [];
  for (const e of picked) {
    const last = groups[groups.length - 1];
    if (last && last.date === e.date) {
      last.events.push(e);
    } else {
      groups.push({ date: e.date, label: formatDayLabel(e.date), events: [e] });
    }
  }
  return groups;
}

/* "Wed 30 Dec 2026" for an ISO date, parsed at UTC noon so the label is
   the same in every time zone. */
export function formatDayLabel(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function CalendarEventRow({ event }: { event: CalendarEventLike }) {
  const detail = [event.location, event.description]
    .filter(Boolean)
    .join(" · ");
  const Icon = event.allDay ? CalendarDays : Clock;
  return (
    <Item className="rounded-none px-0">
      <ItemMedia variant="icon" className="text-muted-foreground">
        <Icon aria-hidden />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="leading-snug whitespace-normal break-words">
          {event.title}
        </ItemTitle>
        {detail && (
          <ItemDescription className="break-words line-clamp-none">
            {detail}
          </ItemDescription>
        )}
      </ItemContent>
      <span className="text-muted-foreground shrink-0 text-xs break-words tabular-nums">
        {event.allDay ? "All day" : (event.timeLabel ?? "")}
      </span>
    </Item>
  );
}

function EventList({ events }: { events: CalendarEventLike[] }) {
  return (
    <ItemGroup className="gap-0">
      {events.map((event, index) => (
        <Fragment key={event.id}>
          {index > 0 && <ItemSeparator />}
          <CalendarEventRow event={event} />
        </Fragment>
      ))}
    </ItemGroup>
  );
}

export function CalendarSection({
  events,
  loading,
  view,
  onViewChange,
  selectedDate,
  onSelectedDateChange,
  month,
  onMonthChange,
  todayIso,
  fetchedLabel,
  sourceName,
}: {
  events: CalendarEventLike[];
  loading: boolean;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  selectedDate: string;
  onSelectedDateChange: (iso: string) => void;
  month: string;
  onMonthChange: (month: string) => void;
  todayIso: string;
  fetchedLabel: string | null;
  sourceName: string;
}) {
  const dots = expandEventDates(events);
  const dayEvents = eventsOnDate(events, selectedDate);
  const agenda = upcomingGroups(events, todayIso);
  const upcomingCount = events.filter((e) => e.date >= todayIso).length;

  return (
    <section aria-label="Calendar" className="min-w-0">
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <CalendarDays className="size-4 shrink-0" aria-hidden />
            Calendar
          </CardTitle>
          <CardDescription className="break-words">
            Upcoming events from {sourceName}.
            {fetchedLabel ? ` Synced ${fetchedLabel}.` : ""}
          </CardDescription>
          {upcomingCount > 0 && (
            <CardAction>
              <Badge variant="secondary" className="rounded-none">
                {upcomingCount} upcoming
              </Badge>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Calendar view"
          >
            <Button
              type="button"
              variant={view === "month" ? "default" : "outline"}
              aria-pressed={view === "month"}
              onClick={() => onViewChange("month")}
              className="min-h-11 rounded-none px-4"
            >
              Month
            </Button>
            <Button
              type="button"
              variant={view === "agenda" ? "default" : "outline"}
              aria-pressed={view === "agenda"}
              onClick={() => onViewChange("agenda")}
              className="min-h-11 rounded-none px-4"
            >
              Agenda
            </Button>
          </div>

          {loading ? (
            <Skeleton
              className="h-80 w-full rounded-none"
              aria-label="Loading calendar"
            />
          ) : view === "month" ? (
            <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start">
              <div className="mx-auto w-fit max-w-full">
                <Calendar
                  value={selectedDate}
                  onValueChange={(value) => {
                    if (typeof value === "string") onSelectedDateChange(value);
                  }}
                  month={month}
                  onMonthChange={(next) => onMonthChange(next)}
                  locale="en-SG"
                  weekStartsOn={1}
                  timeZone="Asia/Singapore"
                  today={todayIso}
                  fixedWeeks
                  eventDates={dots}
                  className="p-0"
                />
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold break-words">
                    {formatDayLabel(selectedDate)}
                  </h3>
                  {selectedDate === todayIso && (
                    <Badge variant="secondary" className="rounded-none">
                      Today
                    </Badge>
                  )}
                </div>
                {dayEvents.length > 0 ? (
                  <EventList events={dayEvents} />
                ) : (
                  <Empty className="rounded-none">
                    <EmptyHeader>
                      <EmptyMedia variant="icon" className="rounded-none">
                        <CalendarDays aria-hidden />
                      </EmptyMedia>
                      <EmptyTitle>Nothing on this day</EmptyTitle>
                      <EmptyDescription>
                        No events synced for {formatDayLabel(selectedDate)}.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </div>
            </div>
          ) : agenda.length > 0 ? (
            <div className="flex min-w-0 flex-col gap-4">
              {agenda.map((group) => (
                <div key={group.date} className="flex min-w-0 flex-col gap-2">
                  <h3 className="text-sm font-semibold break-words">
                    {group.label}
                    {group.date === todayIso && (
                      <Badge variant="secondary" className="ml-2 rounded-none">
                        Today
                      </Badge>
                    )}
                  </h3>
                  <EventList events={group.events} />
                </div>
              ))}
            </div>
          ) : (
            <Empty className="rounded-none">
              <EmptyHeader>
                <EmptyMedia variant="icon" className="rounded-none">
                  <CalendarDays aria-hidden />
                </EmptyMedia>
                <EmptyTitle>No upcoming events</EmptyTitle>
                <EmptyDescription>
                  Events from {sourceName} will appear here after a refresh.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}

          <span className="text-muted-foreground text-xs">
            Source: {sourceName}
            {fetchedLabel ? ` · Synced ${fetchedLabel}` : ""}
          </span>
        </CardContent>
      </Card>
    </section>
  );
}
