import { newTour } from "@/app/admin/actions";
import { MODE_NAMES, REGION_NAMES } from "@/lib/admin/tours";
import { AdminForm, Field } from "./form";

export const NEW_TOUR_NOTE = "It starts as a draft. You add the plan, photo and dates next, and nobody sees it until you put it on the site.";
export const NewTourForm = () => (
  <AdminForm action={newTour} submit="Add tour" className="grid gap-4 sm:grid-cols-2 [&>*:last-child]:col-span-full">
    <Field name="title" label="Title" className="sm:col-span-2" maxLength={80} />
    <Field name="region" label="Region" choices={Object.entries(REGION_NAMES)} /><Field name="mode" label="Travel" choices={Object.entries(MODE_NAMES)} />
    <Field name="days" label="Days" inputMode="numeric" /><Field name="nights" label="Nights" inputMode="numeric" />
  </AdminForm>
);
