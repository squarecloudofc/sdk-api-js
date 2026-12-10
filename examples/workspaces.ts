import { SquareCloudAPI } from "@squarecloud/api";

const api = new SquareCloudAPI(process.env.SQUARECLOUD_API_KEY ?? "");
const appId = process.argv[2] ?? "";
const databaseId = process.argv[3] ?? "";

const { id: workspaceId } = await api.workspaces.create("My team");
try {
	await api.workspaces.update(workspaceId, {
		icon: { name: "rocket", color: "teal" },
	});

	// Share applications and databases, one id or a list of up to 20. Members then
	// reach them as `${appId}-${workspaceId}` and `${databaseId}-${workspaceId}`.
	await api.workspaces.apps.add(workspaceId, [appId]);
	await api.workspaces.databases.add(workspaceId, databaseId);
	console.log((await api.apps.status(`${appId}-${workspaceId}`)).running);
	console.log(await api.databases.statusAll({ workspaceId }));

	// To join someone else's workspace, give its owner your invite code, which is
	// valid for 5 minutes. The owner calls
	// `workspaces.members.add(workspaceId, code, "maintain", { expiresAt })`.
	console.log(
		"share this code with an owner:",
		await api.workspaces.members.inviteCode(),
	);

	const workspace = await api.workspaces.get(workspaceId);
	for (const m of workspace.members) {
		console.log(m.name, m.group, m.expires_at ?? "no deadline");
	}
	// Change a member's role and give them access for 30 more days. Pass
	// `expiresAt: null` to remove the deadline.
	const member = workspace.members.find((m) => m.group !== "owner");
	if (member) {
		await api.workspaces.members.update(workspaceId, member.id, {
			group: "maintain",
			expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
		});
	}

	await api.workspaces.databases.remove(workspaceId, databaseId);
	await api.workspaces.apps.remove(workspaceId, appId);
} finally {
	await api.workspaces.delete(workspaceId);
}
