import { CREATOR_MAILTO } from "@/lib/constants";

interface CreatorSupportLinkProps {
  className?: string;
}

export function CreatorSupportLink({
  className = "",
}: CreatorSupportLinkProps) {
  return (
    <p className={`text-center text-xs font-semibold text-[#23395D] ${className}`}>
      Something not working?{" "}
      <a
        href={CREATOR_MAILTO}
        className="font-bold underline hover:text-[#1E1B18]"
      >
        Write to the creator
      </a>
    </p>
  );
}
