import { auth, site } from "../server";
import { redirect } from "next/navigation";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const type = q.get("type") === "recovery" ? "recovery" : "email";
  const { error } = await (
    await auth()
  ).auth.verifyOtp({ token_hash: q.get("token_hash") || "", type });
  redirect(
    site +
      (error
        ? "/prijava?greska=1"
        : type === "recovery"
          ? "/obnova"
          : "/profil"),
  );
}
