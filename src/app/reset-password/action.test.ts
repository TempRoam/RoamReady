/*
//from the vitest website with small changes for to match the projects info
//testing 3 main paths: empty email, supabase returns an error, supabase successfully requests the reset email.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { requestPasswordReset } from "./action";

// Create mock functions to replace Next.js and Supabase
// so we can test without sending actual emails or redirecting.
const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
  cookies: vi.fn(),
  headers: vi.fn(),
  createClient: vi.fn(),
  requestPasswordForEmail: vi.fn(),
}));

// Mock Next.js redirect function
vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

// Mock Next.js cookies and headers
vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
  headers: mocks.headers,
}));

// Mock the Supabase server client
vi.mock("@/utils/supabase/server", () => ({
  createClient: mocks.createClient,
}));

describe("requestPasswordReset", () => {

  beforeEach(() => {
    vi.clearAllMocks();

    // Simulate Next.js redirect by throwing an error.
    // This lets us check which URL the function redirects to.
    mocks.redirect.mockImplementation((url: string) => {
      throw new Error(`REDIRECT:${url}`);
    });

    mocks.cookies.mockResolvedValue({});

    mocks.headers.mockResolvedValue({
      get: vi.fn().mockReturnValue("http://localhost:3000"),
    });

    // Simulate the Supabase client
    mocks.createClient.mockReturnValue({
      auth: {
        requestPasswordForEmail: mocks.requestPasswordForEmail,
      },
    });
  });

  // TEST 1: Empty email
  it("redirects with an error when email is empty", async () => {
    const formData = new FormData();
    formData.set("email", "");

    await expect(
      requestPasswordReset(formData)
    ).rejects.toThrow(
      "REDIRECT:/reset-password?error=Please%20enter%20your%20email"
    );

    // Supabase should not be contacted
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  // TEST 2: Email containing only spaces
  it("rejects an email containing only spaces", async () => {
    const formData = new FormData();
    formData.set("email", "   ");

    await expect(
      requestPasswordReset(formData)
    ).rejects.toThrow("REDIRECT:");

    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  // TEST 3: Supabase returns an error
  it("redirects with an error when Supabase fails", async () => {
    const formData = new FormData();
    formData.set("email", "test@example.com");

    mocks.requestPasswordForEmail.mockResolvedValue({
      error: { message: "Something went wrong" },
    });

    await expect(
      requestPasswordReset(formData)
    ).rejects.toThrow(
      "REDIRECT:/reset-password?error=Link%20could%20not%20send.%20Please%20try%20again%20later."
    );

    expect(mocks.requestPasswordForEmail).toHaveBeenCalled();
  });

  // TEST 4: Successful password reset request
  it("redirects with a confirmation message when Supabase succeeds", async () => {
    const formData = new FormData();
    formData.set("email", "test@example.com");
// this tells Vitest to pretend supabase successfully processed the password rest request
    mocks.requestPasswordForEmail.mockResolvedValue({
      error: null,
    });

    await expect(
      requestPasswordReset(formData)
    ).rejects.toThrow(
      "REDIRECT:/reset-password?message=If%20an%20account%20exists%2C%20a%20reset%20link%20has%20been%20sent."
    );

    expect(mocks.requestPasswordForEmail).toHaveBeenCalledWith(
      "test@example.com",
      {
        redirectTo:
          "http://localhost:3000/auth/callback?next=/update-password",
      }
    );
  });

  // TEST 5: Extra spaces around email are removed
  it("trims extra spaces from the email before sending the request", async () => {
    const formData = new FormData();
    formData.set("email", "  test@example.com  ");

    mocks.requestPasswordForEmail.mockResolvedValue({
      error: null,
    });

    await expect(
      requestPasswordReset(formData)
    ).rejects.toThrow("REDIRECT:");

    expect(mocks.requestPasswordForEmail).toHaveBeenCalledWith(
      "test@example.com",
      expect.any(Object)
    );
  });

});
*/