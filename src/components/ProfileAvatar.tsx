import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

interface ProfileAvatarProps {
  size?: "sm" | "md" | "lg" | "xl";
  accent?: "blue" | "teal" | "orange";
  className?: string;
  title?: string;
}

const sizeClasses = {
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-base",
  xl: "h-24 w-24 text-2xl",
};

const accentClasses = {
  blue: "bg-blue-600 text-white",
  teal: "bg-teal-700 text-white",
  orange: "bg-[#F36B21] text-white",
};

export default function ProfileAvatar({
  size = "md",
  accent = "blue",
  className = "",
  title,
}: ProfileAvatarProps) {
  const { user, profile } = useAuth();

  const [photoUrl, setPhotoUrl] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const fullName = [
    profile?.first_name,
    profile?.middle_name,
    profile?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const displayName =
    fullName || user?.email?.split("@")[0] || "CampusFlow User";

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "CF";

  useEffect(() => {
    let active = true;

    async function loadPhoto() {
      const path = profile?.profile_photo_path;

      setPhotoUrl("");
      setImageFailed(false);

      if (!path) return;

      try {
        const { data, error } = await supabase.storage
          .from("student-documents")
          .createSignedUrl(path, 60 * 60 * 24);

        if (error) throw error;

        if (active) {
          setPhotoUrl(data.signedUrl);
        }
      } catch (error) {
        console.error(
          "Unable to load CampusFlow profile photo:",
          error,
        );

        if (active) {
          setPhotoUrl("");
        }
      }
    }

    void loadPhoto();

    return () => {
      active = false;
    };
  }, [profile?.profile_photo_path]);

  const hasPhoto = Boolean(photoUrl) && !imageFailed;

  return (
    <div
      role="img"
      aria-label={title || `${displayName} profile photo`}
      title={title || displayName}
      className={`
        relative flex shrink-0 items-center justify-center
        overflow-hidden rounded-full font-bold
        ${sizeClasses[size]}
        ${hasPhoto ? "bg-slate-200" : accentClasses[accent]}
        ${className}
      `}
    >
      {hasPhoto ? (
        <img
          src={photoUrl}
          alt=""
          draggable={false}
          onError={() => setImageFailed(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        initials || <UserRound size={18} />
      )}
    </div>
  );
}