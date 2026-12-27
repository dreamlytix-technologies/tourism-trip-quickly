import type { Metadata } from "next";
import { NEW_TOUR_NOTE, NewTourForm } from "@/components/admin/new-tour";
import { Card, Title } from "@/components/admin/parts";
import { pageFor } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Add a tour" };
export default async function NewTour() {
  await pageFor("admin");
  return (
    <>
      <Title back={["/admin/tours", "All tours"]}>Add a tour</Title>
      <Card note={NEW_TOUR_NOTE}>
        <NewTourForm />
      </Card>
    </>
  );
}
