import { AuthCard } from "@/components/auth/AuthCard";
import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <AuthCard
      title="Create account"
      subtitle="Sign up to get started with HiveMind"
    >
      <SignupForm />
    </AuthCard>
  );
}
