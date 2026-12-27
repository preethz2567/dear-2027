import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockMaybeSingle } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockMaybeSingle: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
  })),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: mockMaybeSingle,
          }),
        }),
      }),
    }),
  })),
}));

import { loadAuthorizedLetter } from "@/lib/letter-access";

describe("loadAuthorizedLetter", () => {
  const validId = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns unauthenticated when user is not logged in", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect(await loadAuthorizedLetter(validId, "2027-02-05")).toEqual({
      status: "unauthenticated",
    });
  });

  it("returns not_found when letter belongs to another user or does not exist", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await loadAuthorizedLetter(validId, "2027-02-05")).toEqual({
      status: "not_found",
    });
  });

  it("returns sealed when send_date is in the future", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: validId,
        send_date: "2027-06-15",
        subject: "Secret",
        body: "Hidden",
        writer_id: "writer-1",
        writers: {
          id: "writer-1",
          user_id: "user-1",
          name: "Alex",
          avatar: { file: "img2.jpeg" },
        },
      },
      error: null,
    });

    const result = await loadAuthorizedLetter(validId, "2027-02-05");
    expect(result).toEqual({
      status: "sealed",
      writerId: "writer-1",
      sendDate: "2027-06-15",
    });
  });

  it("returns open when send_date has arrived for the owner", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: validId,
        send_date: "2027-02-05",
        subject: "Hello",
        body: "Dear Alex",
        writer_id: "writer-1",
        writers: {
          id: "writer-1",
          user_id: "user-1",
          name: "Alex",
          avatar: { file: "img2.jpeg" },
        },
      },
      error: null,
    });

    const result = await loadAuthorizedLetter(validId, "2027-02-05");
    expect(result).toEqual({
      status: "open",
      writerId: "writer-1",
      avatarFile: "img2.jpeg",
      sendDate: "2027-02-05",
      subject: "Hello",
      body: "Dear Alex",
      reaction: null,
    });
  });
});
