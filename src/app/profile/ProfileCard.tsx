"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import { FaFacebook, FaInstagram, FaYoutube, FaTwitter } from "react-icons/fa";
import { updateProfile } from "./actions";
import { createClient } from "@/utils/db/client";

export default function ProfileCard({ profile, userId, totalReviews = 0 }: { profile: any, userId: string, totalReviews?: number }) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "https://i.pravatar.cc/150?u=a042581f4e29026704d");
  const [bioLength, setBioLength] = useState((profile.bio || "").length);

  const platformRules: Record<string, string[]> = {
    instagram_url: ["instagram.com"],
    youtube_url: ["youtube.com", "youtu.be"],
    twitter_url: ["twitter.com", "x.com"],
    facebook_url: ["facebook.com", "fb.com"],
    website_url: [],
  };

  const platformLabels: Record<string, string> = {
    instagram_url: "Instagram",
    youtube_url: "YouTube",
    twitter_url: "Twitter/X",
    facebook_url: "Facebook",
    website_url: "Website",
  };

  const hasAllowedHost = (urlValue: string, allowedDomains: string[]) => {
    try {
      const parsed = new URL(urlValue);
      const host = parsed.hostname.toLowerCase();
      return allowedDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
    } catch {
      return false;
    }
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsPending(true);
    setError(null);
    const supabase = createClient();
    const fileExt = file.name.split('.').pop();
    const filePath = `${userId}-${Math.random()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);

    if (uploadError) {
      setError("Failed to upload avatar.");
      setIsPending(false);
      return;
    }

    const { data: publicUrl } = supabase.storage.from('avatars').getPublicUrl(filePath);
    setAvatarUrl(publicUrl.publicUrl);
    setIsPending(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsPending(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("avatar_url", avatarUrl);

    for (const [field, allowedDomains] of Object.entries(platformRules)) {
      const rawValue = (formData.get(field) as string | null)?.trim() || "";
      if (!rawValue) continue;
      if (field === "website_url") {
        try {
          const parsed = new URL(rawValue);
          if (!["http:", "https:"].includes(parsed.protocol)) {
            setError("Website link must be a valid URL.");
            setIsPending(false);
            return;
          }
        } catch {
          setError("Website link must be a valid URL.");
          setIsPending(false);
          return;
        }
        formData.set(field, rawValue);
        continue;
      }
      if (!hasAllowedHost(rawValue, allowedDomains)) {
        setError(`${platformLabels[field]} link must be a valid ${platformLabels[field]} URL.`);
        setIsPending(false);
        return;
      }
      formData.set(field, rawValue);
    }

    const result = await updateProfile(formData);

    if (result?.error) {
      setError(result.error);
    } else {
      setIsEditing(false);
    }
    setIsPending(false);
  };

  return (
    <>
      <div className="bg-transparent border border-gray-300 rounded-xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 w-full md:w-1/2 lg:w-5/12 shadow-sm relative">
        <button 
          onClick={() => setIsEditing(true)} 
          className="absolute top-4 right-4 text-xs font-medium text-brand hover:underline"
        >
          Edit Profile
        </button>

        <div className="w-24 h-24 rounded-full bg-yellow-400 flex-shrink-0 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
          <img src={profile.avatar_url || "https://i.pravatar.cc/150?u=a042581f4e29026704d"} alt="Profile" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col flex-grow text-center sm:text-left w-full">
          <h1 className="font-bold text-xl text-foreground">{profile.display_name || "Book Reader"}</h1>
          <p className="text-xs text-muted mb-1">@{profile.username}</p>
          <p className="text-brand text-xs font-medium mb-3">{totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</p>
          <div className="border border-gray-300 rounded-lg p-3 bg-transparent w-full text-left shadow-sm">
            <p className="text-[10px] font-bold text-foreground mb-1">Bio:</p>
            <p className="text-[10px] text-muted">{profile.bio || "No bio yet."}</p>
          </div>

          {/* Social Links */}
          {(profile.instagram_url || profile.youtube_url || profile.twitter_url || profile.facebook_url || profile.website_url) && (
            <div className="flex gap-4 mt-4 justify-center sm:justify-start">
              {profile.instagram_url && (
                <a href={profile.instagram_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-pink-600 transition-colors flex items-center justify-center w-5 h-5" title="Instagram">
                  <FaInstagram size={20} />
                </a>
              )}
              {profile.youtube_url && (
                <a href={profile.youtube_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-red-600 transition-colors flex items-center justify-center w-5 h-5" title="YouTube">
                  <FaYoutube size={20} />
                </a>
              )}
              {profile.twitter_url && (
                <a href={profile.twitter_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-400 transition-colors flex items-center justify-center w-5 h-5" title="Twitter">
                  <FaTwitter size={20} />
                </a>
              )}
              {profile.facebook_url && (
                <a href={profile.facebook_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-600 transition-colors flex items-center justify-center w-5 h-5" title="Facebook">
                  <FaFacebook size={20} />
                </a>
              )}
              {profile.website_url && (
                <a href={profile.website_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-foreground transition-colors flex items-center justify-center w-5 h-5" title="Website">
                  <Globe size={20} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[calc(100vh-2rem)] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-foreground">Edit Profile</h2>
            
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-xs mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col items-center mb-4">
                <img src={avatarUrl} alt="Avatar Preview" className="w-20 h-20 rounded-full object-cover mb-2 border" />
                <label className="text-xs text-brand hover:underline cursor-pointer">
                  Change Photo
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadAvatar} disabled={isPending} />
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">Display Name (changes allowed every 7 days)</label>
                <input 
                  type="text" 
                  name="display_name" 
                  defaultValue={profile.display_name || ""} 
                  className="w-full border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">Username (changes allowed every 14 days)</label>
                <input 
                  type="text" 
                  name="username" 
                  defaultValue={profile.username || ""} 
                  className="w-full border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="text-xs font-bold text-foreground block">Bio</label>
                  <span className="text-[10px] text-muted">{bioLength}/300</span>
                </div>
                <textarea 
                  name="bio" 
                  defaultValue={profile.bio || ""} 
                  maxLength={300}
                  onChange={(e) => setBioLength(e.target.value.length)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none h-20 resize-none"
                />
              </div>

              <div className="space-y-3 pt-2 border-t">
                <h3 className="text-xs font-bold text-foreground">Social Links</h3>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-5 h-5 text-gray-500">
                    <FaInstagram size={20} />
                  </div>
                  <input 
                    type="url" 
                    name="instagram_url" 
                    placeholder="Instagram URL"
                    defaultValue={profile.instagram_url || ""} 
                    className="flex-1 border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-5 h-5 text-gray-500">
                    <FaYoutube size={20} />
                  </div>
                  <input 
                    type="url" 
                    name="youtube_url" 
                    placeholder="YouTube URL"
                    defaultValue={profile.youtube_url || ""} 
                    className="flex-1 border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-5 h-5 text-gray-500">
                    <FaTwitter size={20} />
                  </div>
                  <input 
                    type="url" 
                    name="twitter_url" 
                    placeholder="Twitter URL"
                    defaultValue={profile.twitter_url || ""} 
                    className="flex-1 border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-5 h-5 text-gray-500">
                    <FaFacebook size={20} />
                  </div>
                  <input
                    type="url"
                    name="facebook_url"
                    placeholder="Facebook URL"
                    defaultValue={profile.facebook_url || ""}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-5 h-5 text-gray-500">
                    <Globe size={20} />
                  </div>
                  <input
                    type="url"
                    name="website_url"
                    placeholder="Website URL"
                    defaultValue={profile.website_url || ""}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end mt-6">
                <button 
                  type="button" 
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-black"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isPending}
                  className="px-4 py-2 text-sm font-medium bg-brand text-white rounded-full hover:bg-brand/90 disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}