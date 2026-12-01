import Link from "next/link";
import CommunityApplyForm from "./CommunityApplyForm";

export const metadata = {
  title: "Join Community | Booklu",
  description:
    "Submit your profile to the Booklu community directory as an editor, proofreader, illustrator, cover designer, translator, reviewer, and more.",
};

export default function CommunityApplyPage() {
  return (
    <main className="flex-grow flex flex-col bg-background">
      <div className="bg-hero border-b border-gray-200/80">
        <div className="max-w-3xl mx-auto px-4 md:px-8 pt-10 md:pt-14 pb-8 md:pb-10">
          <div className="flex items-center gap-3 mb-4">
            <span className="h-1 w-10 rounded-full bg-brand shrink-0" aria-hidden />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted">
              Booklu Community
            </span>
          </div>
          <h1 className="font-lora text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-3">
            Submit your community profile
          </h1>
          <p className="text-muted leading-relaxed max-w-2xl">
            Are you an editor, proofreader, book layout designer, illustrator, cover designer, reviewer, promoter, reseller, printer, translator, or consultant? Share your work, bio, socials, and books you have worked on. Once approved, your profile will go live in the Community directory.
          </p>
          <p className="mt-4 text-sm">
            <Link href="/community" className="text-brand font-medium hover:underline">
              ← Back to Community directory
            </Link>
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <CommunityApplyForm />
      </div>
    </main>
  );
}
