"use client";

import { z } from "zod";
import { useEffect, useState } from "react";
import type { User as FirebaseUser } from "firebase/auth";

import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { signIn, signUp, signInWithGoogle } from "@/lib/actions/auth.action";

const AuthFormSchema = (type: FormType) => {
  return z.object({
    name: type === "sign-up" ? z.string().min(3) : z.string().optional(),
    email: z.string().email(),
    password: z.string().min(8),
  });
};

const AuthForm = ({ type }: { type: FormType }) => {
  const router = useRouter();
  const formSchema = AuthFormSchema(type);
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  useEffect(() => {
    async function completeGoogleRedirect() {
      const [{ getRedirectResult }, { auth }] = await Promise.all([
        import("firebase/auth"),
        import("@/firebase/client"),
      ]);

      const result = await getRedirectResult(auth);
      if (!result?.user) return;

      const redirectType =
        (window.sessionStorage.getItem("googleAuthType") as FormType | null) ||
        type;
      window.sessionStorage.removeItem("googleAuthType");

      await finishGoogleAuth(result.user, redirectType);
    }

    completeGoogleRedirect().catch((error) => {
      console.error(error);
      toast.error(getAuthErrorMessage(error));
    });
  }, [type]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsedValues = formSchema.safeParse(values);

    if (!parsedValues.success) {
      const firstError = parsedValues.error.issues[0]?.message;
      toast.error(firstError || "Please check your details.");
      return;
    }

    setIsSubmitting(true);

    try {
      const [{ createUserWithEmailAndPassword, signInWithEmailAndPassword }, { auth }] =
        await Promise.all([import("firebase/auth"), import("@/firebase/client")]);

      if (type === "sign-up") {
        const { name, email, password } = parsedValues.data;

        const userCredentials = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        const result = await signUp({
          uid: userCredentials.user.uid,
          name: name!,
          email,
          password,
        });

        if (!result?.success) {
          toast.error(result.message);
          return;
        }

        toast.success("Account Created Successfully");
        router.push("/sign-in");
      } else {
        const { email, password } = parsedValues.data;
        try {
          const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
          );
          const idToken = await userCredential.user.getIdToken();

          if (!idToken) {
            toast.error("Sign in failed");
            return;
          }

          const signInResult = await signIn({
            email,
            idToken,
          });

          if (!signInResult.success) {
            toast.error(signInResult.message);
            return;
          }

          toast.success("Signed In");
          router.push("/");
        } catch (error: any) {
          console.log("Sign-in error:", error);
          toast.error(`There was an error: ${error.message || error}`);
        }
      }
    } catch (error) {
      console.error(error);
      toast.error(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleAuth() {
    const [{ GoogleAuthProvider, signInWithPopup, signInWithRedirect }, { auth }] =
      await Promise.all([import("firebase/auth"), import("@/firebase/client")]);
    const provider = new GoogleAuthProvider();
    
    provider.setCustomParameters({
      prompt: 'select_account', 
      login_hint: '', 
    });

    try {
      const result = await signInWithPopup(auth, provider);
      await finishGoogleAuth(result.user, type);
    } catch (error) {
      console.error(error);

      if (isFirebaseErrorCode(error, "auth/popup-blocked")) {
        window.sessionStorage.setItem("googleAuthType", type);
        await signInWithRedirect(auth, provider);
        return;
      }

      toast.error(getAuthErrorMessage(error));
    }
  }

  async function finishGoogleAuth(user: FirebaseUser, authType: FormType) {
    const idToken = await user.getIdToken();

    if (!idToken) {
      toast.error("Google sign in failed");
      return;
    }

    if (authType === "sign-up") {
      const res = await signUp({
        uid: user.uid,
        name: user.displayName || "Google User",
        email: user.email!,
        password: "",
      });

      if (!res?.success && !res?.message?.includes("already exists")) {
        toast.error(res?.message || "Failed to create Google account");
        return;
      }
    }

    const googleResult = await signInWithGoogle(idToken);
    if (!googleResult.success) {
      toast.error(googleResult.message || "Google sign-in failed");
      return;
    }

    toast.success(authType === "sign-up" ? "Account Created via Google" : "Signed in with Google");
    router.push("/");
  }

  const isSignIn = type === "sign-in";

  return (
    <div className="card-border lg:min-w-[566px]">
      <div className="flex flex-col gap-6 card py-14 px-10">
        <div className="flex flex-row gap-2 justify-center">
          <h2 className="text-primary-100">AceIT</h2>
        </div>
        <h3>Practice, Perfect, Ace Your Interview with AceIT!</h3>

        <form onSubmit={onSubmit} className="w-full space-y-6 mt-4 form">
          {!isSignIn && (
            <div className="grid gap-2">
              <label className="label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                className="input"
                placeholder="Your Name"
                value={values.name}
                onChange={(event) => updateField("name", event.target.value)}
              />
            </div>
          )}
          <div className="grid gap-2">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="input"
              placeholder="Your Email Address"
              type="email"
              value={values.email}
              onChange={(event) => updateField("email", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input"
              placeholder="Enter Your Password"
              type="password"
              value={values.password}
              onChange={(event) => updateField("password", event.target.value)}
            />
          </div>
          <Button className="btn" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait..."
              : isSignIn
                ? "Sign in"
                : "Create An Account"}
          </Button>
        </form>

        <Button
          variant="outline"
          className="btn"
          onClick={handleGoogleAuth}
        >
          {isSignIn ? "Sign in with Google" : "Sign up with Google"}
        </Button>
      </div>
    </div>
  );
};

const getAuthErrorMessage = (error: unknown) => {
  if (typeof error === "object" && error && "code" in error) {
    const code = String((error as { code?: string }).code);

    if (code === "auth/unauthorized-domain") {
      return "This domain is not authorized in Firebase Authentication.";
    }

    if (code === "auth/popup-closed-by-user") {
      return "Sign in window was closed.";
    }

    if (code === "auth/popup-blocked") {
      return "Google sign-in popup was blocked. Please allow popups or try again.";
    }

    if (code === "auth/account-exists-with-different-credential") {
      return "Account already exists with a different sign-in method.";
    }

    if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
      return "Invalid email or password.";
    }

    if (code === "auth/user-not-found") {
      return "No account found for this email.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Authentication failed. Please try again.";
};

const isFirebaseErrorCode = (error: unknown, code: string) => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    String((error as { code?: string }).code) === code
  );
};

export default AuthForm;
