"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type Frequency = "monthly" | "random";

export default function WritePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main>
      <h1>Write a Note to Your Future Self</h1>
      <p>
        <Link href="/">Back home</Link>
      </p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSubmitted(false);
            }}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSubmitted(false);
            }}
            required
          />
        </div>

        <div>
          <label htmlFor="note">Note</label>
          <textarea
            id="note"
            name="note"
            rows={5}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setSubmitted(false);
            }}
            required
          />
        </div>

        <div>
          <label htmlFor="frequency">Frequency</label>
          <select
            id="frequency"
            name="frequency"
            value={frequency}
            onChange={(e) => {
              setFrequency(e.target.value as Frequency);
              setSubmitted(false);
            }}
          >
            <option value="monthly">Monthly</option>
            <option value="random">Random</option>
          </select>
        </div>

        <button type="submit">Save note</button>
      </form>

      {submitted && (
        <p role="status">
          Draft captured for {name} ({email}) — frequency: {frequency}. (No
          database or AI connected yet.)
        </p>
      )}
    </main>
  );
}
