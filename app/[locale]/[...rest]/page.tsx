import { notFound } from "next/navigation";

// Unknown addresses inside a valid language render the localized app/[locale]/not-found.tsx.
export default function CatchAll() {
    notFound();
}
