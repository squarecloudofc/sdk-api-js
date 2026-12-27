// Thin types written from the pinned spec/openapi.json. Field names mirror the
// API (snake_case, plus its few camelCase keys) so responses pass through untouched.
// Keys the API omits at runtime are optional even where the spec marks them required.

/**
 * A file to upload: a path on disk (Node.js, Deno and Bun), a `Blob` or `File`, or
 * the file's bytes.
 */
export type FileInput = string | Blob | Uint8Array;

/** A point in time, as an ISO 8601 string or a `Date`. */
export type DateInput = string | Date;

/** Optional settings for {@link SquareCloudAPI}. */
export type SquareCloudAPIOptions = {
	/**
	 * The base URL of the API. The default is `BASE_URL`,
	 * `https://api.squarecloud.app/v2`. A trailing `/` is removed.
	 */
	baseUrl?: string;
	/**
	 * The timeout of each attempt, in milliseconds. The default is 30000.
	 *
	 * @remarks Calls that can take more than a minute have a timeout of at least
	 * 120 seconds: start, stop and restart, `databases.create()`,
	 * `databases.resetCredentials()`, snapshot `create()` and `restore()`, `ai.chat()`
	 * and `ai.decide()`. Uploads, a `files.write()` of more than 1 MiB
	 * and `downloadSnapshot()` have no timeout, so pass a `signal` to cancel them.
	 * `realtime()` is timed only until the stream opens. A value of 0 or less,
	 * `Infinity`, or 2^31 or more disables every timeout, including the 120-second
	 * minimum.
	 */
	timeoutMs?: number;
	/**
	 * How many times the SDK retries a failed call. The default is 2, and a negative
	 * value means no retries.
	 *
	 * @remarks The SDK retries only failures that are safe to repeat: network errors on
	 * GET calls, 503 `ANALYTICS_BUSY`, and 503 `DATABASE_UNAVAILABLE` on GET calls. It waits longer before each new attempt. It
	 * never retries a 429, because `RATE_LIMITED` can block you for about 30 minutes.
	 * A 503 `DATABASE_UNAVAILABLE` can arrive after a change was applied, so retry
	 * your own idempotent changes yourself.
	 */
	maxRetries?: number;
	/**
	 * The `User-Agent` header. It replaces the default,
	 * `squarecloud-sdk-js/<version>`, entirely.
	 */
	userAgent?: string;
	/**
	 * The `fetch` function that sends every request, for example to add a proxy or
	 * tracing. The default is the global `fetch`.
	 */
	fetch?: typeof fetch;
};

// Account & service

/** Your Square Cloud plan and its memory. */
export type Plan = {
	/**
	 * The plan name, such as `hobby-2`, `standard-8`, `pro-16` or `enterprise-64`. It
	 * is `free` when the account has no active plan.
	 */
	name: string;
	/**
	 * The plan's memory in MB: the total `limit`, the memory still `available`, and
	 * the memory `used` by your applications and databases.
	 */
	memory: { limit: number; available: number; used: number };
	/**
	 * When the plan expires, as a Unix timestamp in milliseconds. Despite its name, it
	 * is a point in time, not a length of time. It is `null` when the account has no
	 * active plan.
	 */
	duration: number | null;
	/**
	 * The plan's due day, from 1 to 31, in Brasília time. Each period ends on this day,
	 * or on the last day of a month that does not have it. It is omitted on a plan that
	 * has not renewed since the field was introduced, and then the day of `duration`
	 * applies.
	 */
	anchor_day?: number;
};

/** Your Square Cloud user. */
export type User = {
	id: string;
	name: string;
	email: string;
	/** The preferred locale, such as `en-US`. */
	locale: string;
	plan: Plan;
	created_at: string;
};

/** An application as {@link Account} lists it. */
export type AppSummary = {
	id: string;
	name: string;
	/** The description. It is omitted when the application has none. */
	desc?: string;
	/** The memory allocated to the application, in MB. */
	ram: number;
	/** The language, such as `javascript`. */
	lang: string;
	/**
	 * The default `<subdomain>.squareweb.app` hostname. It is omitted or `null` when
	 * the application is not a website.
	 */
	domain?: string | null;
	/** The custom domain. It is omitted or `null` when none is set. */
	custom?: string | null;
	/** The cluster that hosts the application. */
	cluster: string;
	created_at: string;
};

/** A database as {@link Account} lists it. */
export type DatabaseSummary = {
	id: string;
	name: string;
	/** The memory allocated to the database, in MB. */
	ram: number;
	/** The database engine. */
	type: string;
	/** The cluster that hosts the database. */
	cluster: string;
	created_at: string;
};

/**
 * Your user, with the applications and databases your API key can see. An API key
 * limited to specific resources sees only those.
 */
export type Account = {
	user: User;
	applications: AppSummary[];
	databases: DatabaseSummary[];
};

/** The health of one Square Cloud service or external dependency. */
export type ServiceEntry = {
	name: string;
	/** `unknown` means the check could not run, which is not evidence of an outage. */
	status: "operational" | "degraded" | "outage" | "maintenance" | "unknown";
	/** What is wrong and what it affects. It is present only when the entry is not operational. */
	summary?: string;
	/** The number of open incidents. */
	unresolved_incidents?: number;
	/** The number of components that are not fully working. */
	degraded_components?: number;
	/** The recent and daily average API latency in milliseconds, and whether it is `elevated`. */
	api_latency?: {
		recent_ms?: number;
		day_mean_ms?: number;
		elevated?: boolean;
	};
};

/** A maintenance or incident posted on the status page. */
export type ServiceIncident = {
	type: "maintenance" | "incident";
	title: string;
	status: "maintenance" | "degraded" | "outage" | "operational" | "unknown";
	started_at: string;
	/** When a maintenance is expected to end. It is `null` when no end was announced. */
	ends_at?: string | null;
	/** The names of the affected components. */
	affected: string[];
	/** The latest update, as written on the status page. It can contain Markdown. */
	update?: string;
	updated_at?: string | null;
};

/** A status page component that is not operational. */
export type ServiceComponent = {
	name: string;
	status: "maintenance" | "degraded" | "outage";
};

/** The public status of the Square Cloud platform, from `service.status()`. */
export type ServiceStatus = {
	/** `unknown` means the check could not run, which is not evidence of an outage. */
	status: "online" | "maintenance" | "degraded" | "unknown";
	/** A summary of the status. */
	message: string;
	checked_at?: string;
	stale?: boolean;
	/** The health of each Square Cloud service, by name. */
	services?: Record<string, ServiceEntry>;
	/** The health of each external service the platform depends on, by name. */
	dependencies?: Record<string, ServiceEntry>;
	/** The open maintenances and incidents. */
	incidents?: ServiceIncident[];
	/** The components that are not operational. */
	components?: ServiceComponent[];
};

// Snapshots

/** Which snapshots `account.snapshots()` lists: those of your applications or of your databases. */
export type SnapshotScope = "applications" | "databases";

/** A snapshot of an application or database that you can download or restore. */
export type Snapshot = {
	/**
	 * The snapshot id that `snapshots.restore()` takes, in the form
	 * `<appId|databaseId>[_<runtime>][_<origin>]`.
	 */
	name: string;
	/** The size in bytes. */
	size: number;
	/** When the snapshot was last modified. */
	modified: string;
	/** The signed query string of the download URL. */
	key: string;
	/** The snapshot version that `snapshots.restore()` takes. */
	version_id: string;
	/**
	 * A signed download URL. Pass it to `downloadSnapshot()`. Listings are cached, so a
	 * listed link can have as little as about 15 minutes left. Download soon after you
	 * list, and list again when a link has expired.
	 */
	url: string;
	/** The database engine or application language. It is `null` on old snapshots. */
	runtime?: string | null;
	/** Whether the snapshot was taken automatically or by hand, or `null` when unknown. */
	origin?: "automatic" | "manual" | null;
};

/**
 * The result of `snapshots.create()`.
 *
 * `pending` is `true` while a large snapshot is still being generated. It shows up in
 * `snapshots.list()` within about 2 minutes, so poll `list()` and do not call
 * `create()` again.
 */
export type SnapshotCreated =
	| { pending: true }
	| {
			pending: false;
			/**
			 * A signed download URL, valid for 1 hour. Pass it to `downloadSnapshot()`. It
			 * is `""` when your API key lacks the `snapshots:read` scope.
			 */
			url: string;
			/**
			 * The signed query string of `url`. It is `""` when your API key lacks the
			 * `snapshots:read` scope.
			 */
			key: string;
	  };

/**
 * The result of `snapshots.restore()`.
 *
 * `pending` is `true` when the restore took longer than about 90 seconds and is still
 * running. Follow it with `snapshots.restoreState()`, and do not call `restore()`
 * again.
 */
export type SnapshotRestored = { pending: boolean };

/** The progress of the latest snapshot restore. Timestamps are Unix times in milliseconds. */
export type SnapshotRestoreState = {
	/**
	 * `queued` or `running` while the restore runs, then `success` or `error` for 1 hour
	 * after it ends. `none` means there was no restore in the last hour.
	 */
	state: "none" | "queued" | "running" | "success" | "error";
	/**
	 * The current step while the restore runs. Every restore starts at `queued` and
	 * `inspect`, and ends at `done`, or at `interrupted` when it was cut off. An
	 * application goes through `download`, `preflight`, `verify`, `lock`, `stop`, `wipe`,
	 * `unzip` and `start`. A database goes through `download`, `preflight`, `verify`,
	 * `pull`, `unzip`, `stop`, `init`, `load`, `start` and `cleanup`, plus `recovery`
	 * for some MySQL and MongoDB snapshots.
	 */
	step?: string;
	/** Why the restore failed, such as `SNAPSHOT_CORRUPT`. It is present when `state` is `error`. */
	code?: string;
	/** When the restore started. */
	started_at?: number;
	/** When the restore ended. It is present once `state` is `success` or `error`. */
	finished_at?: number;
};

// Apps

/** An application, as `apps.get()` returns it. */
export type App = {
	id: string;
	name: string;
	/** The description. It is omitted when the application has none. */
	desc?: string;
	/** The user id of the owner. */
	owner: string;
	/** The cluster that hosts the application. */
	cluster: string;
	/** The memory allocated to the application, in MB. */
	ram: number;
	/** The language, such as `javascript`, `python` or `static`. */
	language: string;
	/**
	 * The default `<subdomain>.squareweb.app` hostname. It is omitted or `null` when
	 * the application is not a website.
	 */
	domain?: string | null;
	/** The custom domain. It is omitted or `null` when none is set. */
	custom?: string | null;
	created_at: string;
};

/** The new application that `apps.create()` returns. */
export type AppCreated = {
	id: string;
	name: string;
	/** The description from the configuration file. It is omitted when unset. */
	description?: string;
	/**
	 * The full `<subdomain>.squareweb.app` hostname. It is omitted when the application
	 * is not a website.
	 */
	domain?: string;
	/** The cluster the application was deployed to. */
	cluster?: string;
	/** The memory allocated to the application, in MB. */
	ram: number;
	/** The CPU shares allocated to the application. */
	cpu: number;
	/**
	 * The detected language, such as `javascript`, and the `version` from the
	 * configuration file, such as `recommended` or `22`.
	 */
	language: { name: string; version: string };
};

/**
 * Whether one application or database is running, as `statusAll()` lists it. `cpu`
 * and `ram` are present only while it runs.
 */
export type StatusListItem = {
	id: string;
	running: boolean;
	/** The CPU usage, such as `"0.50%"`. */
	cpu?: string;
	/** The memory in use, such as `"120.40MB"`. */
	ram?: string;
};

/**
 * The current usage of an application or database, from `status()`. Values are
 * formatted strings by default and numbers with `{ raw: true }`.
 */
export type RuntimeStats<Raw extends boolean = false> = {
	/** The CPU usage, such as `"0.5%"`, or a percentage with `{ raw: true }`. */
	cpu: Raw extends true ? number : string;
	/** The memory in use, such as `"120.4MB"`, or a number of MB with `{ raw: true }`. */
	ram: Raw extends true ? number : string;
	/** The container state, such as `running` or `exited`. */
	status: string;
	running: boolean;
	/**
	 * `true` while a snapshot restore is queued or running. `status` keeps showing the
	 * container's own state.
	 */
	restoring?: boolean;
	/** The storage in use, as a formatted string, or a number of bytes with `{ raw: true }`. */
	storage: Raw extends true ? number : string;
	/**
	 * The network traffic, in total and right now. Each is a formatted string, or
	 * `[incoming, outgoing]` bytes with `{ raw: true }`.
	 */
	network: {
		total: Raw extends true ? [number, number] : string;
		now: Raw extends true ? [number, number] : string;
	};
	/**
	 * When the container last started, as a Unix timestamp in milliseconds. Despite its
	 * name, it is a point in time, not a length of time. It is `null` when stopped.
	 */
	uptime: number | null;
};

/** One point of `metrics()`. Points come newest first. */
export type MetricPoint = {
	date: string;
	/** The CPU usage, as a percentage of the plan's CPU. With `range: "7d"`, the hour's average. */
	cpu: number;
	/** The memory in use, in MB. With `range: "7d"`, the hour's average. */
	ram: number;
	/**
	 * `[received, sent]` bytes since the container started. The values only grow, so a
	 * drop means the container restarted.
	 */
	net: number[];
	/**
	 * `[read, written]` bytes since the container started, like `net`. It is `null` on a
	 * point without a reading.
	 */
	disk?: number[] | null;
	/** The bytes on the container's disk. It is `null` on a point without a reading. */
	storage?: number | null;
	/** The hour's CPU peak. It is present only with `range: "7d"`. */
	cpu_max?: number;
	/** The hour's memory peak. It is present only with `range: "7d"`. */
	ram_max?: number;
};

/** A hostname of one of your applications, from `apps.domains()`. */
export type AppDomain = {
	app_id: string;
	hostname: string;
	/** `subdomain` for the default `squareweb.app` hostname, or `custom`. */
	type: "subdomain" | "custom";
};

/** Your custom domains and the applications that serve each one, from `apps.loadBalancers()`. */
export type LoadBalancers = {
	/** How many applications can share one domain on your plan. */
	limit: number;
	/** One entry per custom domain, with the applications that serve it. */
	balancers: {
		hostname: string;
		apps: { id: string; name: string; cluster?: string }[];
	}[];
};

/** One event in the timeline of a Git deploy, from `deploys.list()`. */
export type DeployEvent = {
	/** The commit SHA. */
	id: string;
	state: "pending" | "clone" | "commit" | "restarting" | "success" | "error";
	date: string;
	/** Always `git`, because only deploys from a webhook or the GitHub App are recorded. */
	source: "git";
	/** The branch. It is present on `clone` events. */
	branch?: string;
	/** Why the deploy failed, such as `CLONE_FAILED`. It is present on `error` events. */
	code?: string;
	/** The details of the failure. It is present on some `error` events. */
	message?: string;
	/** The files the commit added, removed and modified. It is present on `commit` events. */
	files?: { added: string[]; removed: string[]; modified: string[] };
};

/** The GitHub App link that `deploys.current()` reports. */
export type DeployRepository = {
	id: number | null;
	/** The repository's full name, such as `octocat/hello-world`. */
	name: string | null;
	branch: string | null;
};

/** How Git deploys are set up, from `deploys.current()`. It is `{}` when nothing is set up. */
export type DeployCurrent = {
	/** The GitHub App link. */
	app?: DeployRepository;
	/**
	 * The webhook URL. It is masked unless your API key may configure the webhook,
	 * which needs the `apps:deploy` scope.
	 */
	webhook?: string;
};

/** The repository that `deploys.linkGithubApp()` linked. */
export type LinkedRepository = {
	/** The GitHub repository id. */
	id: number;
	/** The repository's full name, such as `octocat/hello-world`. */
	full_name: string;
	branch: string;
};

/** Environment variables, as names mapped to values. */
export type EnvVars = Record<string, string>;

/** A file or directory, from `files.list()`. */
export type FileEntry = {
	name: string;
	type: "file" | "directory";
	/** The size in bytes. Some directory entries omit it, such as one a commit just unpacked. */
	size?: number;
	/**
	 * When the entry was last modified, as a Unix timestamp in milliseconds that can
	 * have a fraction. It is `null` when unreadable, and omitted where `size` is.
	 */
	lastModified?: number | null;
};

/**
 * The content of `files.write()`. A string is written as text, and bytes are written
 * as they are. It can be at most 10 MB, and empty content creates an empty file.
 */
export type FileContent = string | Uint8Array;

// Realtime

/**
 * The live state of the container, from a realtime `status` event. The SDK merges each
 * partial update into the last full state, so every field stays present once sent.
 */
export type RealtimeStatus = {
	/** The CPU usage, as a percentage. */
	cpu?: number;
	/** The number of CPU cores allocated. */
	cpuLimit?: number;
	/** `[used, limit]` memory in MB. */
	ram?: [number, number];
	/** The container state, such as `running`. */
	status?: string;
	/**
	 * The network traffic: `i` bytes in and `o` bytes out in total, and the current
	 * rate in bytes per second in `new`.
	 */
	netIO?: { i: number; o: number; new?: { i: number; o: number } };
	/** The disk traffic: `i` bytes read and `o` bytes written. */
	bIO?: { i: number; o: number };
	/** When the container started, as a Unix timestamp in milliseconds. */
	uptime?: number;
};

/**
 * One event from `apps.realtime()`. Every event has `event`, `data` (the raw text the
 * API sent) and `id`.
 */
export type RealtimeEvent =
	| {
			event: "logs";
			data: string;
			id?: string;
			/** Whether the line came from standard output or standard error. */
			stream: "stdout" | "stderr";
			/** The log line. */
			line: string;
	  }
	| {
			event: "status";
			data: string;
			id?: string;
			/** The full, merged state of the container. */
			status: RealtimeStatus;
	  }
	/**
	 * `system` events carry a code in `data`, such as `REALTIME_CONNECTING | <id>`,
	 * `REALTIME_TIMEOUT` or `REALTIME_DISCONNECTED`. `error` events carry an error code,
	 * such as `CONTAINER_NOT_FOUND`. `message` is an event the API sent without a name.
	 */
	| { event: "system" | "error" | "message"; data: string; id?: string };

// Network

/**
 * The optional filters of `network.analytics()`. Each takes the exact `type` value of
 * an item in its breakdown. A malformed value throws 400 `INVALID_FILTER`.
 */
export type AnalyticsFilters = {
	/** A two-letter country code, such as `BR`. */
	country?: string;
	ip?: string;
	/** A path prefix, such as `/api`. */
	path?: string;
	/** A response status, such as `404`. */
	status?: string;
	os?: string;
	browser?: string;
	protocol?: string;
	/** A referer host. `Direct` matches requests without a referer. */
	referer?: string;
	/** A network, in the `"NAME (ASN)"` form of the `providers` breakdown, such as `GOOGLE (15169)`. */
	provider?: string;
	content_type?: string;
	bot?: string;
};

/** One item of a `network.analytics()` breakdown. */
export type AnalyticsBucket = {
	/** The value of the dimension, such as a country code. Providers use the `"NAME (ASN)"` form. */
	type: string;
	visits: number;
	requests: number;
	/** The response bytes served. */
	bytes: number;
	date?: string;
};

/** The traffic of a website in a time window, from `network.analytics()`. */
export type NetworkAnalytics = {
	/** The totals over time. */
	visits: {
		visits: number;
		requests: number;
		/** The response bytes served. */
		bytes: number;
		/** The request bytes received from visitors, such as uploads and request bodies. */
		bytes_in?: number;
		date: string;
	}[];
	countries: AnalyticsBucket[];
	devices: AnalyticsBucket[];
	os: AnalyticsBucket[];
	browsers: AnalyticsBucket[];
	protocols: AnalyticsBucket[];
	methods: AnalyticsBucket[];
	paths: AnalyticsBucket[];
	referers: AnalyticsBucket[];
	providers: AnalyticsBucket[];
	ips: AnalyticsBucket[];
	status_codes: AnalyticsBucket[];
	bots: AnalyticsBucket[];
	content_types: AnalyticsBucket[];
};

/** The HTTP errors a website served in a time window, from `network.errors()`. */
export type NetworkErrors = {
	summary: { total: number; by_class: { "4xx": number; "5xx": number } };
	by_status: { status: number; requests: number }[];
	/** The errors over time, with the count of each status in `buckets`. */
	timeseries: {
		date: string;
		buckets: Record<string, number>;
		total: number;
	}[];
	/** The paths with the most errors. */
	top_paths: {
		path: string;
		method: string | null;
		total: number;
		by_status: Record<string, number>;
	}[];
	by_method: {
		method: string | null;
		total: number;
		by_status: Record<string, number>;
	}[];
};

/** One request to a website, from `network.logs()`. */
export type NetworkLog = {
	timestamp: string;
	client: {
		ip: string | null;
		country: string | null;
		location: string | null;
		/** The client's network number. */
		asn: string;
		/** The user agent. */
		agent: string | null;
		category: string | null;
	};
	request: {
		mitigated: boolean;
		method: string;
		host: string;
		path: string;
		query: string | null;
		protocol: string;
		referer: string | null;
	};
	response: {
		status: number;
		contentType: string | null;
		cache: string | null;
	};
};

/** Response time percentiles in milliseconds. Each is `null` when the window has no requests. */
export type Percentiles = {
	p50: number | null;
	p95: number | null;
	p99: number | null;
};

/**
 * The response times of a website in a time window, from `network.performance()`.
 * `edge` is the time to the first byte at the edge, and `origin` is your application's
 * response time. Times are in milliseconds.
 */
export type NetworkPerformance = {
	summary: { edge: Percentiles; origin: Percentiles; requests: number };
	timeseries: {
		date: string;
		requests: number;
		edge: Percentiles;
		origin: Percentiles;
	}[];
	countries: {
		type: string;
		p50: number | null;
		p95: number | null;
		requests: number;
	}[];
	/** The edge locations that served the requests. */
	colos: {
		type: string;
		city: string | null;
		country: string | null;
		p50: number | null;
		p95: number | null;
		requests: number;
	}[];
	slowest_paths: {
		path: string;
		p95: number | null;
		p99: number | null;
		requests: number;
	}[];
};

/** A DNS record to create at your domain registrar, from `network.dns()`. */
export type DNSRecord = {
	type: "txt" | "cname";
	name: string;
	value: string;
	/** The validation state, such as `pending` or `active`. */
	status: string;
	/**
	 * Why the record is not active yet, as at most 3 messages in English. It is present
	 * only on a record that is not `active`.
	 */
	errors?: string[];
	/**
	 * `true` on the one `_acme-challenge` CNAME record that you can create instead of
	 * every SSL TXT record. It does not count when you check whether the domain is ready.
	 */
	fallback?: boolean;
	/**
	 * `true` on the traffic CNAME record when the domain reaches Square Cloud through
	 * your own proxy, which already serves HTTPS for it. The SSL records are then
	 * `optional`.
	 */
	proxied?: boolean;
	/**
	 * `true` on the SSL TXT records while the domain is `proxied`. You need them only if
	 * you turn the proxy off, and they do not count when you check whether the domain
	 * is ready.
	 */
	optional?: boolean;
	/**
	 * What public DNS holds for a TXT record that is not active yet: `match` when your
	 * value is published and only validation is pending, `mismatch` when the name holds
	 * another value, usually an old one to replace, and `absent` when nothing is
	 * published there yet. It is omitted when public DNS could not be read.
	 */
	observed?: "match" | "mismatch" | "absent";
};

/**
 * The connections your application opened in the last 15 minutes, from
 * `network.outbound()`. Times are ISO 8601 strings.
 */
export type OutboundConnections = {
	/** The time window. Each end is `null` when the window is empty. */
	window: { from: string | null; to: string | null };
	/** One item per destination, at most 64. A stopped application has none. */
	hosts: {
		/** The hostname, or the bare IP address when `source` is `ip`. */
		host: string;
		/** A platform that Square Cloud recognizes, such as `discord`, or `null`. */
		platform: string | null;
		/**
		 * Where the hostname came from: `sni`, `quic` or `ech` from the connection's
		 * handshake, `dns` from a lookup, or `ip` when there was no name.
		 */
		source: "sni" | "quic" | "ech" | "dns" | "ip" | null;
		protocol: "tcp" | "quic" | null;
		/** The new connections in the window. */
		connections: number;
		/** The estimated requests per second, or `null` for an unwatched destination. */
		requests_per_second: number | null;
		/** The bytes sent, or `null` for an unwatched destination. */
		bytes_out: number | null;
		first_seen: string | null;
		last_seen: string | null;
		/**
		 * Up to 3 destinations as `ip:port`. Behind a Square Cloud hostname, an IPv4
		 * address shows only its first and last parts.
		 */
		destinations: string[];
		/** `true` when the counts are approximate. */
		approx: boolean;
	}[];
	/** The destinations past the first 64, counted together. */
	other: { hosts: number; connections: number };
	/** The new connections in each minute of the window. */
	connections_per_minute: { at: string; count: number }[];
};

// Databases

/** A database engine: MongoDB, MySQL, Redis or PostgreSQL. */
export type DatabaseType = "mongo" | "mysql" | "redis" | "postgres";

/** A database, as `databases.get()` returns it. */
export type Database = {
	id: string;
	name: string;
	/** The user id of the owner. */
	owner: string;
	/** The cluster that hosts the database. */
	cluster: string;
	/** The memory allocated to the database, in MB. */
	ram: number;
	type: DatabaseType;
	/**
	 * The TCP port the database listens on. It is omitted for a workspace Viewer or
	 * Manager, whose role does not reach the database's data.
	 */
	port?: number;
	created_at: string;
};

/** The database that `databases.create()` creates. */
export type DatabaseCreate = {
	/** The name, 1 to 32 characters. */
	name: string;
	/**
	 * The memory in MB, as a whole number of at most 32768. A fraction or a string
	 * throws 400 `INVALID_MEMORY`.
	 */
	memory: number;
	type: DatabaseType;
	/**
	 * A full engine version, or a prefix such as `"8"`. Any other version creates the
	 * latest one.
	 */
	version: string;
};

/** The new database that `databases.create()` returns. */
export type DatabaseCreated = {
	id: string;
	name: string;
	/** The memory allocated to the database, in MB. */
	memory: number;
	/** The CPU shares allocated to the database. */
	cpu: number;
	type: DatabaseType;
	/** The password. Only this result and `resetCredentials()` return it, so store it. */
	password: string;
	/**
	 * The base64-encoded PEM, with the private key followed by the certificate. It is
	 * `null` when it could not be produced.
	 */
	certificate?: string | null;
	/** A connection string with the password included. */
	connection_url: string;
	/** The cluster that hosts the database. */
	cluster: string;
};

/** The changes `databases.update()` applies. Pass at least one field. */
export type DatabaseUpdate = {
	name?: string;
	/**
	 * The new memory in MB, as a whole number. It must be at least the engine's minimum,
	 * 1024 MB for MongoDB, PostgreSQL and MySQL and 512 MB for Redis, and at most 32768.
	 * A new value restarts PostgreSQL, MySQL and Redis, which drops their connections.
	 * MongoDB is resized without a restart.
	 */
	ram?: number;
};

// Workspaces

/** The new workspace that `workspaces.create()` returns. */
export type WorkspaceCreated = { id: string; name: string };

/**
 * A member's role in a workspace. `admin` can manage everything, including snapshot
 * restores. `maintain` is the developer role: it can commit, start and stop
 * applications, manage files, DNS, the cache and environment variables, create and list
 * snapshots, and reach the data of shared databases. `manager` can monitor applications
 * and databases and start and stop them. `view` can only read.
 */
export type WorkspaceGroup = "admin" | "maintain" | "manager" | "view";

/**
 * A workspace's icon. `name` is one of the API's icon names, such as `rocket`, and
 * `color` one of its colors, such as `teal`. Any other value throws 400 `INVALID_ICON`.
 */
export type WorkspaceIcon = { name: string; color: string };

/** The changes `workspaces.update()` applies. Pass at least one field. */
export type WorkspaceUpdate = {
	/** The new name: 1 to 32 letters, numbers, spaces, hyphens or underscores. */
	name?: string;
	/** The new icon, or `null` to remove it. */
	icon?: WorkspaceIcon | null;
};

/** The workspace after `workspaces.update()`. */
export type WorkspaceUpdated = {
	id: string;
	name: string;
	/** The icon. It is omitted or `null` when none is set. */
	icon?: WorkspaceIcon | null;
	/** Whether members need two-factor authentication to use the workspace. */
	require_2fa?: boolean;
};

/** The changes `workspaces.members.update()` applies. Pass at least one field. */
export type WorkspaceMemberUpdate = {
	/** The new role. */
	group?: WorkspaceGroup;
	/**
	 * When the member's access ends, as a date such as `"2026-12-31"` (midnight UTC), a
	 * date and time with its time zone, or a `Date`. It must be in the future and at
	 * most 365 days ahead. `null` removes the deadline.
	 */
	expiresAt?: DateInput | null;
	/**
	 * Whether the member gets the workspace's alerts. A member can turn off their own
	 * alerts, and only the owner can turn them on.
	 */
	alerts?: boolean;
};

/** A workspace, with its members and shared applications and databases. */
export type Workspace = {
	/** 32 hexadecimal characters. Older workspaces keep a 40-character id. */
	id: string;
	name: string;
	/** The user id of the owner. */
	owner: string;
	members: {
		/** The member's user id. */
		id: string;
		/** The member's name, or `null` when it cannot be found, such as for a deleted account. */
		name: string | null;
		group: WorkspaceGroup | "owner";
		joinedAt: string;
		/** When the member's access ends, or `null` when it does not expire. */
		expires_at?: string | null;
		/** Whether the member gets the workspace's alerts. It is present on your own row and for the owner. */
		alerts?: boolean;
		/** The member's last activity, or `null` when unknown. Only the owner and admins see it. */
		last_active_at?: string | null;
		/**
		 * Whether the member has two-factor authentication on. Only the owner sees it, in
		 * `workspaces.get()`.
		 */
		two_factor?: boolean;
	}[];
	applications: {
		id: string;
		name: string;
		/** The description, or `null` when unset. */
		desc: string | null;
		/** The memory allocated to the application, in MB. */
		ram: number;
		/** The language, such as `javascript`. */
		lang: string;
		/** The default hostname. It is omitted or `null` when the application is not a website. */
		domain?: string | null;
		/** The custom domain. It is omitted or `null` when none is set. */
		custom?: string | null;
	}[];
	/**
	 * The databases shared in the workspace. Members reach them through the composite id
	 * `<databaseId>-<workspaceId>`.
	 */
	databases?: {
		id: string;
		name: string;
		type: DatabaseType;
		/** The memory allocated to the database, in MB. */
		ram: number;
	}[];
	/** The icon. It is omitted when none is set. */
	icon?: WorkspaceIcon;
	createdAt: string;
	/**
	 * What the owner's plan gives the members: network analytics and the activity feed.
	 * Only `workspaces.get()` returns it.
	 */
	owner_features?: { network_analytics?: boolean; activity?: boolean };
	/**
	 * Whether members need two-factor authentication on their account to use the
	 * workspace. It is omitted when not required. The owner changes it in the dashboard.
	 */
	require_2fa?: boolean;
	/**
	 * Present when you cannot use the workspace yet: it requires two-factor
	 * authentication, and your account does not have it. `applications` and `databases`
	 * are then empty. Only `workspaces.list()` returns it.
	 */
	locked?: "two_factor";
};

// AI (OpenAI-compatible). The SDK does not stream responses.

/** A message of a chat, in the OpenAI format. */
export type ChatMessage = {
	role: "system" | "user" | "assistant" | "tool";
	/**
	 * The text, as a string or as parts. Text parts are joined with a line break. A user
	 * message also takes images, each as a public `https` link or as a `data:image/...`
	 * URL of up to 2 MB. A request takes at most 3 images, counting every message in it.
	 */
	content?:
		| string
		| (
				| { type: "text"; text: string }
				| { type: "image_url"; image_url: { url: string } }
		  )[];
	tool_call_id?: string;
	tool_calls?: Record<string, unknown>[];
};

/** The request of `ai.chat()`, in the OpenAI format. */
export type ChatRequest = {
	/** Ignored. The completion always reports the `cubic` model. */
	model?: string;
	messages: ChatMessage[];
	tools?: Record<string, unknown>[];
	tool_choice?:
		| "auto"
		| "none"
		| "required"
		| { type: "function"; function: { name: string } };
	/**
	 * The most tokens the completion can use, lowered to your plan's maximum when
	 * higher. It takes precedence over `max_tokens`.
	 */
	max_completion_tokens?: number;
	/** The older name of `max_completion_tokens`. */
	max_tokens?: number;
	temperature?: number;
	/** Up to 4 sequences that end the completion. The sequence itself is not returned. */
	stop?: string | string[];
	/**
	 * How much the model reasons before it answers. `none`, the default, answers at once.
	 * The reasoning counts against `max_completion_tokens`, and its text is never
	 * returned.
	 */
	reasoning_effort?: "none" | "minimal" | "low" | "medium" | "high";
};

/** The completion that `ai.chat()` returns, in the OpenAI format. */
export type ChatCompletion = {
	id: string;
	object: string;
	created: number;
	model: string;
	choices: {
		index: number;
		message: {
			role: string;
			content: string | null;
			tool_calls?: Record<string, unknown>[];
		};
		finish_reason: string;
	}[];
	usage: {
		prompt_tokens: number;
		completion_tokens: number;
		total_tokens: number;
	};
};

/**
 * One question of `ai.decide()`.
 *
 * `noul` asks yes or no and can describe each side in `criteria` as
 * `{ true: "...", false: "..." }`. `choice` picks one option of `criteria`, an object of
 * 2 to 32 options that maps each name to what it means. `score` picks a level of
 * `criteria`, an array of 2 to 32 levels, lowest first.
 */
export type DecisionQuestion = {
	type: "noul" | "choice" | "score";
	/** Guidance for this question, as text or as structured JSON. */
	instructions?: string | Record<string, unknown> | unknown[];
	criteria?: Record<string, unknown> | unknown[];
};

/** The request of `ai.decide()`. */
export type DecisionRequest = {
	/** Ignored. The decision always reports the `cubic-decision` model. */
	model?: string;
	/** The content to evaluate, as non-empty text or as a JSON object or array. Text only. */
	state: string | Record<string, unknown> | unknown[];
	/**
	 * Up to 16 questions by name. A name has at most 64 letters, digits, `_`, `-` or
	 * `.`.
	 */
	questions: Record<string, DecisionQuestion>;
};

/**
 * The answer to one question of `ai.decide()`, each with its `confidence`. A question
 * the model declines comes back as `{ type: "refusal" }`.
 */
export type DecisionAnswer = {
	type: "noul" | "choice" | "score" | "refusal";
	/** For `noul`, the probability of yes, from 0 to 1. */
	noul?: number;
	/** For `choice`, the name of the chosen option. */
	choice?: string;
	/** For `score`, the position on the scale. */
	score?: number;
	confidence?: number;
	/** For `choice` and `score`, the probability of each option or level. */
	probabilities?: Record<string, number>;
	/** For `score`, the name of each level. */
	legend?: unknown;
};

/** The result of `ai.decide()`: one typed answer per question. */
export type Decision = {
	id: string;
	/** Always `decision`. */
	object: string;
	/** When the decision was made, as a Unix timestamp in seconds. */
	created: number;
	/** Always `cubic-decision`. */
	model: string;
	/** The answers, by question name. */
	answers: Record<string, DecisionAnswer>;
	usage: {
		input_tokens: number;
		output_tokens: number;
		total_tokens: number;
	};
};
