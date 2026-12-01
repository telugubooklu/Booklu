import Link from "next/link";
import ShareWebsiteButton from "./ShareWebsiteButton";

export default function Footer() {
  return (
    <footer className="bg-footer text-white pt-12 md:pt-16 pb-8 px-4 md:px-8 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-12 border-b border-white/10 pb-12 mb-8">
        <div>
          <div className="font-lora text-2xl font-bold tracking-wider bg-brand inline-block px-3 py-1 rounded-sm mb-6">Booklu</div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-16 text-sm text-white/80">
          <div className="space-y-3">
            <h4 className="text-white font-medium mb-4">Help Us</h4>
            <p><Link href="/request-changes" className="hover:text-white">Feedback</Link></p>
            <p><Link href="/submit-book" className="hover:text-white">Submit a Book</Link></p>
            <p><Link href="/community/apply" className="hover:text-white">Join Community</Link></p>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-medium mb-4">Explore</h4>
            <p><Link href="/explore" className="hover:text-white">Find a Book</Link></p>
            <p><ShareWebsiteButton /></p>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-medium mb-4">About</h4>
            <p><Link href="/about-us" className="hover:text-white">About Us</Link></p>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-medium mb-4">Follow us</h4>
            <p><a href="https://www.instagram.com/telugubooklu" className="hover:text-white target='_blank'">Instagram</a></p>
            <p><a href="https://m.youtube.com/@telugubooklu" className="hover:text-white target='_blank'">YouTube</a></p>
            <p><a href="#" className="hover:text-white">Twitter</a></p>
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto text-xs text-white/50">
        <p>© 2026 Booklu</p>
      </div>
    </footer>
  );
}