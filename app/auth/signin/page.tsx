import { AuthCard } from "@/components/auth/AuthCard";
import { SigninForm } from "@/components/auth/SigninForm";

export default function SigninPage() {
  return (
    <AuthCard
      title="Sign in"
      subtitle="Welcome back! Sign in to your account"
    >
      <SigninForm />
    </AuthCard>
  );
}
