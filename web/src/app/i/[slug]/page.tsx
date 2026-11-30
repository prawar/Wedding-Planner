import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/great-vibes/400.css";
import { sampleInvite } from "@/invite/sample";
import { HaveliInvite } from "@/invite/templates/haveli/web";
import { MangalamInvite } from "@/invite/templates/mangalam/web";

// Until invites are stored in a database, only the samples exist: the same
// data shown in each template.
const invites: Record<string, typeof sampleInvite> = {
  sample: sampleInvite,
  "sample-haveli": { ...sampleInvite, slug: "sample-haveli", templateId: "haveli" },
};

export function generateStaticParams() {
  return Object.keys(invites).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/i/[slug]">): Promise<Metadata> {
  const invite = invites[(await params).slug];
  if (!invite) return {};
  return {
    title: `${invite.bride.name.en} & ${invite.groom.name.en} — Wedding Invitation`,
    robots: { index: false },
  };
}

export default async function InvitePage({ params }: PageProps<"/i/[slug]">) {
  const invite = invites[(await params).slug];
  if (!invite) notFound();
  return invite.templateId === "haveli" ? <HaveliInvite invite={invite} /> : <MangalamInvite invite={invite} />;
}
