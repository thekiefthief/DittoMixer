type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const isProduction = process.env.NODE_ENV === "production";
const VALID_LEVELS: readonly string[] = ["debug", "info", "warn", "error"];
const envLevel = process.env.LOG_LEVEL?.toLowerCase();
const minLevel: LogLevel = (envLevel && VALID_LEVELS.includes(envLevel) ? envLevel : (isProduction ? "info" : "debug")) as LogLevel;

interface LogEntry {
  level: LogLevel;
  service: string;
  msg: string;
  timestamp: string;
  [key: string]: unknown;
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[minLevel];
}

function formatPretty(entry: LogEntry): string {
  const time = new Date(entry.timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const levelColors: Record<LogLevel, string> = {
    debug: "\x1b[90m",
    info: "\x1b[36m",
    warn: "\x1b[33m",
    error: "\x1b[31m",
  };
  const reset = "\x1b[0m";
  const color = levelColors[entry.level];

  const { level: _l, service, msg, timestamp: _t, ...extra } = entry;
  const extraStr = Object.keys(extra).length > 0 ? ` ${JSON.stringify(extra)}` : "";
  return `${time} ${color}[${service}]${reset} ${msg}${extraStr}`;
}

function emit(entry: LogEntry): void {
  if (!shouldLog(entry.level)) return;

  if (isProduction) {
    const out = JSON.stringify(entry);
    if (entry.level === "error") {
      process.stderr.write(out + "\n");
    } else {
      process.stdout.write(out + "\n");
    }
  } else {
    const formatted = formatPretty(entry);
    if (entry.level === "error") {
      console.error(formatted);
    } else if (entry.level === "warn") {
      console.warn(formatted);
    } else {
      console.log(formatted);
    }
  }
}

export interface Logger {
  debug(msg: string, meta?: Record<string, unknown>): void;
  info(msg: string, meta?: Record<string, unknown>): void;
  warn(msg: string, meta?: Record<string, unknown>): void;
  error(msg: string, meta?: Record<string, unknown>): void;
}

export function createLogger(service: string): Logger {
  function logAt(level: LogLevel, msg: string, meta?: Record<string, unknown>): void {
    emit({
      level,
      service,
      msg,
      timestamp: new Date().toISOString(),
      ...meta,
    });
  }

  return {
    debug: (msg, meta?) => logAt("debug", msg, meta),
    info: (msg, meta?) => logAt("info", msg, meta),
    warn: (msg, meta?) => logAt("warn", msg, meta),
    error: (msg, meta?) => logAt("error", msg, meta),
  };
}
