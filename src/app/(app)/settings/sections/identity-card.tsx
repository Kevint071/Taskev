import { Avatar } from "@/components/ui/avatar";
import { LockIcon, MailIcon } from "@/components/ui/icons";
import { getAvatarColor } from "@/lib/avatar";
import { Card } from "./settings-card";

// Banner tinted with the avatar colour; `name` may be a live, unsaved preview.
export function IdentityCard({
  name,
  email,
  bannerClass = "h-20",
}: {
  name: string;
  email: string;
  bannerClass?: string;
}) {
  const identity = name || email;
  const color = getAvatarColor(identity);

  return (
    <Card>
      <div
        aria-hidden="true"
        className={`${bannerClass} transition-colors duration-300`}
        style={{
          background: `radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, ${color} 42%, var(--raised)), transparent 70%), linear-gradient(120deg, color-mix(in srgb, ${color} 22%, var(--raised)), color-mix(in srgb, ${color} 6%, var(--raised)))`,
        }}
      />
      <div className="flex items-end gap-4 px-5 pb-5">
        <Avatar
          identity={identity}
          className="-mt-9 size-18 text-2xl shadow-lg ring-4 ring-raised"
        />
        <div className="min-w-0 flex-1 pb-0.5">
          <p className="truncate text-section font-semibold tracking-tight">
            {name || "Sin nombre"}
          </p>
          <p
            title="El correo no se puede cambiar"
            className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-sunken py-1 pr-2.5 pl-2 text-meta text-muted"
          >
            <MailIcon className="size-3.5 shrink-0" />
            <span className="truncate">{email}</span>
            <LockIcon className="size-3 shrink-0 opacity-60" />
          </p>
        </div>
      </div>
    </Card>
  );
}
