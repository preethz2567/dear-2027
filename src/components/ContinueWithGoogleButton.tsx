"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { createNoncePair, resolveSafeNextPath } from "@/lib/google-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    nonce?: string;
    ux_mode?: "popup" | "redirect";
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
      width?: number;
    }
  ) => void;
  disableAutoSelect?: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface ContinueWithGoogleButtonProps {
  nextPath?: string;
}

export function ContinueWithGoogleButton({
  nextPath,
}: ContinueWithGoogleButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const rawNonceRef = useRef<string>("");
  const initializedRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const handleCredentialResponse = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        setError("Google sign-in did not return a credential. Please try again.");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const supabase = createSupabaseBrowserClient();
        const { error: signInError } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: response.credential,
          nonce: rawNonceRef.current,
        });

        if (signInError) {
          setError("Google sign-in failed. Please try again.");
          setLoading(false);
          return;
        }

        const target = resolveSafeNextPath(nextPath);
        router.push(target);
        router.refresh();
      } catch {
        setError("Google sign-in failed. Please try again.");
        setLoading(false);
      }
    },
    [nextPath, router]
  );

  const initGoogleButton = useCallback(async () => {
    if (initializedRef.current) return;
    if (!clientId || !buttonRef.current) return;
    const googleId = window.google?.accounts?.id;
    if (!googleId) return;

    initializedRef.current = true;

    try {
      const { rawNonce, hashedNonce } = await createNoncePair();
      rawNonceRef.current = rawNonce;

      googleId.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        nonce: hashedNonce,
        ux_mode: "popup",
      });

      buttonRef.current.innerHTML = "";
      googleId.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 260,
      });
    } catch {
      initializedRef.current = false;
      setError("Could not load Google sign-in. Please refresh and try again.");
    }
  }, [clientId, handleCredentialResponse]);

  useEffect(() => {
    if (!window.google?.accounts?.id) return;
    const timer = window.setTimeout(() => {
      void initGoogleButton();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initGoogleButton]);

  if (!clientId) {
    return (
      <p role="alert" className="text-sm font-bold text-[#E4483A]">
        Google sign-in is not configured yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => void initGoogleButton()}
        onError={() =>
          setError("Could not load Google sign-in. Please check your connection.")
        }
      />
      <div
        ref={buttonRef}
        className="flex min-h-[44px] items-center justify-center"
        aria-label="Continue with Google"
      />
      {loading && (
        <p className="text-sm font-bold text-[#23395D]">Signing you in...</p>
      )}
      {error && (
        <p role="alert" className="text-sm font-bold text-[#E4483A]">
          {error}
        </p>
      )}
    </div>
  );
}
