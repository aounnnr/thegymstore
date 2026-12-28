import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPage } from "@/modules/storefront/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? { title: page.title } : {};
}

export default async function InfoPage({ params }: Props) {
  const page = await getPage((await params).slug);
  if (!page) notFound();
  const paragraphs = page.body.split(/\n\s*\n/).filter(Boolean);
  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
      {paragraphs.map((t, i) => (
        <p key={i} className="whitespace-pre-line text-neutral-800">
          {t}
        </p>
      ))}
    </main>
  );
}
