import type { LetterReaction } from "@/lib/reactions";

interface ReactionIconProps {
  reaction: LetterReaction;
  className?: string;
}

export function ReactionIcon({
  reaction,
  className = "h-6 w-6",
}: ReactionIconProps) {
  switch (reaction) {
    case "loved_it":
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M14 23.5C14 23.5 4.5 17.6 4.5 10.6C4.5 7.4 7 5 10 5C11.9 5 13.3 6 14 7.3C14.7 6 16.1 5 18 5C21 5 23.5 7.4 23.5 10.6C23.5 17.6 14 23.5 14 23.5Z"
            fill="#F7A8B0"
            stroke="#23395D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="9.6" cy="9.5" r="1.4" fill="#FFFAF0" />
        </svg>
      );
    case "made_me_smile":
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle
            cx="14"
            cy="14"
            r="9.8"
            fill="#FFC93C"
            stroke="#23395D"
            strokeWidth="2.2"
          />
          <circle cx="10.6" cy="11.8" r="1.3" fill="#23395D" />
          <circle cx="17.4" cy="11.8" r="1.3" fill="#23395D" />
          <path
            d="M9.8 15.8C10.8 18 12.3 19 14 19C15.7 19 17.2 18 18.2 15.8"
            stroke="#23395D"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="8.8" cy="14.5" r="1.2" fill="#F7A8B0" />
          <circle cx="19.2" cy="14.5" r="1.2" fill="#F7A8B0" />
        </svg>
      );
    case "needed_this":
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M14 3.8L16.7 10.2L23.6 10.8L18.4 15.3L20 22.1L14 18.5L8 22.1L9.6 15.3L4.4 10.8L11.3 10.2L14 3.8Z"
            fill="#DCE8F5"
            stroke="#23395D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="12.2" cy="13.2" r="1.1" fill="#23395D" />
          <circle cx="15.8" cy="13.2" r="1.1" fill="#23395D" />
          <path
            d="M12.3 15.7C13.2 16.6 14.8 16.6 15.7 15.7"
            stroke="#23395D"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "not_quite_me":
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M8.5 21H20.2C22.4 21 24 19.3 24 17.2C24 15.3 22.6 13.7 20.8 13.5C20.2 10.1 17.3 7.6 13.8 7.6C10.5 7.6 7.8 9.8 7 12.9C5.2 13.3 4 14.9 4 16.8C4 19.1 5.9 21 8.5 21Z"
            fill="#CCD6F6"
            stroke="#23395D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="11.5" cy="14.5" r="1.1" fill="#23395D" />
          <circle cx="16.5" cy="14.5" r="1.1" fill="#23395D" />
          <path
            d="M12 17.8H16"
            stroke="#23395D"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
