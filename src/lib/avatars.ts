export const AVATAR_FILES = [
  "img1.jpeg",
  "img2.jpeg",
  "img3.jpeg",
  "img4.jpeg",
  "img5.jpeg",
  "img6.jpeg",
  "img7.jpeg",
  "img8.jpeg",
  "img9.jpeg",
  "img10.jpeg",
  "img11.jpeg",
  "img12.jpeg",
  "img13.jpeg",
] as const;

export type AvatarFile = (typeof AVATAR_FILES)[number];

export function isValidAvatarFile(value: unknown): value is AvatarFile {
  return (
    typeof value === "string" &&
    (AVATAR_FILES as readonly string[]).includes(value)
  );
}

export function getAvatarSrc(file: AvatarFile): string {
  return `/avatars/${file}`;
}

export function parseStoredAvatar(avatar: unknown): AvatarFile | null {
  if (!avatar || typeof avatar !== "object") {
    return null;
  }
  const file = (avatar as Record<string, unknown>).file;
  return isValidAvatarFile(file) ? file : null;
}
