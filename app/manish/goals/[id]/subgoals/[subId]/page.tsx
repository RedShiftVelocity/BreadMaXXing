import { GoalPage } from "@/components/goal-page";
export default async function Page({ params }: { params: Promise<{ subId: string }> }) {
  const { subId } = await params;
  return <GoalPage id={subId} />;
}
