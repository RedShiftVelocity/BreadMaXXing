import { GoalPage } from "@/components/goal-page";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GoalPage id={id} />;
}
