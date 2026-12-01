import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import CommunityProfileForm from "../CommunityProfileForm";

export default function NewCommunityProfilePage() {
  return (
    <div>
      <Link
        href="/admin/community"
        className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Community Profiles
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Add Community Profile</h1>
      <CommunityProfileForm />
    </div>
  );
}
