import { SquareCloudAPI, SquareCloudAPIError } from "@squarecloud/api";

const api = new SquareCloudAPI(process.env.SQUARECLOUD_API_KEY ?? "");

// ─── Deploy: a path streams from disk, and a Blob, File or Uint8Array works too ─
const created = await api.apps.create("./my-bot.zip");
const appId = created.id;
// An application shared with you through a workspace uses `${appId}-${workspaceId}`

// ─── Lifecycle ────────────────────────────────────────────────────────────────
const app = await api.apps.get(appId);
console.log(app.name, app.language, app.domain ?? "(not a website)");

await api.apps.restart(appId);
const status = await api.apps.status(appId); // { cpu: "0.5%", ram: "120.4MB", ... }
const raw = await api.apps.status(appId, { raw: true }); // numbers instead of strings
console.log(status.running, raw.cpu, await api.apps.logs(appId));

// ─── Environment variables ────────────────────────────────────────────────────
await api.apps.envs.set(appId, { NODE_ENV: "production" });
await api.apps.envs.delete(appId, ["DEBUG"]);

// ─── Files: text or binary, at most 10 MB ────────────────────────────────────
await api.apps.files.write(appId, "/config.json", '{"debug":false}');
await api.apps.files.write(
	appId,
	"/logo.png",
	new Uint8Array([137, 80, 78, 71]),
);
const bytes = await api.apps.files.read(appId, "/config.json");
console.log(new TextDecoder().decode(bytes));
await api.apps.files.move(appId, "/config.json", "/config.old.json");

// ─── Commit: a zip is unpacked at `path`, and other files go to `path/filename` ─
await api.apps.commit(appId, "./dist.zip", { path: "/" });
await api.apps.commit(appId, new Blob(["console.log(1)"]), {
	filename: "index.js",
});

// ─── Deploys: a GitHub webhook, or the Square Cloud GitHub App ────────────────
const webhook = await api.apps.deploys.setWebhook(appId, "ghp_xxx");
const linked = await api.apps.deploys.linkGithubApp(
	appId,
	"octocat/hello-world",
	"main",
);
console.log(webhook, linked.full_name, linked.branch);
for (const timeline of await api.apps.deploys.list(appId)) {
	console.log(timeline.at(-1)?.state, timeline[0]?.source);
}
const { app: repo } = await api.apps.deploys.current(appId); // {} when nothing is set up
console.log(repo?.name ?? "no GitHub App link");
await api.apps.deploys.unlinkGithubApp(appId);

// ─── Network: traffic and domains, for websites ──────────────────────────────
const end = new Date();
const start = new Date(end.getTime() - 24 * 3600 * 1000);
const analytics = await api.apps.network.analytics(appId, start, end, {
	country: "BR",
});
const errors = await api.apps.network.errors(appId, start, end, {
	include_4xx: true,
});
console.log(
	errors?.summary.total ?? 0,
	await api.apps.network.logs(appId, start, end),
);
console.log(analytics?.visits.length ?? "no traffic in this window");
// The first time your account uses a domain, this throws 403 DOMAIN_NOT_VERIFIED with
// the TXT record to create in `message`. Make the same call again once it exists.
await api.apps.network.setDomain(appId, "example.com");
// Ready once every record is active, except the `fallback` and `optional` ones
const records = await api.apps.network.dns(appId);
console.log(
	records.every((r) => r.fallback || r.optional || r.status === "active"),
);
await api.apps.network.purgeCache(appId);

// ─── Outbound: the hosts any application connected to in the last 15 minutes ──
const { hosts, other } = await api.apps.network.outbound(appId);
for (const host of hosts) {
	console.log(host.host, host.platform ?? "", host.connections);
}
console.log(`and ${other.hosts} more hosts`);

// ─── Errors: one class, with the API's own explanation ───────────────────────
try {
	await api.apps.stop(appId);
} catch (error) {
	if (!(error instanceof SquareCloudAPIError)) throw error;
	// For example, 403 MISSING_SCOPE "This API key lacks the apps:control scope"
	console.error(
		error.status,
		error.code,
		error.message,
		error.method,
		error.path,
	);
}

await api.apps.delete(appId);
