import { getUserWorkspace } from "@/lib/auth";

export default async function SettingsPage() {
  const { workspace, user } = await getUserWorkspace();
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? "james@usefelar.com";
  const fromName = process.env.RESEND_FROM_NAME ?? "James";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-stone-900">Settings</h1>
        <p className="mt-1 text-sm text-stone-600">
          Workspace and sending identity for this MVP.
        </p>
      </div>

      <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Workspace
        </h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Name</dt>
            <dd>{workspace.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Slug</dt>
            <dd>{workspace.slug}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Signed in as</dt>
            <dd>{user.email}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Email identity
        </h2>
        <p className="text-sm text-stone-600">
          MVP uses a shared Resend account. Configure DNS for your verified
          domain before production sends.
        </p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">From</dt>
            <dd>
              {fromName} &lt;{fromEmail}&gt;
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Inbound domain</dt>
            <dd>{process.env.RESEND_INBOUND_DOMAIN ?? "not set"}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
