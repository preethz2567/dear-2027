import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Letters to My Future Self</h1>
      <p>
        Write a rough note, pick an avatar, enter your email, and receive
        letters later.
      </p>
      <p>
        <Link href="/write">Write a note</Link>
      </p>
    </main>
  );
}
