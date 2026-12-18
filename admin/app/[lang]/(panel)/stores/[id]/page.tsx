"use client";

import { useParams } from "next/navigation";

import StoreForm from "../../../../../components/StoreForm";

export default function EditStorePage() {
  const { id } = useParams<{ id: string }>();
  return <StoreForm key={id} id={Number(id) || -1} />;
}
