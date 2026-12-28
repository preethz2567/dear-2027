import { describe, expect, it } from "vitest";
import { isAdminUser, loadAdminDashboardData } from "@/lib/admin";

describe("admin authorization and dashboard data", () => {
  it("allows only confirmed users matching ADMIN_EMAIL", () => {
    expect(isAdminUser(null, "admin@example.com")).toBe(false);
    expect(
      isAdminUser(
        { email: "other@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" },
        "admin@example.com"
      )
    ).toBe(false);
    expect(
      isAdminUser(
        { email: "admin@example.com", email_confirmed_at: undefined },
        "admin@example.com"
      )
    ).toBe(false);
    expect(
      isAdminUser(
        { email: "Admin@Example.com", email_confirmed_at: "2026-12-01T00:00:00Z" },
        "admin@example.com"
      )
    ).toBe(true);
  });

  it("loads counts and reactions with letter number without selecting note or body", async () => {
    const selectedCols: string[] = [];

    const mockSupabase = {
      from: (table: string) => ({
        select: (cols: string, opts?: { count?: string; head?: boolean }) => {
          selectedCols.push(`${table}:${cols}`);
          if (opts?.head && table === "writers") {
            return Promise.resolve({ count: 3, error: null });
          }
          if (opts?.head && table === "letters") {
            return {
              then: (resolve: (v: unknown) => void) =>
                resolve({ count: 36, error: null }),
              not: () => Promise.resolve({ count: 5, error: null }),
            };
          }
          if (table === "occasion_deliveries") {
            return {
              not: () => ({
                order: () => ({
                  limit: () => Promise.resolve({ data: [], error: null }),
                }),
              }),
            };
          }
          if (cols.includes("writers!inner")) {
            return {
              not: () => ({
                order: () => ({
                  limit: () =>
                    Promise.resolve({
                      data: [
                        {
                          id: "l-2",
                          writer_id: "w-1",
                          send_date: "2027-02-01",
                          reaction: "loved_it",
                          reacted_at: "2027-02-01T08:30:00Z",
                          writers: { id: "w-1", name: "Priya" },
                        },
                      ],
                      error: null,
                    }),
                }),
              }),
            };
          }
          return {
            in: () => ({
              order: () =>
                Promise.resolve({
                  data: [
                    { id: "l-1", writer_id: "w-1", send_date: "2027-01-01" },
                    { id: "l-2", writer_id: "w-1", send_date: "2027-02-01" },
                  ],
                  error: null,
                }),
            }),
          };
        },
      }),
    };

    const data = await loadAdminDashboardData(
      mockSupabase as unknown as Parameters<typeof loadAdminDashboardData>[0]
    );

    expect(data.totalWriters).toBe(3);
    expect(data.totalLetters).toBe(36);
    expect(data.sentLetters).toBe(5);
    expect(data.totalReactions).toBe(1);
    expect(data.reactionCounts.loved_it).toBe(1);
    expect(data.reactions[0]).toEqual({
      id: "l-2",
      writerName: "Priya",
      letterNumber: 2,
      totalLetters: 2,
      reaction: "loved_it",
      reactedAt: "2027-02-01T08:30:00Z",
    });

    for (const col of selectedCols) {
      expect(col).not.toContain("note");
      expect(col).not.toContain("subject");
      expect(col).not.toContain("body");
    }
  });
});
